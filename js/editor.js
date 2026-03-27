document.addEventListener('DOMContentLoaded', function () {
    let divEditor = document.getElementById('divEditor');
    let porukeDiv = document.getElementById('poruke');
    let editor = null;

    try {
        editor = EditorTeksta(divEditor);
        prikaziPoruku('Editor uspješno inicijaliziran.', 'success');
    } catch (e) {
        prikaziPoruku('Greška: ' + e.message, 'error');
        return;
    }

    function prikaziPoruku(tekst, tip) {
        porukeDiv.innerHTML = '';
        let poruka = document.createElement('div');
        if (tip) {
            poruka.className = 'poruka ' + tip;
        } else {
            poruka.className = 'poruka info';
        }
        poruka.innerHTML = tekst;
        porukeDiv.appendChild(poruka);
    }

    function prikaziFormu(labelTekst, callback) {
        porukeDiv.innerHTML = '';
        let forma = document.createElement('div');
        forma.className = 'poruka-forma';

        let label = document.createElement('label');
        label.textContent = labelTekst;
        label.setAttribute('for', 'ulogaInput');

        let input = document.createElement('input');
        input.type = 'text';
        input.id = 'ulogaInput';
        input.className = 'uloga-input';
        input.placeholder = 'Npr. MARKO, ANA...';

        let dugme = document.createElement('button');
        dugme.textContent = 'Potvrdi';
        dugme.className = 'forma-btn';

        dugme.onclick = function () {
            let vrijednost = input.value.trim();
            if (vrijednost) {
                callback(vrijednost);
            }
        };

        input.onkeypress = function (e) {
            if (e.key === 'Enter') {
                let vrijednost = input.value.trim();
                if (vrijednost) {
                    callback(vrijednost);
                }
            }
        };

        forma.appendChild(label);
        forma.appendChild(input);
        forma.appendChild(dugme);
        porukeDiv.appendChild(forma);
        input.focus();
    }

    function formatirajGrupisiUloge(rezultat) {
        let html = '<div class="rezultat-grupe">';
        html = html + '<h4>Dijalog segmenti po scenama:</h4>';

        for (let i = 0; i < rezultat.length; i++) {
            let grupa = rezultat[i];
            html = html + '<div class="grupa-item">';
            html = html + '<div class="grupa-scena">🎬 ' + grupa.scena + '</div>';
            html = html + '<div class="grupa-segment">Segment #' + grupa.segment + '</div>';
            html = html + '<div class="grupa-uloge">Uloge: ';
            for (let j = 0; j < grupa.uloge.length; j++) {
                html = html + '<span class="uloga-tag">' + grupa.uloge[j] + '</span>';
                if (j < grupa.uloge.length - 1) {
                    html = html + ' ';
                }
            }
            html = html + '</div>';
            html = html + '</div>';
        }

        html = html + '</div>';
        return html;
    }

    function formatirajScenarijUloge(rezultat) {
        let html = '<div class="rezultat-scenarij">';
        html = html + '<h4>Scenarij uloge:</h4>';

        for (let i = 0; i < rezultat.length; i++) {
            let stavka = rezultat[i];
            html = html + '<div class="scenarij-item">';
            html = html + '<div class="scenarij-scena">🎬 ' + stavka.scena + '</div>';
            html = html + '<div class="scenarij-pozicija">Replika #' + stavka.pozicijaUTekstu + '</div>';

            if (stavka.prethodni) {
                html = html + '<div class="scenarij-prethodni">⬆️ Prethodni: <strong>' + stavka.prethodni.uloga + '</strong><br><em>"' + stavka.prethodni.linije + '"</em></div>';
            }

            html = html + '<div class="scenarij-trenutni">➡️ <strong>' + stavka.trenutni.uloga + '</strong><br><em>"' + stavka.trenutni.linije + '"</em></div>';

            if (stavka.sljedeci) {
                html = html + '<div class="scenarij-sljedeci">⬇️ Sljedeći: <strong>' + stavka.sljedeci.uloga + '</strong><br><em>"' + stavka.sljedeci.linije + '"</em></div>';
            }

            html = html + '</div>';
        }

        html = html + '</div>';
        return html;
    }

    let btnBrojRijeci = document.getElementById('btnBrojRijeci');
    btnBrojRijeci.onclick = function () {
        let rezultat = editor.dajBrojRijeci();
        let tekst = '<strong>Broj riječi:</strong><br>';
        tekst = tekst + '• Ukupno: ' + rezultat.ukupno + '<br>';
        tekst = tekst + '• Boldiranih: ' + rezultat.boldiranih + '<br>';
        tekst = tekst + '• Italic: ' + rezultat.italic;
        prikaziPoruku(tekst, 'info');
    };

    let btnUloge = document.getElementById('btnUloge');
    btnUloge.onclick = function () {
        let lines = editor.dajUloge ? editor.dajUloge() : [];
        if (lines && lines.length === 0) {
            prikaziPoruku('Nema pronađenih uloga u tekstu.', 'info');
        } else if (lines) {
            let tekst = '<strong>Pronađene uloge:</strong><br>';
            for (let i = 0; i < lines.length; i++) {
                tekst = tekst + '• ' + lines[i] + '<br>';
            }
            prikaziPoruku(tekst, 'info');
        }
    };

    let btnPogresnaUloga = document.getElementById('btnPogresnaUloga');
    btnPogresnaUloga.onclick = function () {
        let rezultat = editor.pogresnaUloga();
        if (rezultat.length === 0) {
            prikaziPoruku('Nema potencijalno pogrešno napisanih uloga.', 'success');
        } else {
            let tekst = '<strong>Potencijalno pogrešne uloge:</strong><br>';
            for (let i = 0; i < rezultat.length; i++) {
                tekst = tekst + '• ' + rezultat[i] + '<br>';
            }
            prikaziPoruku(tekst, 'warning');
        }
    };

    let btnBrojLinija = document.getElementById('btnBrojLinija');
    btnBrojLinija.onclick = function () {
        prikaziFormu('Unesite ime uloge:', function (uloga) {
            let ulogaUpper = uloga.toUpperCase();
            let rezultat = editor.brojLinijaTeksta(ulogaUpper);
            let tekst = 'Uloga <strong>"' + ulogaUpper + '"</strong> ima <strong>' + rezultat + '</strong> linija teksta.';
            prikaziPoruku(tekst, 'info');
        });
    };

    let btnScenarijUloge = document.getElementById('btnScenarijUloge');
    btnScenarijUloge.onclick = function () {
        prikaziFormu('Unesite ime uloge:', function (uloga) {
            let rezultat = editor.scenarijUloge(uloga.toUpperCase());
            if (rezultat.length === 0) {
                let tekst = 'Uloga <strong>"' + uloga.toUpperCase() + '"</strong> nije pronađena u scenariju.';
                prikaziPoruku(tekst, 'warning');
            } else {
                prikaziPoruku(formatirajScenarijUloge(rezultat), 'info');
            }
        });
    };

    let btnGrupisiUloge = document.getElementById('btnGrupisiUloge');
    btnGrupisiUloge.onclick = function () {
        let rezultat = editor.grupisiUloge();
        if (rezultat.length === 0) {
            prikaziPoruku('Nema pronađenih dijalog segmenata.', 'info');
        } else {
            prikaziPoruku(formatirajGrupisiUloge(rezultat), 'info');
        }
    };

    let btnBold = document.getElementById('btnBold');
    btnBold.onclick = function () {
        let uspjeh = editor.formatirajTekst('bold');
        if (uspjeh === false) {
            prikaziPoruku('Označite tekst unutar editora da biste primijenili formatiranje.', 'warning');
        }
    };

    let btnItalic = document.getElementById('btnItalic');
    btnItalic.onclick = function () {
        let uspjeh = editor.formatirajTekst('italic');
        if (uspjeh === false) {
            prikaziPoruku('Označite tekst unutar editora da biste primijenili formatiranje.', 'warning');
        }
    };

    let btnUnderline = document.getElementById('btnUnderline');
    btnUnderline.onclick = function () {
        let uspjeh = editor.formatirajTekst('underline');
        if (uspjeh === false) {
            prikaziPoruku('Označite tekst unutar editora da biste primijenili formatiranje.', 'warning');
        }
    };

    divEditor.oninput = function () {
        divEditor.style.fontWeight = '';
        let allElements = divEditor.querySelectorAll('*');
        for (let i = 0; i < allElements.length; i++) {
            let el = allElements[i];
            if (el.tagName !== 'B' && el.tagName !== 'STRONG' && !el.classList.contains('scene-heading')) {
                el.style.fontWeight = '';
            }
        }

        let selection = window.getSelection();
        let anchorNode = selection.anchorNode;
        let anchorOffset = selection.anchorOffset;

        let children = divEditor.childNodes;
        for (let i = children.length - 1; i >= 0; i--) {
            let child = children[i];
            if (child.nodeType === 3 && child.textContent.trim() !== '') {
                let wrapper = document.createElement('div');
                wrapper.textContent = child.textContent;
                divEditor.replaceChild(wrapper, child);

                if (anchorNode === child) {
                    let range = document.createRange();
                    range.setStart(wrapper.firstChild, anchorOffset);
                    range.collapse(true);
                    selection.removeAllRanges();
                    selection.addRange(range);
                }
            }
        }
    };

    divEditor.onkeydown = function (e) {
        if (e.key === 'Tab') {
            e.preventDefault();
            document.execCommand('insertText', false, '\t');
        }
    };


    function getScenarioId() {
        return parseInt(document.getElementById('scenarioIdInput').value, 10) || 1;
    }

    function getUserId() {
        return parseInt(document.getElementById('userIdInput').value, 10) || 1;
    }

    function getLineId() {
        return parseInt(document.getElementById('lineIdInput').value, 10) || 1;
    }

    let btnNoviScenarij = document.getElementById('btnNoviScenarij');
    if (btnNoviScenarij) {
        btnNoviScenarij.onclick = function () {
            let title = prompt('Unesite naslov scenarija:', 'Novi scenarij');
            PoziviAjax.postScenario(title, function (status, response) {
                if (status === 200) {
                    document.getElementById('scenarioIdInput').value = response.id;
                    prikaziPoruku('Scenarij kreiran! ID: ' + response.id + ', Naslov: ' + response.title, 'success');
                } else {
                    prikaziPoruku('Greška: ' + response.message, 'error');
                }
            });
        };
    }

    let btnUcitajScenarij = document.getElementById('btnUcitajScenarij');
    if (btnUcitajScenarij) {
        btnUcitajScenarij.onclick = function () {
            let scenarioId = getScenarioId();
            PoziviAjax.getScenario(scenarioId, function (status, response) {
                if (status === 200) {
                    let html = '';
                    for (let i = 0; i < response.content.length; i++) {
                        let line = response.content[i];
                        html += '<div data-line-id="' + line.lineId + '">' + (line.text || '&nbsp;') + '</div>';
                    }
                    divEditor.innerHTML = html;
                    prikaziPoruku('Scenarij učitan: ' + response.title + ' (ID: ' + response.id + ', ' + response.content.length + ' linija)', 'success');
                } else {
                    prikaziPoruku('Greška: ' + response.message, 'error');
                }
            });
        };
    }

    let btnZakljucajLiniju = document.getElementById('btnZakljucajLiniju');
    if (btnZakljucajLiniju) {
        btnZakljucajLiniju.onclick = function () {
            let scenarioId = getScenarioId();
            let lineId = getLineId();
            let userId = getUserId();
            PoziviAjax.lockLine(scenarioId, lineId, userId, function (status, response) {
                if (status === 200) {
                    prikaziPoruku(response.message, 'success');
                } else {
                    prikaziPoruku('Greška (' + status + '): ' + response.message, 'error');
                }
            });
        };
    }

    let btnDodajLiniju = document.getElementById('btnDodajLiniju');
    if (btnDodajLiniju) {
        btnDodajLiniju.onclick = function () {
            let scenarioId = getScenarioId();
            let afterLineId = getLineId();
            let text = document.getElementById('newLineTextInput').value || '';

            PoziviAjax.addLine(scenarioId, afterLineId, text, function (status, response) {
                if (status === 200) {
                    prikaziPoruku('Linija dodana! ID: ' + response.lineId, 'success');
                } else {
                    prikaziPoruku('Greška (' + status + '): ' + response.message, 'error');
                }
            });
        };
    }

    let btnSpasiLiniju = document.getElementById('btnSpasiLiniju');
    if (btnSpasiLiniju) {
        btnSpasiLiniju.onclick = function () {
            let scenarioId = getScenarioId();
            let lineId = getLineId();
            let userId = getUserId();

            let lineElement = divEditor.querySelector('[data-line-id="' + lineId + '"]');
            if (!lineElement) {
                prikaziPoruku('Linija sa ID ' + lineId + ' nije pronađena u editoru. Prvo učitaj scenarij.', 'warning');
                return;
            }

            let lineText = lineElement.innerText || lineElement.textContent || '';
            let lines = [lineText];

            PoziviAjax.lockLine(scenarioId, lineId, userId, function (lockStatus, lockResponse) {
                if (lockStatus === 200) {
                    PoziviAjax.updateLine(scenarioId, lineId, userId, lines, function (updateStatus, updateResponse) {
                        if (updateStatus === 200) {
                            prikaziPoruku(updateResponse.message, 'success');
                        } else {
                            prikaziPoruku('Greška ažuriranja (' + updateStatus + '): ' + updateResponse.message, 'error');
                        }
                    });
                } else {
                    prikaziPoruku('Greška zaključavanja (' + lockStatus + '): ' + lockResponse.message, 'error');
                }
            });
        };
    }

    let btnDeltaPromjene = document.getElementById('btnDeltaPromjene');
    if (btnDeltaPromjene) {
        btnDeltaPromjene.onclick = function () {
            let scenarioId = getScenarioId();
            PoziviAjax.getDeltas(scenarioId, 0, function (status, response) {
                if (status === 200) {
                    if (response.deltas.length === 0) {
                        prikaziPoruku('Nema zabilježenih promjena.', 'info');
                    } else {
                        let html = '<strong>Promjene (' + response.deltas.length + '):</strong><br>';
                        for (let i = 0; i < response.deltas.length; i++) {
                            let d = response.deltas[i];
                            if (d.type === 'line_update') {
                                html += '• [' + d.timestamp + '] Linija ' + d.lineId + ': "' + (d.content || '') + '"<br>';
                            } else if (d.type === 'char_rename') {
                                html += '• [' + d.timestamp + '] Lik: ' + d.oldName + ' → ' + d.newName + '<br>';
                            }
                        }
                        prikaziPoruku(html, 'info');
                    }
                } else {
                    prikaziPoruku('Greška: ' + response.message, 'error');
                }
            });
        };
    }

    let btnZakljucajLik = document.getElementById('btnZakljucajLik');
    if (btnZakljucajLik) {
        btnZakljucajLik.onclick = function () {
            let scenarioId = getScenarioId();
            let userId = getUserId();
            let charName = document.getElementById('charNameInput').value.trim();
            if (!charName) {
                prikaziPoruku('Unesite ime lika!', 'warning');
                return;
            }
            PoziviAjax.lockCharacter(scenarioId, charName, userId, function (status, response) {
                if (status === 200) {
                    prikaziPoruku(response.message, 'success');
                } else {
                    prikaziPoruku('Greška (' + status + '): ' + response.message, 'error');
                }
            });
        };
    }

    let btnPromijeniLik = document.getElementById('btnPromijeniLik');
    if (btnPromijeniLik) {
        btnPromijeniLik.onclick = function () {
            let scenarioId = getScenarioId();
            let userId = getUserId();
            let oldName = document.getElementById('charNameInput').value.trim();
            let newName = document.getElementById('newCharNameInput').value.trim();
            if (!oldName || !newName) {
                prikaziPoruku('Unesite staro i novo ime lika!', 'warning');
                return;
            }
            PoziviAjax.updateCharacter(scenarioId, userId, oldName, newName, function (status, response) {
                if (status === 200) {
                    prikaziPoruku(response.message, 'success');
                } else {
                    prikaziPoruku('Greška (' + status + '): ' + response.message, 'error');
                }
            });
        };
    }
    let btnKreirajCheckpoint = document.getElementById('btnKreirajCheckpoint');
    if (btnKreirajCheckpoint) {
        btnKreirajCheckpoint.onclick = function () {
            let scenarioId = getScenarioId();
            let userId = getUserId();
            PoziviAjax.postCheckpoint(scenarioId, userId, function (status, response) {
                if (status === 200) {
                    prikaziPoruku(response.message, 'success');
                } else {
                    prikaziPoruku('Greška: ' + response.message, 'error');
                }
            });
        };
    }

    let btnPrikaziCheckpointe = document.getElementById('btnPrikaziCheckpointe');
    if (btnPrikaziCheckpointe) {
        btnPrikaziCheckpointe.onclick = function () {
            let scenarioId = getScenarioId();
            PoziviAjax.getCheckpoints(scenarioId, function (status, response) {
                if (status === 200) {
                    if (response.length === 0) {
                        prikaziPoruku('Nema checkpointa za ovaj scenarij.', 'info');
                    } else {
                        let html = '<strong>Checkpoints (' + response.length + '):</strong><br>';
                        for (let i = 0; i < response.length; i++) {
                            let cp = response[i];
                            let date = new Date(cp.timestamp * 1000).toLocaleString();
                            html += '• ID: ' + cp.id + ' (' + date + ')<br>';
                        }
                        prikaziPoruku(html, 'info');
                    }
                } else {
                    prikaziPoruku('Greška: ' + response.message, 'error');
                }
            });
        };
    }

    let btnVratiCheckpoint = document.getElementById('btnVratiCheckpoint');
    if (btnVratiCheckpoint) {
        btnVratiCheckpoint.onclick = function () {
            let scenarioId = getScenarioId();
            let checkpointId = parseInt(document.getElementById('checkpointIdInput').value, 10);
            if (!checkpointId) {
                prikaziPoruku('Unesite ID checkpointa!', 'warning');
                return;
            }
            PoziviAjax.restoreCheckpoint(scenarioId, checkpointId, function (status, response) {
                if (status === 200) {
                    let html = '';
                    for (let i = 0; i < response.content.length; i++) {
                        let line = response.content[i];
                        html += '<div data-line-id="' + line.lineId + '">' + (line.text || '&nbsp;') + '</div>';
                    }
                    divEditor.innerHTML = html;
                    prikaziPoruku('Scenarij uspješno vraćen na checkpoint ' + checkpointId, 'success');
                } else {
                    prikaziPoruku('Greška: ' + response.message, 'error');
                }
            });
        };
    }

    let btnVratiPosljednji = document.getElementById('btnVratiPosljednji');
    if (btnVratiPosljednji) {
        btnVratiPosljednji.onclick = function () {
            let scenarioId = getScenarioId();
            PoziviAjax.getCheckpoints(scenarioId, function (status, response) {
                if (status === 200 && response.length > 0) {
                    let lastCp = response[response.length - 1];
                    PoziviAjax.restoreCheckpoint(scenarioId, lastCp.id, function (restoreStatus, restoreRes) {
                        if (restoreStatus === 200) {
                            let html = '';
                            for (let i = 0; i < restoreRes.content.length; i++) {
                                let line = restoreRes.content[i];
                                html += '<div data-line-id="' + line.lineId + '">' + (line.text || '&nbsp;') + '</div>';
                            }
                            divEditor.innerHTML = html;
                            prikaziPoruku('Vraćeno na posljednji checkpoint (ID ' + lastCp.id + ')', 'success');
                        } else {
                            prikaziPoruku('Greška: ' + restoreRes.message, 'error');
                        }
                    });
                } else if (response.length === 0) {
                    prikaziPoruku('Nema checkpointa za ovaj scenarij.', 'warning');
                } else {
                    prikaziPoruku('Greška: ' + response.message, 'error');
                }
            });
        };
    }
});
