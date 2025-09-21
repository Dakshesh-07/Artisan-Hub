// Lightweight Vision (multimodal) analysis via Generative Language API (Gemini)
// Uses browser-safe fetch with `VITE_GEMINI_API_KEY`.
// Input can be: File/Blob, data URL string, or remote URL (fetched client-side).

const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
const MODEL = import.meta.env.VITE_GEMINI_VISION_MODEL || 'gemini-2.0-flash-exp';

export function visionModelAvailable() {
  return Boolean(API_KEY);
}

function dataUrlFromBlob(blob, mimeType) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(new Blob([blob], { type: mimeType || blob.type }));
  });
}

async function ensureDataUrl(input) {
  // Accepts File/Blob | string(dataURL or http URL)
  if (typeof input === 'string') {
    if (input.startsWith('data:')) return input;
    // Remote URL: fetch it
    const res = await fetch(input);
    if (!res.ok) throw new Error(`Failed to fetch image: ${res.status}`);
    const blob = await res.blob();
    return dataUrlFromBlob(blob, blob.type);
  }
  if (input instanceof Blob) {
    return dataUrlFromBlob(input, input.type);
  }
  throw new Error('Unsupported input type for vision analysis');
}

export async function analyzeImage({ image, prompt, maxOutputTokens = 512, temperature = 0.3 }) {
  if (!API_KEY) throw new Error('Missing VITE_GEMINI_API_KEY');
  const dataUrl = await ensureDataUrl(image);

  const contents = [
    {
      role: 'user',
      parts: [
        prompt ? { text: String(prompt) } : { text: 'Describe this image in detail.' },
        { inline_data: { mime_type: dataUrl.split(';')[0].replace('data:', ''), data: dataUrl.split(',')[1] } }
      ]
    }
  ];

  const body = {
    contents,
    generationConfig: {
      maxOutputTokens,
      temperature
    }
  };

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${API_KEY}`;
  const resp = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`Vision API error ${resp.status}: ${text}`);
  }
  const json = await resp.json();
  const text = json?.candidates?.[0]?.content?.parts?.map(p => p.text).join('\n').trim();
  return { text: text || '' , raw: json };
}

// Dev helper for console usage:
// window._visionAnalyse(fileOrUrl, 'short prompt').then(console.log)
if (typeof window !== 'undefined') {
  window._visionAnalyse = async (img, prompt) => analyzeImage({ image: img, prompt });
}
