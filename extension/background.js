const BACKEND_URL = 'http://localhost:3000/refine';

async function fetchWithRetry(body, retries = 2, delayMs = 600, signal = null) {
    for (let attempt = 0; attempt <= retries; attempt++) {
        try {
            const response = await fetch(BACKEND_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body),
                signal
            });
            return response;
        } catch (networkError) {
            if (networkError.name === 'AbortError') throw networkError;
            if (attempt < retries) {
                await new Promise(r => setTimeout(r, delayMs));
            } else {
                throw new Error('BACKEND_DOWN: Cannot connect to the local backend server. Make sure it is running with: node index.mjs');
            }
        }
    }
}

let activeAbortController = null;

chrome.runtime.onConnect.addListener(port => {
    if (port.name === 'refineStream') {
        port.onMessage.addListener(async request => {
            if (request.action === 'refineComment') {
                try {
                    if (activeAbortController) activeAbortController.abort();
                    activeAbortController = new AbortController();

                    const response = await fetchWithRetry({ 
                        text: request.text,
                        model: request.model,
                        tone: request.tone,
                        googleApiKey: request.googleApiKey,
                        anthropicApiKey: request.anthropicApiKey
                    }, 2, 600, activeAbortController.signal);

                    if (!response.ok) {
                        const err = await response.text();
                        port.postMessage({ error: err || 'Server error' });
                        return;
                    }

                    const reader = response.body.getReader();
                    const decoder = new TextDecoder('utf-8');

                    while (true) {
                        const { done, value } = await reader.read();
                        if (done) break;
                        const chunk = decoder.decode(value, { stream: true });
                        port.postMessage({ chunk });
                    }
                    port.postMessage({ done: true });
                } catch (error) {
                    if (error.name === 'AbortError') {
                        console.log('Generation aborted by user');
                    } else {
                        port.postMessage({ error: error.message });
                    }
                } finally {
                    activeAbortController = null;
                }
            } else if (request.action === 'stopGeneration') {
                if (activeAbortController) {
                    activeAbortController.abort();
                    activeAbortController = null;
                }
            }
        });

        // Clean up on disconnect
        port.onDisconnect.addListener(() => {
            if (activeAbortController) {
                activeAbortController.abort();
                activeAbortController = null;
            }
        });
    }
});

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'getAuthorProfile') {
        fetch('https://api.github.com/users/Celtian')
            .then(res => res.json())
            .then(data => sendResponse({ data }))
            .catch(error => sendResponse({ error: error.message }));
        return true; // Keep channel open for async response
    }
});
