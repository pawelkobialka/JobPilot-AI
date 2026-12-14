import "server-only";

export const APP_VERSION = "1.2.0";
export const DEFAULT_GEMINI_MODEL = "gemini-3.8-flash";

/** Konfiguracja AI czytana wyłącznie po stronie serwera. Klucz API nigdy nie opuszcza tego modułu. */
export function getAiConfig() {
  const apiKey = process.env.GEMINI_API_KEY?.trim() ?? "";
  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
  return { configured: apiKey.length > 0, model, apiKey };
}

/** Bezpieczny do wysłania na klienta opis statusu AI. */
export function getAiStatus() {
  const { configured, model } = getAiConfig();
  return { configured, model, provider: "Google Gemini" as const };
}

export type AiStatus = ReturnType<typeof getAiStatus>;
