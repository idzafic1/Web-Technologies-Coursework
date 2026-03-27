const express = require('express');
const path = require('path');
const { sequelize, Scenario, Line, Delta, Checkpoint } = require('./models');

const app = express();
const PORT = 3000;

app.use(express.json());

app.use('/html', express.static(path.join(__dirname, 'html')));
app.use('/css', express.static(path.join(__dirname, 'css')));
app.use('/js', express.static(path.join(__dirname, 'js')));
app.use('/svg', express.static(path.join(__dirname, 'svg')));
app.use('/tests', express.static(path.join(__dirname, 'tests')));

const lineLocks = {};
const userLineLock = {};
const characterLocks = {};

function getTimestamp() {
    return Math.floor(Date.now() / 1000);
}

const LETTERS = 'abcdefghijklmnopqrstuvwxyzčćžšđABCDEFGHIJKLMNOPQRSTUVWXYZČĆŽŠĐ';
function isLetter(char) {
    return LETTERS.indexOf(char) !== -1;
}

function isWordChar(char) {
    return isLetter(char) || char === '-' || char === '\'';
}

function extractWords(text) {
    const words = [];
    let i = 0;

    while (i < text.length) {
        while (i < text.length && !isLetter(text[i])) {
            i++;
        }
        if (i >= text.length) break;

        let start = i;
        i++;
        while (i < text.length && isWordChar(text[i])) {
            i++;
        }

        let word = text.substring(start, i).replace(/^[-']+|[-']+$/g, '');
        if (word.length > 0) {
            words.push(word);
        }
    }

    return words;
}

function wrapText(text, maxWords = 20) {
    const words = extractWords(text);
    if (words.length <= maxWords) {
        return [text];
    }

    const lines = [];
    let wordIndex = 0;
    let charIndex = 0;

    while (wordIndex < words.length) {
        let lineStart = charIndex;
        let wordsInLine = 0;
        let lastWordEnd = charIndex;

        while (wordsInLine < maxWords && wordIndex < words.length) {
            while (charIndex < text.length && !isLetter(text[charIndex])) {
                charIndex++;
            }

            while (charIndex < text.length && isWordChar(text[charIndex])) {
                charIndex++;
            }

            lastWordEnd = charIndex;
            wordsInLine++;
            wordIndex++;
        }

        lines.push(text.substring(lineStart, lastWordEnd).trim());
    }

    return lines;
}

function orderContent(content) {
    if (content.length === 0) return [];

    const pointedTo = new Set();
    const byId = {};

    for (const line of content) {
        if (line.nextLineId !== null) {
            pointedTo.add(line.nextLineId);
        }
        byId[line.lineId] = line;
    }

    let firstLine = null;
    for (const line of content) {
        if (!pointedTo.has(line.lineId)) {
            firstLine = line;
            break;
        }
    }

    if (!firstLine) {
        return content;
    }

    const ordered = [];
    let current = firstLine;
    const visited = new Set();

    while (current && !visited.has(current.lineId)) {
        visited.add(current.lineId);
        ordered.push(current);
        if (current.nextLineId !== null) {
            current = byId[current.nextLineId];
        } else {
            current = null;
        }
    }

    return ordered;
}

async function getNextLineId(scenarioId) {
    const maxLine = await Line.findOne({
        where: { scenarioId },
        order: [['lineId', 'DESC']]
    });
    return maxLine ? maxLine.lineId + 1 : 1;
}

async function loadScenario(scenarioId) {
    const scenario = await Scenario.findByPk(scenarioId);
    if (!scenario) return null;

    const lines = await Line.findAll({
        where: { scenarioId },
        raw: true
    });

    return {
        id: scenario.id,
        title: scenario.title,
        content: lines.map(l => ({
            lineId: l.lineId,
            nextLineId: l.nextLineId,
            text: l.text || ''
        }))
    };
}

