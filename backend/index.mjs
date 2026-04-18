import express from 'express';
import { genkit, z } from 'genkit';
import { googleAI } from '@genkit-ai/google-genai';
import { anthropic } from '@genkit-ai/anthropic';
import cors from 'cors';

const app = express();
app.use(express.json());
app.use(cors());

// Map our identifier strings to Genkit model references
const getModelRef = (modelId) => {
  const MAP = {
    // Standard stable aliases
    'googleai/gemini-3.1-flash-lite-preview': 'googleai/gemini-3.1-flash-lite-preview',
    'googleai/gemini-3.1-flash':              'googleai/gemini-2.5-flash',
    'googleai/gemini-3.1-pro-preview':        'googleai/gemini-3.1-pro-preview',
    
    'anthropic/claude-haiku-4-5':             'anthropic/claude-haiku-4-5-20251001',
    'anthropic/claude-sonnet-4-6':            'anthropic/claude-sonnet-4-6',
    'anthropic/claude-opus-4-7':              'anthropic/claude-opus-4-7',
  };
  
  return MAP[modelId] || modelId;
};

const FALLBACK_ORDER = [
  'googleai/gemini-3.1-flash-lite-preview',
  'googleai/gemini-3.1-flash',
  'anthropic/claude-haiku-4-5',
  'anthropic/claude-sonnet-4-6',
  'googleai/gemini-3.1-pro-preview',
  'anthropic/claude-opus-4-7'
];

function getAiInstance(googleKey, anthropicKey) {
  return genkit({
    plugins: [
      googleAI({ apiKey: googleKey || 'dummy' }),
      anthropic({ apiKey: anthropicKey || 'dummy' }),
    ],
  });
}

const RefineResponseSchema = z.object({
  suggestion: z.string().describe('The professional, polite rewrite of the comment'),
  originalVibe: z.enum(['negative', 'neutral', 'positive']).describe('Categorical sentiment of original text'),
  refinedVibe: z.enum(['negative', 'neutral', 'positive']).describe('Categorical sentiment of refined text'),
  originalScore: z.number().describe('A score from 0-100 indicating how polite the original version is'),
  refinedScore: z.number().describe('A score from 0-100 indicating how polite the refined version is'),
});

const PROMPT = (text, tone = 'professional') => {
  let toneInst = 'be professional, polite, and constructive.';
  if (tone === 'kind') toneInst = 'be warm, empathetic, and encouraging, focusing on a kind and supportive tone.';
  if (tone === 'concise') toneInst = 'be extremely brief, direct, and efficient, removing any unnecessary filler while staying polite.';

  return `Rewrite the following GitHub comment. Your goal is to rewrite the text to ${toneInst}
Analyze the sentiment and calculate a "Politeness Score" (0-100) for BOTH the original and your refined version.

IMPORTANT: Your response MUST be a valid JSON object with exactly these keys:
- "suggestion": The professional rewrite of the comment.
- "originalVibe": "negative" | "neutral" | "positive"
- "refinedVibe": "negative" | "neutral" | "positive"
- "originalScore": 0-100 score for original text.
- "refinedScore": 0-100 score for refined text.

Ensure the "suggestion" key appears FIRST in the JSON object to enable faster streaming.

Text to refine:
"${text}"`;
};

const SAFETY = [
  { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_NONE' },
  { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_NONE' },
  { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_NONE' },
  { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_NONE' },
];

app.post('/refine', async (req, res) => {
  const { text, model: requestedModel, tone, googleApiKey, anthropicApiKey } = req.body;

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  let ai;
  try {
    ai = getAiInstance(googleApiKey, anthropicApiKey);
  } catch (err) {
    res.write(JSON.stringify({ error: 'Failed to initialize AI: ' + err.message }));
    return res.end();
  }

  const modelList = requestedModel ? [requestedModel, ...FALLBACK_ORDER.filter(m => m !== requestedModel)] : FALLBACK_ORDER;

  let success = false;
  for (const modelId of modelList) {
    const model = getModelRef(modelId);
    if (!model) continue;

    try {
      console.log(`Trying model: ${modelId}`);
      const { stream } = await ai.generateStream({
        model,
        prompt: PROMPT(text, tone),
        output: { schema: RefineResponseSchema },
        config: { safetySettings: SAFETY },
      });

      let fullContent = '';
      for await (const chunk of stream) {
        // If the model provides parsed output (common in Genkit 1.x with schemas), 
        // we can serialize it. But our extension expects raw JSON fragments to append.
        // So we prioritize raw text if available.
        const text = chunk.text || '';
        if (text.length > 0) {
          fullContent += text;
          res.write(text);
        }
      }
      console.log(`Full response from ${modelId}:`, fullContent);
      success = true;
      break;
    } catch (err) {
      console.error(`Error with model ${modelId}:`, err.message);
    }
  }

  if (!success) {
    res.write(JSON.stringify({ error: 'All models failed.' }));
  }
  res.end();
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Genkit server running on http://localhost:${PORT}`);
});
