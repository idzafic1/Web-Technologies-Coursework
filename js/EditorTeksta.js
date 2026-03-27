let EditorTeksta = function (divRef) {
    if (!divRef || divRef.tagName.toLowerCase() !== 'div') {
        throw new Error("Pogresan tip elementa!");
    }
    if (!divRef.hasAttribute('contenteditable') || divRef.getAttribute('contenteditable') !== 'true') {
        throw new Error("Neispravan DIV, ne posjeduje contenteditable atribut!");
    }

    let editorDiv = divRef;

    let velikaSlova = 'ABCDEFGHIJKLMNOPQRSTUVWXYZČĆŽŠĐ';
    let malaSlova = 'abcdefghijklmnopqrstuvwxyzčćžšđ';
    let svaSlova = velikaSlova + malaSlova;

    let jeSlovo = function (char) {
        return svaSlova.indexOf(char) !== -1;
    };

    let jeVelikoSlovo = function (char) {
        return velikaSlova.indexOf(char) !== -1;
    };

    let jeRazmak = function (char) {
        return char === ' ' || char === '\t';
    };

    let getPlainText = function () {
        let text = editorDiv.innerText || editorDiv.textContent;
        return text;
    };

    let getLines = function () {
        return getPlainText().split('\n');
    };

    let imaSlovoUStringu = function (str) {
        for (let i = 0; i < str.length; i++) {
            if (jeSlovo(str[i])) return true;
        }
        return false;
    };

    let isAllUpperCase = function (str) {
        let trimmed = str.trim();
        if (trimmed.length === 0) return false;
        if (!imaSlovoUStringu(trimmed)) return false;

        for (let i = 0; i < trimmed.length; i++) {
            let char = trimmed[i];
            if (!jeVelikoSlovo(char) && !jeRazmak(char)) {
                return false;
            }
        }
        return true;
    };

    let isEmptyLine = function (line) {
        return line.trim().length === 0;
    };

    let isParenthesisLine = function (line) {
        return line.trim().match(/^\(.+\)$/);
    };

    let isSceneHeading = function (line) {
        let trimmed = line.trim().toUpperCase();
        
        if (!trimmed.match(/^(INT\.|EXT\.)/)) {
            return false;
        }
        
        if (trimmed.indexOf('-') === -1) return false;
        
        let timeWords = ['DAY', 'NIGHT', 'AFTERNOON', 'MORNING', 'EVENING'];
        for (let i = 0; i < timeWords.length; i++) {
            if (trimmed.indexOf(timeWords[i]) !== -1) {
                return true;
            }
        }
        
        return false;
    };

    let isRoleName = function (line, lines, index) {
        let trimmed = line.trim();
        if (!isAllUpperCase(trimmed)) return false;
        if (isSceneHeading(trimmed)) return false;
        
        for (let i = index + 1; i < lines.length; i++) {
            let nextLine = lines[i];
            if (isEmptyLine(nextLine)) continue;
            if (isParenthesisLine(nextLine)) continue;
            if (isAllUpperCase(nextLine.trim()) || isSceneHeading(nextLine)) return false;
            return true;
        }
        return false;
    };

    let extractWords = function (text) {
        let words = text.match(/[a-zA-ZčćžšđČĆŽŠĐ'-]+/g);
        if (!words) return [];
        
        let result = [];
        for (let i = 0; i < words.length; i++) {
            let word = words[i].replace(/^[-']+|[-']+$/g, '');
            if (word.length > 0 && imaSlovoUStringu(word)) {
                result.push(word);
            }
        }
        return result;
    };

    let extractWordsWithFormatting = function (node, isBold, isItalic) {
        let results = [];
        
        if (node.nodeType === Node.TEXT_NODE) {
            let words = extractWords(node.textContent);
            for (let i = 0; i < words.length; i++) {
                results.push({ word: words[i], bold: isBold, italic: isItalic });
            }
        } else if (node.nodeType === Node.ELEMENT_NODE) {
            let tagName = node.nodeName.toLowerCase();
            let newBold = isBold;
            let newItalic = isItalic;
            
            if (tagName === 'b' || tagName === 'strong') {
                newBold = true;
            }
            if (tagName === 'i' || tagName === 'em') {
                newItalic = true;
            }
            
            let style = window.getComputedStyle(node);
            if (style.fontWeight === 'bold' || parseInt(style.fontWeight) >= 700) {
                newBold = true;
            }
            if (style.fontStyle === 'italic') {
                newItalic = true;
            }
            
            let children = node.childNodes;
            for (let i = 0; i < children.length; i++) {
                let childResults = extractWordsWithFormatting(children[i], newBold, newItalic);
                for (let j = 0; j < childResults.length; j++) {
                    results.push(childResults[j]);
                }
            }
        }
        
        return results;
    };

    let levenshteinDistance = function (a, b) {
        let matrix = [];
        
        for (let i = 0; i <= b.length; i++) {
            matrix[i] = [i];
        }
        for (let j = 0; j <= a.length; j++) {
            matrix[0][j] = j;
        }
        
        for (let i = 1; i <= b.length; i++) {
            for (let j = 1; j <= a.length; j++) {
                if (b[i - 1] === a[j - 1]) {
                    matrix[i][j] = matrix[i - 1][j - 1];
                } else {
                    let zamjena = matrix[i - 1][j - 1] + 1;
                    let brisanje = matrix[i - 1][j] + 1;
                    let umetanje = matrix[i][j - 1] + 1;
                    
                    let min = zamjena;
                    if (brisanje < min) min = brisanje;
                    if (umetanje < min) min = umetanje;
                    
                    matrix[i][j] = min;
                }
            }
        }
        
        return matrix[b.length][a.length];
    };

    let areSimilar = function (nameA, nameB) {
        let a = nameA.toUpperCase().trim();
        let b = nameB.toUpperCase().trim();
        let dist = levenshteinDistance(a, b);
        
        if (a.length > 5 && b.length > 5) {
            return dist <= 2;
        } else {
            return dist <= 1;
        }
    };

    let parseScript = function () {
        let lines = getLines();
        let scenes = [];
        let currentScene = null;
        let currentDialogSegment = null;
        let currentSpeechBlock = null;
        let replicaCounter = 0;
        let inSpeechBlock = false;

        for (let i = 0; i < lines.length; i++) {
            let line = lines[i];
            let trimmed = line.trim();

            if (isSceneHeading(line)) {
                if (currentDialogSegment && currentDialogSegment.replicas.length > 0) {
                    if (currentScene) currentScene.dialogSegments.push(currentDialogSegment);
                }
                currentScene = {
                    title: trimmed,
                    dialogSegments: [],
                    lines: []
                };
                scenes.push(currentScene);
                currentDialogSegment = null;
                currentSpeechBlock = null;
                replicaCounter = 0;
                inSpeechBlock = false;
                continue;
            }

            if (!currentScene) {
                currentScene = { title: '', dialogSegments: [], lines: [] };
                scenes.push(currentScene);
            }

            currentScene.lines.push(line);

            if (isEmptyLine(line)) {
                if (currentSpeechBlock) {
                    currentSpeechBlock = null;
                }
                inSpeechBlock = false;
                continue;
            }

            if (isParenthesisLine(line)) {
                continue;
            }

            if (isRoleName(line, lines, i)) {
                if (!currentDialogSegment) {
                    currentDialogSegment = {
                        segmentNumber: currentScene.dialogSegments.length + 1,
                        replicas: []
                    };
                }
                
                replicaCounter++;
                currentSpeechBlock = {
                    role: line.trim(),
                    lines: [],
                    position: replicaCounter
                };
                currentDialogSegment.replicas.push(currentSpeechBlock);
                inSpeechBlock = true;
                continue;
            }

            if (inSpeechBlock && currentSpeechBlock) {
                currentSpeechBlock.lines.push(trimmed);
            } else {
                if (currentDialogSegment && currentDialogSegment.replicas.length > 0) {
                    currentScene.dialogSegments.push(currentDialogSegment);
                    currentDialogSegment = null;
                }
                currentSpeechBlock = null;
                inSpeechBlock = false;
            }
        }

        if (currentDialogSegment && currentDialogSegment.replicas.length > 0) {
            if (currentScene) currentScene.dialogSegments.push(currentDialogSegment);
        }

        return scenes;
    };

    let dajBrojRijeci = function () {
        let wordsWithFormat = extractWordsWithFormatting(editorDiv, false, false);
        
        let ukupno = wordsWithFormat.length;
        let boldiranih = 0;
        let italic = 0;
        
        for (let i = 0; i < wordsWithFormat.length; i++) {
            if (wordsWithFormat[i].bold) boldiranih++;
            if (wordsWithFormat[i].italic) italic++;
        }
        
        return {
            ukupno: ukupno,
            boldiranih: boldiranih,
            italic: italic
        };
    };

    let dajUloge = function () {
        let lines = getLines();
        let roles = [];
        let seen = [];
        
        for (let i = 0; i < lines.length; i++) {
            if (isRoleName(lines[i], lines, i)) {
                let roleName = lines[i].trim();
                let found = false;
                for (let j = 0; j < seen.length; j++) {
                    if (seen[j] === roleName) {
                        found = true;
                        break;
                    }
                }
                if (!found) {
                    seen.push(roleName);
                    roles.push(roleName);
                }
            }
        }
        
        return roles;
    };

    let pogresnaUloga = function () {
        let lines = getLines();
        let roleCount = {};
        
        for (let i = 0; i < lines.length; i++) {
            if (isRoleName(lines[i], lines, i)) {
                let roleName = lines[i].trim();
                if (roleCount[roleName] === undefined) {
                    roleCount[roleName] = 0;
                }
                roleCount[roleName]++;
            }
        }
        
        let roleNames = Object.keys(roleCount);
        let potentiallyWrong = [];
        
        for (let i = 0; i < roleNames.length; i++) {
            let nameA = roleNames[i];
            let countA = roleCount[nameA];
            
            for (let j = 0; j < roleNames.length; j++) {
                if (i === j) continue;
                let nameB = roleNames[j];
                let countB = roleCount[nameB];
                
                if (areSimilar(nameA, nameB)) {
                    if (countB >= 4 && countB - countA >= 3) {
                        let found = false;
                        for (let k = 0; k < potentiallyWrong.length; k++) {
                            if (potentiallyWrong[k] === nameA) {
                                found = true;
                                break;
                            }
                        }
                        if (!found) {
                            potentiallyWrong.push(nameA);
                        }
                    }
                }
            }
        }
        
        return potentiallyWrong;
    };

    let brojLinijaTeksta = function (uloga) {
        let lines = getLines();
        let totalLines = 0;
        let ulogaUpper = (uloga || '').toUpperCase().trim();
        let inRole = false;
        
        for (let i = 0; i < lines.length; i++) {
            let trimmed = lines[i].trim();
            
            if (isRoleName(lines[i], lines, i)) {
                inRole = (trimmed.toUpperCase() === ulogaUpper);
                continue;
            }
            
            if (isEmptyLine(lines[i])) {
                inRole = false;
                continue;
            }
            
            if (isSceneHeading(lines[i])) {
                inRole = false;
                continue;
            }
            
            if (isParenthesisLine(lines[i])) {
                continue;
            }
            
            if (inRole) {
                totalLines++;
            }
        }
        
        return totalLines;
    };

    let scenarijUloge = function (uloga) {
        let scenes = parseScript();
        let ulogaUpper = (uloga || '').toUpperCase().trim();
        let result = [];
        
        for (let s = 0; s < scenes.length; s++) {
            let scene = scenes[s];
            for (let d = 0; d < scene.dialogSegments.length; d++) {
                let segment = scene.dialogSegments[d];
                for (let i = 0; i < segment.replicas.length; i++) {
                    let replica = segment.replicas[i];
                    
                    if (replica.role.toUpperCase() === ulogaUpper) {
                        let prethodni = null;
                        let sljedeci = null;
                        
                        if (i > 0) {
                            let prev = segment.replicas[i - 1];
                            prethodni = {
                                uloga: prev.role,
                                linije: prev.lines.join('\n')
                            };
                        }
                        
                        if (i < segment.replicas.length - 1) {
                            let next = segment.replicas[i + 1];
                            sljedeci = {
                                uloga: next.role,
                                linije: next.lines.join('\n')
                            };
                        }
                        
                        result.push({
                            scena: scene.title,
                            pozicijaUTekstu: replica.position,
                            prethodni: prethodni,
                            trenutni: {
                                uloga: replica.role,
                                linije: replica.lines.join('\n')
                            },
                            sljedeci: sljedeci
                        });
                    }
                }
            }
        }
        
        return result;
    };

    let grupisiUloge = function () {
        let scenes = parseScript();
        let result = [];
        
        for (let s = 0; s < scenes.length; s++) {
            let scene = scenes[s];
            for (let d = 0; d < scene.dialogSegments.length; d++) {
                let segment = scene.dialogSegments[d];
                let rolesInSegment = [];
                let seenRoles = [];
                
                for (let i = 0; i < segment.replicas.length; i++) {
                    let role = segment.replicas[i].role;
                    let found = false;
                    for (let j = 0; j < seenRoles.length; j++) {
                        if (seenRoles[j] === role) {
                            found = true;
                            break;
                        }
                    }
                    if (!found) {
                        seenRoles.push(role);
                        rolesInSegment.push(role);
                    }
                }
                
                if (rolesInSegment.length > 0) {
                    result.push({
                        scena: scene.title,
                        segment: segment.segmentNumber,
                        uloge: rolesInSegment
                    });
                }
            }
        }
        
        return result;
    };

    let formatirajTekst = function (komanda) {
        if (komanda !== 'bold' && komanda !== 'italic' && komanda !== 'underline') {
            return false;
        }
        
        let selection = window.getSelection();
        
        if (!selection || selection.isCollapsed || selection.rangeCount === 0) {
            return false;
        }
        
        let range = selection.getRangeAt(0);
        
        let isStartInEditor = editorDiv.contains(range.startContainer);
        let isEndInEditor = editorDiv.contains(range.endContainer);
        
        if (!isStartInEditor || !isEndInEditor) {
            return false;
        }
        
        document.execCommand(komanda, false, null);
        
        return true;
    };

    return {
        dajBrojRijeci: dajBrojRijeci,
        dajUloge: dajUloge,
        pogresnaUloga: pogresnaUloga,
        brojLinijaTeksta: brojLinijaTeksta,
        scenarijUloge: scenarijUloge,
        grupisiUloge: grupisiUloge,
        formatirajTekst: formatirajTekst
    };
};