async function seedScenarioOneIfMissing() {
    const existing = await Scenario.findByPk(1);
    if (existing) return;

    const scenario = await Scenario.create({ id: 1, title: 'Potraga za izgubljenim ključem' });
    const lines = [
        { lineId: 1, nextLineId: 2, text: 'NARATOR: Sunce je polako zalazilo nad starim gradom.' },
        { lineId: 2, nextLineId: 3, text: 'ALICE: Jesi li siguran da je ključ ostao u biblioteci?' },
        { lineId: 3, nextLineId: 11, text: 'riječ '.repeat(20).trim() },
        { lineId: 4, nextLineId: 5, text: 'ALICE: Moramo požuriti prije nego što čuvar zaključa glavna vrata.' },
        { lineId: 5, nextLineId: 6, text: 'BOB: Čekaj, čuješ li taj zvuk iza polica?' },
        { lineId: 6, nextLineId: null, text: 'NARATOR: Iz sjene se polako pojavila nepoznata figura.' },
        { lineId: 7, nextLineId: 8, text: 'riječ '.repeat(20).trim() },
        { lineId: 8, nextLineId: 4, text: 'riječ '.repeat(5).trim() },
        { lineId: 9, nextLineId: 10, text: 'riječ '.repeat(20).trim() },
        { lineId: 10, nextLineId: 7, text: 'riječ '.repeat(5).trim() },
        { lineId: 11, nextLineId: 12, text: 'riječ '.repeat(20).trim() },
        { lineId: 12, nextLineId: 9, text: 'riječ '.repeat(5).trim() }
    ];

    const timestamp = getTimestamp();
    for (const line of lines) {
        await Line.create({ scenarioId: scenario.id, ...line });
        await Delta.create({
            scenarioId: scenario.id,
            type: 'line_update',
            lineId: line.lineId,
            nextLineId: line.nextLineId,
            content: line.text,
            timestamp: timestamp
        });
    }
}


