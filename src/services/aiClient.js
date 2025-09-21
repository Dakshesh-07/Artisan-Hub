// Gemini/Vertex API client abstraction.
// Do NOT commit real API keys; supply VITE_GEMINI_API_KEY or use backend proxy.

const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
const USE_VERTEX = import.meta.env.VITE_USE_VERTEX === '1' || import.meta.env.VITE_USE_VERTEX === 'true';
export const GEMINI_MODEL = 'gemini-1.5-flash';
const BASE_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

import { ARTISAN_SYSTEM_PROMPT } from './aiSystemPrompt';
/**
 * Generate richer text with either direct Gemini (browser) or Vertex proxy (server) depending on env.
 */
export async function generateGeminiText(prompt, opts = {}) {
  if (USE_VERTEX) {
    const systemInstruction = opts.systemInstruction || ARTISAN_SYSTEM_PROMPT;
    // Encourage concise output by default
    const options = {
      temperature: opts.temperature ?? 0.7,
      topP: opts.topP ?? 0.9,
      topK: opts.topK ?? 40,
      maxOutputTokens: opts.maxOutputTokens ?? 640,
    };
    return generateViaVertexProxy(prompt, { ...opts, systemInstruction, ...options });
  }
  if (!GEMINI_API_KEY) {
    throw new Error('Missing VITE_GEMINI_API_KEY');
  }
  const {
    maxOutputTokens = 768,
    temperature = 0.85,
    topP = 0.9,
    topK = 40,
    tone = 'expert-friendly',
    minParagraphs = 2,
    bullets = true,
    variation = 0.25,
    systemInstruction
  } = opts;

  const styleHints = [
    'Be vivid but concise; avoid generic filler.',
    'Use concrete artisan / e-commerce examples.',
    'Blend strategy + quick actionable steps.',
    'Add 1 advanced tip many beginners miss.'
  ];
  const shuffled = styleHints
    .map(h => ({ h, r: Math.random() + variation * Math.random() }))
    .sort((a,b)=>a.r-b.r)
    .map(o=>o.h)
    .slice(0,3)
    .join(' ');
  const structural = bullets ? 'If listing multiple tactics, prefer crisp bullet points or numbered steps.' : '';
  const enrichedPrompt = `${systemInstruction ? `[SYSTEM] ${systemInstruction}\n` : ''}Tone: ${tone}. ${shuffled} ${structural}\nRespond to: ${prompt}`;

  const body = {
    contents: [ { parts: [ { text: sanitizePrompt(enrichedPrompt) } ] } ],
    generationConfig: {
      temperature,
      topP,
      topK,
      maxOutputTokens
    },
  };

  const url = `${BASE_URL}?key=${encodeURIComponent(GEMINI_API_KEY)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Gemini request failed (${res.status}): ${text}`);
  }
  const data = await res.json();
  const candidate = data.candidates?.[0];
  if (!candidate) throw new Error('No candidates returned');
  const parts = candidate.content?.parts || [];
  let text = parts.map(p => p.text).join('\n').trim();

  const paras = text.split(/\n+/).filter(p=>p.trim().length>0);
  if (paras.length < minParagraphs) {
    const sentences = text.split(/(?<=[.!?])\s+/).filter(s=>s.trim());
    if (sentences.length >= minParagraphs) {
      text = sentences.map(s=>s.trim()).join('\n\n');
    } else {
      text += `\n\nAdditional Insight: Focus on a tiny iterative experiment this week (e.g., A/B photo background) to gather conversion data.`;
    }
  }
  return text;
}

async function generateViaVertexProxy(prompt, opts){
  const res = await fetch('/api/vertex/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt, systemInstruction: opts.systemInstruction, options: {
      temperature: opts.temperature ?? 0.7,
      topP: opts.topP ?? 0.9,
      topK: opts.topK ?? 40,
      maxOutputTokens: opts.maxOutputTokens ?? 640,
    }})
  });
  if(!res.ok){
    const text = await res.text();
    throw new Error(`Vertex proxy error (${res.status}): ${text}`);
  }
  const data = await res.json();
  return data.text || '';
}

function sanitizePrompt(p) {
  return p?.toString().slice(0, 4000) || '';
}

export function geminiAvailable() {
  // Consider live if either direct key present or vertex proxy mode enabled
  return Boolean(USE_VERTEX || (GEMINI_API_KEY && GEMINI_API_KEY.trim().length > 0));
}

export function geminiDebugInfo() {
  return {
    useVertex: USE_VERTEX,
    hasKey: !!GEMINI_API_KEY,
    keyLength: GEMINI_API_KEY ? GEMINI_API_KEY.length : 0,
    model: GEMINI_MODEL
  };
}
