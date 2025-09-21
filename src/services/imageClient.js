// Image generation client using Google Generative Language API (Gemini)
// Browser-safe: uses fetch and returns a data URL. No Node fs/Buffer.

const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
const DEFAULT_IMAGE_MODEL = import.meta.env.VITE_GEMINI_IMAGE_MODEL || 'gemini-2.5-flash-image-preview';

function ensureKey() {
	if (!API_KEY) throw new Error('Missing VITE_GEMINI_API_KEY');
}

/**
 * Generate an image for a given prompt using Gemini image-capable model.
 * Returns a data URL suitable for <img src="..." />.
 * @param {string} prompt
 * @param {{model?: string}} [opts]
 * @returns {Promise<{ dataUrl: string, mimeType: string }>} data URL and mime.
 */
export async function generateImageDataUrl(prompt, opts = {}) {
	ensureKey();
	if (!prompt || !prompt.trim()) throw new Error('Prompt is required');

	const model = opts.model || DEFAULT_IMAGE_MODEL;
	const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(API_KEY)}`;

	const body = {
		contents: [
			{
				role: 'user',
				parts: [{ text: prompt.toString().slice(0, 3000) }]
			}
		],
		// generationConfig options can be added here once supported for images
	};

	const res = await fetch(url, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify(body)
	});

	if (!res.ok) {
		const text = await res.text();
		throw new Error(`Image generation failed (${res.status}): ${text}`);
	}
	const data = await res.json();
	const candidate = data.candidates?.[0];
	if (!candidate) throw new Error('No candidates returned');

	const part = (candidate.content?.parts || []).find(p => p.inlineData);
	if (!part?.inlineData?.data) {
		// If safety blocked or text-only response, expose a friendlier error
		const reason = candidate.finishReason || data.promptFeedback?.blockReason || 'No image returned';
		throw new Error(`No image in response (${reason})`);
	}
	const { mimeType = 'image/png', data: b64 } = part.inlineData;
	return { dataUrl: `data:${mimeType};base64,${b64}`, mimeType };
}

/**
 * Convenience: generate image and return an HTMLImageElement for quick previews.
 * @param {string} prompt
 * @param {{model?: string}} [opts]
 * @returns {Promise<HTMLImageElement>}
 */
export async function generateImageElement(prompt, opts = {}) {
	const { dataUrl } = await generateImageDataUrl(prompt, opts);
	const img = new Image();
	img.src = dataUrl;
	return img;
}

export function imageModelAvailable(){
	return Boolean(API_KEY && API_KEY.trim());
}

// Dev convenience: quick test from console
if (import.meta.env.DEV) {
	window._genImage = async (p) => {
		const { dataUrl } = await generateImageDataUrl(p);
		const w = window.open();
		if (w) {
			w.document.write(`<img src="${dataUrl}" style="max-width:100%"/>`);
		}
		return dataUrl;
	};
}

