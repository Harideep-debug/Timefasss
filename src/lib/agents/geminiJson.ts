/**
 * Parses JSON returned by Gemini models, stripping optional markdown code fences.
 */
export function parseGeminiJson<T = Record<string, unknown>>(rawText: string | undefined): T {
  const cleaned = (rawText || '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/```$/i, '')
    .trim();
  return JSON.parse(cleaned) as T;
}
