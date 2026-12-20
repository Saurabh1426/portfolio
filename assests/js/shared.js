/* Shared command API for same-origin pages
   - Provides SiteCommands.registerCommand(name, handler)
   - SiteCommands.runCommand(name, payload, {broadcast, timeout}) => Promise
   - SiteCommands.fetchPage(path) => fetch text
   - SiteCommands.fetchResumeFrom(path) => attempts to extract `resumeData` object from page
   Uses BroadcastChannel to communicate between open pages of the same origin.
*/
(function (global) {
    if (global.SiteCommands) return;

    const channelName = 'site-commands-channel';
    let bc = null;
    try { bc = new BroadcastChannel(channelName); } catch (e) { bc = null; }

    const handlers = new Map();

    function registerCommand(name, handler) {
        if (typeof name !== 'string' || typeof handler !== 'function') return;
        handlers.set(name, handler);
    }

    function _handleIncoming(msg) {
        if (!msg || !msg.type) return;
        if (msg.type === 'run' && msg.name) {
            const h = handlers.get(msg.name);
            if (h) {
                Promise.resolve()
                    .then(() => h(msg.payload))
                    .then(result => {
                        bc && bc.postMessage({ type: 'response', requestId: msg.requestId, result });
                    })
                    .catch(error => {
                        bc && bc.postMessage({ type: 'response', requestId: msg.requestId, error: String(error) });
                    });
            }
        }
    }

    if (bc) bc.addEventListener('message', (ev) => _handleIncoming(ev.data));

    function runCommand(name, payload, opts = {}) {
        const { broadcast = false, timeout = 1000 } = opts;
        // local handler first
        if (handlers.has(name)) {
            try {
                return Promise.resolve(handlers.get(name)(payload));
            } catch (e) {
                return Promise.reject(e);
            }
        }

        if (broadcast && bc) {
            const requestId = Math.random().toString(36).slice(2);
            const responses = [];
            function onMessage(ev) {
                const data = ev.data;
                if (!data || data.type !== 'response' || data.requestId !== requestId) return;
                responses.push(data);
            }
            bc.addEventListener('message', onMessage);
            bc.postMessage({ type: 'run', name, payload, requestId });

            return new Promise((resolve) => {
                setTimeout(() => {
                    bc.removeEventListener('message', onMessage);
                    resolve(responses);
                }, timeout);
            });
        }

        return Promise.reject(new Error('No handler found for ' + name));
    }

    function fetchPage(path) {
        return fetch(path, { cache: 'no-store' }).then(r => {
            if (!r.ok) throw new Error('Fetch failed: ' + r.status);
            return r.text();
        });
    }

    // Try to extract a JS object literal named `resumeData` from fetched HTML.
    function fetchResumeFrom(path = 'about.html') {
        return fetchPage(path).then(text => {
            const match = text.match(/const\s+resumeData\s*=\s*(\{[\s\S]*?\})\s*;/m);
            if (!match) return null;
            const objText = match[1];
            // Evaluate object literal safely by wrapping in parentheses
            try {
                // eslint-disable-next-line no-new-func
                const fn = new Function('return (' + objText + ');');
                return fn();
            } catch (e) {
                return null;
            }
        });
    }

    global.SiteCommands = {
        registerCommand,
        runCommand,
        fetchPage,
        fetchResumeFrom,
        _internal: { bcAvailable: !!bc }
    };
})(window);
