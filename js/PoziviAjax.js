const PoziviAjax = (function () {
    const BASE_URL = 'http://localhost:3000/api';

    function sendRequest(method, url, data, callback) {
        const xhr = new XMLHttpRequest();
        xhr.open(method, url, true);
        xhr.setRequestHeader('Content-Type', 'application/json');

        xhr.onreadystatechange = function () {
            if (xhr.readyState === 4) {
                let response;
                try {
                    response = JSON.parse(xhr.responseText);
                } catch (e) {
                    response = { message: xhr.responseText || 'Greška prilikom parsiranja odgovora' };
                }
                callback(xhr.status, response);
            }
        };

        xhr.onerror = function () {
            callback(0, { message: 'Mrežna greška' });
        };

        if (data) {
            xhr.send(JSON.stringify(data));
        } else {
            xhr.send();
        }
    }

    return {
        postScenario: function (title, callback) {
            sendRequest('POST', BASE_URL + '/scenarios', { title: title }, callback);
        },

        lockLine: function (scenarioId, lineId, userId, callback) {
            const url = BASE_URL + '/scenarios/' + scenarioId + '/lines/' + lineId + '/lock';
            sendRequest('POST', url, { userId: userId }, callback);
        },

        updateLine: function (scenarioId, lineId, userId, newText, callback) {
            const url = BASE_URL + '/scenarios/' + scenarioId + '/lines/' + lineId;
            sendRequest('PUT', url, { userId: userId, newText: newText }, callback);
        },

        addLine: function (scenarioId, afterLineId, text, callback) {
            const url = BASE_URL + '/scenarios/' + scenarioId + '/lines';
            sendRequest('POST', url, { afterLineId: afterLineId, text: text }, callback);
        },

        lockCharacter: function (scenarioId, characterName, userId, callback) {
            const url = BASE_URL + '/scenarios/' + scenarioId + '/characters/lock';
            sendRequest('POST', url, { userId: userId, characterName: characterName }, callback);
        },

        updateCharacter: function (scenarioId, userId, oldName, newName, callback) {
            const url = BASE_URL + '/scenarios/' + scenarioId + '/characters/update';
            sendRequest('POST', url, { userId: userId, oldName: oldName, newName: newName }, callback);
        },

        getDeltas: function (scenarioId, since, callback) {
            const url = BASE_URL + '/scenarios/' + scenarioId + '/deltas?since=' + since;
            sendRequest('GET', url, null, callback);
        },

        postCheckpoint: function (scenarioId, userId, callback) {
            const url = BASE_URL + '/scenarios/' + scenarioId + '/checkpoint';
            sendRequest('POST', url, { userId: userId }, callback);
        },

        getCheckpoints: function (scenarioId, callback) {
            const url = BASE_URL + '/scenarios/' + scenarioId + '/checkpoints';
            sendRequest('GET', url, null, callback);
        },

        restoreCheckpoint: function (scenarioId, checkpointId, callback) {
            const url = BASE_URL + '/scenarios/' + scenarioId + '/restore/' + checkpointId;
            sendRequest('GET', url, null, callback);
        },

        getScenario: function (scenarioId, callback) {
            const url = BASE_URL + '/scenarios/' + scenarioId;
            sendRequest('GET', url, null, callback);
        }
    };
})();
