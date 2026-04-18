const FALLBACK_ORDER = [
  'googleai/gemini-3.1-flash-lite-preview',
  'googleai/gemini-2.5-flash',
  'anthropic/claude-haiku-4-5-20251001',
  'anthropic/claude-sonnet-4-6',
  'googleai/gemini-3.1-pro-preview',
  'anthropic/claude-opus-4-7',
];

const PROMPT = (text: string, tone = 'professional') => {
  let toneInst = 'be professional, polite, and constructive.';
  if (tone === 'kind')
    toneInst = 'be warm, empathetic, and encouraging, focusing on a kind and supportive tone.';
  if (tone === 'concise')
    toneInst =
      'be extremely brief, direct, and efficient, removing any unnecessary filler while staying polite.';

  return `Rewrite the following GitHub comment. Your goal is to rewrite the text to ${toneInst}
Analyze the sentiment and calculate a "Politeness Score" (0-100) for BOTH the original and your refined version.

IMPORTANT: Your response MUST be a valid JSON object with exactly these keys:
- "suggestion": The professional rewrite of the comment.
- "originalVibe": "negative" | "neutral" | "positive"
- "refinedVibe": "negative" | "neutral" | "positive"
- "originalScore": 0-100 score for original text.
- "refinedScore": 0-100 score for refined text.

Ensure the "suggestion" key appears FIRST in the JSON object.

Text to refine:
"${text}"`;
};

async function callGoogleAPI(
  model: string,
  prompt: string,
  apiKey: string,
  signal: AbortSignal,
  port: chrome.runtime.Port
) {
  const actualModel = model.replace('googleai/', '');
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${actualModel}:streamGenerateContent?alt=sse&key=${apiKey}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'OBJECT',
          properties: {
            suggestion: { type: 'STRING' },
            originalVibe: { type: 'STRING', enum: ['negative', 'neutral', 'positive'] },
            refinedVibe: { type: 'STRING', enum: ['negative', 'neutral', 'positive'] },
            originalScore: { type: 'NUMBER' },
            refinedScore: { type: 'NUMBER' },
          },
          required: ['suggestion', 'originalVibe', 'refinedVibe', 'originalScore', 'refinedScore'],
        },
      },
    }),
    signal,
  });

  if (!response.ok) {
    throw new Error(`Google API Error: ${response.statusText}`);
  }

  const reader = response.body?.getReader();
  if (!reader) throw new Error('No readable stream');
  const decoder = new TextDecoder();

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    const chunk = decoder.decode(value, { stream: true });

    const lines = chunk.split('\n');
    for (const line of lines) {
      if (line.startsWith('data: ')) {
        const dataStr = line.slice(6);
        if (dataStr === '[DONE]') continue;
        try {
          const data = JSON.parse(dataStr);
          const textChunk = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
          if (textChunk) {
            port.postMessage({ chunk: textChunk });
          }
        } catch (e) {
          // parse error on incomplete chunk, ignore
        }
      }
    }
  }
}

async function callAnthropicAPI(
  model: string,
  prompt: string,
  apiKey: string,
  signal: AbortSignal,
  port: chrome.runtime.Port
) {
  const actualModel = model.replace('anthropic/', '');
  // Mapping shortcuts to real model names for Anthropic
  let mappedModel = actualModel;
  if (actualModel === 'claude-haiku-4-5') mappedModel = 'claude-3-5-haiku-20241022';
  if (actualModel === 'claude-sonnet-4-6') mappedModel = 'claude-3-7-sonnet-20250219';
  if (actualModel === 'claude-opus-4-7') mappedModel = 'claude-3-opus-20240229';

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: mappedModel,
      max_tokens: 1024,
      system:
        'You are a professional editor. You must ONLY output valid JSON. No conversational text, no markdown fences.',
      messages: [{ role: 'user', content: prompt }],
      stream: true,
    }),
    signal,
  });

  if (!response.ok) {
    throw new Error(`Anthropic API Error: ${response.statusText} - ${await response.text()}`);
  }

  const reader = response.body?.getReader();
  if (!reader) throw new Error('No readable stream');
  const decoder = new TextDecoder();

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    const chunk = decoder.decode(value, { stream: true });

    const lines = chunk.split('\n');
    for (const line of lines) {
      if (line.startsWith('data: ')) {
        const dataStr = line.slice(6);
        if (dataStr === '[DONE]') continue;
        try {
          const data = JSON.parse(dataStr);
          if (data.type === 'content_block_delta' && data.delta?.text) {
            port.postMessage({ chunk: data.delta.text });
          }
        } catch (e) {}
      }
    }
  }
}

let activeAbortController: AbortController | null = null;

chrome.runtime.onConnect.addListener((port) => {
  if (port.name === 'refineStream') {
    port.onMessage.addListener(async (request) => {
      if (request.action === 'refineComment') {
        try {
          if (activeAbortController) activeAbortController.abort();
          activeAbortController = new AbortController();

          const modelList = request.model
            ? [request.model, ...FALLBACK_ORDER.filter((m) => m !== request.model)]
            : FALLBACK_ORDER;

          let success = false;
          let lastError = '';

          for (const modelId of modelList) {
            try {
              console.log(`Trying model: ${modelId}`);
              if (modelId.startsWith('googleai/') && request.googleApiKey) {
                await callGoogleAPI(
                  modelId,
                  PROMPT(request.text, request.tone),
                  request.googleApiKey,
                  activeAbortController.signal,
                  port
                );
                success = true;
                break;
              } else if (modelId.startsWith('anthropic/') && request.anthropicApiKey) {
                await callAnthropicAPI(
                  modelId,
                  PROMPT(request.text, request.tone),
                  request.anthropicApiKey,
                  activeAbortController.signal,
                  port
                );
                success = true;
                break;
              }
            } catch (err: any) {
              if (err.name === 'AbortError') throw err;
              console.warn(`[Handled] Error with model ${modelId}:`, err.message);
              lastError = err.message;

              // If it's a terminal error (credits, invalid key), don't try other models
              if (
                lastError.includes('credit balance is too low') ||
                lastError.includes('API key not valid') ||
                lastError.includes('invalid api key')
              ) {
                throw err;
              }
            }
          }

          if (!success) {
            throw new Error(`All models failed. Last error: ${lastError}`);
          }

          port.postMessage({ done: true });
        } catch (error: any) {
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
      .then((res) => res.json())
      .then((data) => sendResponse({ data }))
      .catch((error) => sendResponse({ error: error.message }));
    return true;
  }
});