app.post('/api/scenarios', async (req, res) => {
    try {
        let title = req.body.title;
        if (!title || title.trim() === '') {
            title = 'Neimenovani scenarij';
        }

        const scenario = await Scenario.create({ title });

        await Line.create({
            lineId: 1,
            nextLineId: null,
            text: '',
            scenarioId: scenario.id
        });

        const result = {
            id: scenario.id,
            title: scenario.title,
            content: [
                {
                    lineId: 1,
                    nextLineId: null,
                    text: ''
                }
            ]
        };

        res.status(200).json(result);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

app.get('/api/scenarios/:scenarioId', async (req, res) => {
    try {
        const scenarioId = parseInt(req.params.scenarioId, 10);
        const scenario = await loadScenario(scenarioId);

        if (!scenario) {
            return res.status(404).json({ message: 'Scenario ne postoji!' });
        }

        const orderedScenario = {
            id: scenario.id,
            title: scenario.title,
            content: orderContent(scenario.content)
        };

        res.status(200).json(orderedScenario);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

app.post('/api/scenarios/:scenarioId/lines', async (req, res) => {
    try {
        const scenarioId = parseInt(req.params.scenarioId, 10);
        const afterLineId = req.body.afterLineId !== undefined && req.body.afterLineId !== null
            ? parseInt(req.body.afterLineId, 10)
            : null;
        const text = req.body.text !== undefined && req.body.text !== null ? String(req.body.text) : '';

        const scenario = await loadScenario(scenarioId);
        if (!scenario) {
            return res.status(404).json({ message: 'Scenario ne postoji!' });
        }

        let targetLine = null;
        if (afterLineId !== null && !isNaN(afterLineId)) {
            targetLine = scenario.content.find(l => l.lineId === afterLineId);
            if (!targetLine) {
                return res.status(404).json({ message: 'Linija ne postoji!' });
            }
        } else {
            targetLine = scenario.content.find(l => l.nextLineId === null) || null;
            if (!targetLine) {
                return res.status(404).json({ message: 'Linija ne postoji!' });
            }
        }

        const newLineId = await getNextLineId(scenarioId);
        const originalNextLineId = targetLine.nextLineId;
        const timestamp = getTimestamp();

        await Line.create({
            scenarioId,
            lineId: newLineId,
            nextLineId: originalNextLineId,
            text: text
        });

        await Line.update(
            { nextLineId: newLineId },
            { where: { scenarioId, lineId: targetLine.lineId } }
        );

        await Delta.create({
            scenarioId: scenarioId,
            type: 'line_update',
            lineId: targetLine.lineId,
            nextLineId: newLineId,
            content: targetLine.text || '',
            timestamp: timestamp
        });

        await Delta.create({
            scenarioId: scenarioId,
            type: 'line_update',
            lineId: newLineId,
            nextLineId: originalNextLineId,
            content: text,
            timestamp: timestamp
        });

        res.status(200).json({
            message: 'Linija je uspjesno dodana!',
            lineId: newLineId,
            nextLineId: originalNextLineId
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

app.post('/api/scenarios/:scenarioId/lines/:lineId/lock', async (req, res) => {
    try {
        const scenarioId = parseInt(req.params.scenarioId, 10);
        const lineId = parseInt(req.params.lineId, 10);
        const userId = req.body.userId;

        if (!userId) {
            return res.status(400).json({ message: 'Nije poslan validan userId!' });
        }

        const scenario = await loadScenario(scenarioId);

        if (!scenario) {
            return res.status(404).json({ message: 'Scenario ne postoji!' });
        }

        const line = scenario.content.find(l => l.lineId === lineId);
        if (!line) {
            return res.status(404).json({ message: 'Linija ne postoji!' });
        }

        const lineKey = `${scenarioId}_${lineId}`;

        if (lineLocks[lineKey] && lineLocks[lineKey].userId !== userId) {
            return res.status(409).json({ message: 'Linija je vec zakljucana!' });
        }

        if (!userLineLock[userId]) {
            userLineLock[userId] = {};
        }

        if (userLineLock[userId][scenarioId]) {
            const prevLineId = userLineLock[userId][scenarioId];
            const prevKey = `${scenarioId}_${prevLineId}`;
            delete lineLocks[prevKey];
        }

        lineLocks[lineKey] = { scenarioId, lineId, userId };
        userLineLock[userId][scenarioId] = lineId;

        res.status(200).json({ message: 'Linija je uspjesno zakljucana!' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

app.put('/api/scenarios/:scenarioId/lines/:lineId', async (req, res) => {
    try {
        const scenarioId = parseInt(req.params.scenarioId, 10);
        const lineId = parseInt(req.params.lineId, 10);
        const userId = req.body.userId;
        if (!userId) {
            return res.status(400).json({ message: 'Nije poslan validan userId!' });
        }
        const newText = req.body.newText;

        if (!newText || !Array.isArray(newText) || newText.length === 0) {
            return res.status(400).json({ message: 'Niz new_text ne smije biti prazan!' });
        }

        const scenario = await loadScenario(scenarioId);

        if (!scenario) {
            return res.status(404).json({ message: 'Scenario ne postoji!' });
        }

        const lineIndex = scenario.content.findIndex(l => l.lineId === lineId);
        if (lineIndex === -1) {
            return res.status(404).json({ message: 'Linija ne postoji!' });
        }

        const lineKey = `${scenarioId}_${lineId}`;

        if (!lineLocks[lineKey]) {
            return res.status(409).json({ message: 'Linija nije zakljucana!' });
        }

        if (lineLocks[lineKey].userId !== userId) {
            return res.status(409).json({ message: 'Linija je vec zakljucana!' });
        }

        const currentLine = scenario.content[lineIndex];
        const originalNextLineId = currentLine.nextLineId;

        const allLines = [];
        for (const textItem of newText) {
            const wrapped = wrapText(textItem);
            allLines.push(...wrapped);
        }

        const timestamp = getTimestamp();
        let nextLineIdToSet = originalNextLineId;

        if (allLines.length > 1) {
            const baseLineId = await getNextLineId(scenarioId);
            const newLines = [];

            for (let i = 1; i < allLines.length; i++) {
                const newLineId = baseLineId + (i - 1);
                newLines.push({
                    lineId: newLineId,
                    nextLineId: null,
                    text: allLines[i],
                    scenarioId: scenarioId
                });
            }

            for (let i = 0; i < newLines.length - 1; i++) {
                newLines[i].nextLineId = newLines[i + 1].lineId;
            }
            newLines[newLines.length - 1].nextLineId = originalNextLineId;


            for (const newLine of newLines) {
                await Line.create(newLine);
                await Delta.create({
                    scenarioId: scenarioId,
                    type: 'line_update',
                    lineId: newLine.lineId,
                    nextLineId: newLine.nextLineId,
                    content: newLine.text,
                    timestamp: timestamp
                });
            }


            await Line.update(
                { text: allLines[0] || '', nextLineId: newLines[0].lineId },
                { where: { scenarioId, lineId } }
            );

            await Delta.create({
                scenarioId: scenarioId,
                type: 'line_update',
                lineId: lineId,
                nextLineId: newLines[0].lineId,
                content: allLines[0] || '',
                timestamp: timestamp
            });
        } else {

            await Line.update(
                { text: allLines[0] || '' },
                { where: { scenarioId, lineId } }
            );

            await Delta.create({
                scenarioId: scenarioId,
                type: 'line_update',
                lineId: lineId,
                nextLineId: originalNextLineId,
                content: allLines[0] || '',
                timestamp: timestamp
            });
        }

        delete lineLocks[lineKey];
        if (userLineLock[userId] && userLineLock[userId][scenarioId] === lineId) {
            delete userLineLock[userId][scenarioId];
        }

        res.status(200).json({ message: 'Linija je uspjesno azurirana!' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

app.post('/api/scenarios/:scenarioId/characters/lock', async (req, res) => {
    try {
        const scenarioId = parseInt(req.params.scenarioId, 10);
        const userId = req.body.userId;
        const characterName = req.body.characterName;

        if (!userId) {
            return res.status(400).json({ message: 'Nije poslan validan userId!' });
        }

        const scenario = await loadScenario(scenarioId);

        if (!scenario) {
            return res.status(404).json({ message: 'Scenario ne postoji!' });
        }

        const charKey = `${scenarioId}_${characterName}`;

        if (characterLocks[charKey] && characterLocks[charKey] !== userId) {
            return res.status(409).json({ message: 'Konflikt! Ime lika je vec zakljucano!' });
        }

        characterLocks[charKey] = userId;

        res.status(200).json({ message: 'Ime lika je uspjesno zakljucano!' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

app.post('/api/scenarios/:scenarioId/characters/update', async (req, res) => {
    try {
        const scenarioId = parseInt(req.params.scenarioId, 10);
        const userId = req.body.userId;
        const oldName = req.body.oldName;
        const newName = req.body.newName;

        const scenario = await loadScenario(scenarioId);

        if (!scenario) {
            return res.status(404).json({ message: 'Scenario ne postoji!' });
        }

        const charKey = `${scenarioId}_${oldName}`;

        if (!characterLocks[charKey]) {
            return res.status(409).json({ message: 'Ime lika nije zakljucano!' });
        }

        if (characterLocks[charKey] !== userId) {
            return res.status(409).json({ message: 'Konflikt! Ime lika je vec zakljucano!' });
        }

        for (const line of scenario.content) {
            if (line.text.includes(oldName)) {
                const lineKey = `${scenarioId}_${line.lineId}`;
                if (lineLocks[lineKey] && lineLocks[lineKey].userId !== userId) {
                    return res.status(409).json({ message: 'Linija je vec zakljucana!' });
                }
            }
        }


        const lines = await Line.findAll({ where: { scenarioId } });
        const regex = new RegExp(`\\b${oldName}\\b`, 'g');
        for (const line of lines) {
            if (line.text && regex.test(line.text)) {
                const newText = line.text.replace(regex, newName);
                await line.update({ text: newText });
            }
        }

        await Delta.create({
            scenarioId: scenarioId,
            type: 'char_rename',
            oldName: oldName,
            newName: newName,
            timestamp: getTimestamp()
        });

        delete characterLocks[charKey];

        res.status(200).json({ message: 'Ime lika je uspjesno promijenjeno!' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

app.get('/api/scenarios/:scenarioId/deltas', async (req, res) => {
    try {
        const scenarioId = parseInt(req.params.scenarioId, 10);
        const since = parseInt(req.query.since, 10) || 0;

        const scenario = await loadScenario(scenarioId);

        if (!scenario) {
            return res.status(404).json({ message: 'Scenario ne postoji!' });
        }

        const deltas = await Delta.findAll({
            where: {
                scenarioId: scenarioId
            },
            order: [['timestamp', 'ASC']],
            raw: true
        });

        const filteredDeltas = deltas
            .filter(d => d.timestamp > since)
            .map(d => {
                const result = {
                    type: d.type,
                    timestamp: d.timestamp
                };
                if (d.type === 'line_update') {
                    result.lineId = d.lineId;
                    result.nextLineId = d.nextLineId;
                    result.content = d.content;
                } else if (d.type === 'char_rename') {
                    result.oldName = d.oldName;
                    result.newName = d.newName;
                }
                return result;
            });

        res.status(200).json({ deltas: filteredDeltas });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

app.post('/api/scenarios/:scenarioId/checkpoint', async (req, res) => {
    try {
        const scenarioId = parseInt(req.params.scenarioId, 10);

        const scenario = await Scenario.findByPk(scenarioId);
        if (!scenario) {
            return res.status(404).json({ message: 'Scenario ne postoji!' });
        }

        const lastDeltaId = await Delta.max('id', { where: { scenarioId } }) || 0;

        const checkpoint = await Checkpoint.create({
            scenarioId: scenarioId,
            timestamp: getTimestamp(),
            deltaId: lastDeltaId
        });

        res.status(200).json({
            message: 'Checkpoint je uspjesno kreiran!',
            id: checkpoint.id,
            timestamp: checkpoint.timestamp
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

app.get('/api/scenarios/:scenarioId/checkpoints', async (req, res) => {
    try {
        const scenarioId = parseInt(req.params.scenarioId, 10);

        const scenario = await Scenario.findByPk(scenarioId);
        if (!scenario) {
            return res.status(404).json({ message: 'Scenario ne postoji!' });
        }

        const checkpoints = await Checkpoint.findAll({
            where: { scenarioId },
            attributes: ['id', 'timestamp'],
            order: [['timestamp', 'ASC']],
            raw: true
        });

        res.status(200).json(checkpoints);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

app.get('/api/scenarios/:scenarioId/restore/:checkpointId', async (req, res) => {
    try {
        const scenarioId = parseInt(req.params.scenarioId, 10);
        const checkpointId = parseInt(req.params.checkpointId, 10);

        if (isNaN(scenarioId) || isNaN(checkpointId)) {
            return res.status(404).json({ message: 'Checkpoint ne postoji!' });
        }

        const scenario = await Scenario.findByPk(scenarioId);
        if (!scenario) {
            return res.status(404).json({ message: 'Scenario ne postoji!' });
        }

        const checkpoint = await Checkpoint.findOne({
            where: { id: checkpointId, scenarioId }
        });
        if (!checkpoint) {
            return res.status(404).json({ message: 'Checkpoint ne postoji!' });
        }


        let content = [
            { lineId: 1, nextLineId: null, text: '' }
        ];


        const deltas = await Delta.findAll({
            where: { scenarioId },
            order: [['timestamp', 'ASC'], ['id', 'ASC']],
            raw: true
        });

        const filteredDeltas = deltas.filter(d => {
            if (d.timestamp < checkpoint.timestamp) return true;
            if (d.timestamp > checkpoint.timestamp) return false;
            if (checkpoint.deltaId === null || checkpoint.deltaId === undefined) {
                return true;
            }
            return d.id <= checkpoint.deltaId;
        });


        for (const delta of filteredDeltas) {
            if (delta.type === 'line_update') {
                const existingIndex = content.findIndex(l => l.lineId === delta.lineId);
                if (existingIndex !== -1) {
                    content[existingIndex].text = delta.content || '';
                    content[existingIndex].nextLineId = delta.nextLineId;
                } else {
                    content.push({
                        lineId: delta.lineId,
                        nextLineId: delta.nextLineId,
                        text: delta.content || ''
                    });
                }
            } else if (delta.type === 'char_rename') {
                for (const line of content) {
                    if (line.text && line.text.includes(delta.oldName)) {
                        line.text = line.text.split(delta.oldName).join(delta.newName);
                    }
                }
            }
        }

        const orderedContent = orderContent(content);

        res.status(200).json({
            id: scenario.id,
            title: scenario.title,
            content: orderedContent
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

app.get('/api/debug/locks', (req, res) => {
    res.status(200).json({
        lineLocks,
        userLineLock,
        characterLocks
    });
});

async function initializeServer() {
    try {
        await sequelize.sync({ force: true });
        console.log('Database synchronized');

        await seedScenarioOneIfMissing();

        if (require.main === module) {
            app.listen(PORT, () => {
                console.log(`Server pokrenut na http://localhost:${PORT}`);
                console.log(`Editor dostupan na http://localhost:${PORT}/html/writing.html`);
            });
        }
    } catch (error) {
        console.error('Failed to initialize database:', error);
        process.exit(1);
    }
}

if (require.main === module) {
    initializeServer();
} else {
    sequelize.sync({ force: true }).then(() => {
        console.log('Database synchronized for testing');
    });
}

module.exports = app;
