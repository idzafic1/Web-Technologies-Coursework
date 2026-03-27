const http = require('http');

const BASE_URL = 'http://localhost:3000';

function request(method, path, body = null) {
    return new Promise((resolve, reject) => {
        const data = body ? JSON.stringify(body) : null;
        const options = {
            hostname: 'localhost',
            port: 3000,
            path,
            method,
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': data ? Buffer.byteLength(data) : 0
            }
        };

        const req = http.request(options, (res) => {
            let raw = '';
            res.on('data', (chunk) => raw += chunk);
            res.on('end', () => {
                let parsed = {};
                try { parsed = JSON.parse(raw || '{}'); } catch (e) { parsed = {}; }
                resolve({ status: res.statusCode, body: parsed });
            });
        });

        req.on('error', reject);
        if (data) req.write(data);
        req.end();
    });
}

async function seed() {
    try {
        const existing = await request('GET', '/api/scenarios/1');
        if (existing.status === 200) {
            console.log('Already seeded.');
            process.exit(0);
        }

        const create = await request('POST', '/api/scenarios', { title: 'Potraga za izgubljenim ključem' });
        if (create.status !== 200) {
            console.error('Failed to create scenario.');
            process.exit(1);
        }

        const scenarioId = create.body.id;
        const lines = [
            'NARATOR: Sunce je polako zalazilo nad starim gradom.',
            'ALICE: Jesi li siguran da je ključ ostao u biblioteci?',
            'riječ '.repeat(20).trim(),
            'ALICE: Moramo požuriti prije nego što čuvar zaključa glavna vrata.',
            'BOB: Čekaj, čuješ li taj zvuk iza polica?',
            'NARATOR: Iz sjene se polako pojavila nepoznata figura.',
            'riječ '.repeat(20).trim(),
            'riječ '.repeat(5).trim(),
            'riječ '.repeat(20).trim(),
            'riječ '.repeat(5).trim(),
            'riječ '.repeat(20).trim(),
            'riječ '.repeat(5).trim()
        ];

        const lockRes = await request('POST', `/api/scenarios/${scenarioId}/lines/1/lock`, { userId: 1 });
        if (lockRes.status !== 200) {
            console.error('Failed to lock line 1.');
            process.exit(1);
        }

        const updateRes = await request('PUT', `/api/scenarios/${scenarioId}/lines/1`, { userId: 1, newText: [lines[0]] });
        if (updateRes.status !== 200) {
            console.error('Failed to update line 1.');
            process.exit(1);
        }

        let lastLineId = 1;
        for (let i = 1; i < lines.length; i++) {
            const addRes = await request('POST', `/api/scenarios/${scenarioId}/lines`, { afterLineId: lastLineId, text: lines[i] });
            if (addRes.status !== 200) {
                console.error('Failed to add line ' + (i + 1) + '.');
                process.exit(1);
            }
            lastLineId = addRes.body.lineId;
        }

        console.log('Seeded.');
        process.exit(0);
    } catch (error) {
        console.error('Seed failed:', error.message || error);
        process.exit(1);
    }
}

seed();
