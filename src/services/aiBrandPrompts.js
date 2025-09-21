// Dedicated prompts for brand naming (single suggestion only)

export const BRAND_NAME_SYSTEM = `You are an expert brand naming strategist for artisan businesses. Return exactly ONE distinctive, globally pronounceable brand name that could work across cultures. Constraints: 1–2 words, no quotes, no numbering, no emojis, no trailing punctuation, avoid generic terms (e.g., Craft, Handmade, Artisan) unless used creatively, avoid trademarked names. Output strictly the name text only.`;

export function buildSingleBrandNamePrompt(userDescription = '') {
  return [
    'Propose exactly ONE brand name for the following artisan business.',
    userDescription ? `Business details: ${userDescription}` : '',
    'Rules: keep it short (1–2 words), evocative, and easy to spell globally.',
    'Output: ONLY the brand name, without quotes or additional commentary.'
  ].filter(Boolean).join('\n');
}
