import "server-only";
import { ApiError, FinishReason, GoogleGenAI } from "@google/genai";
import { z, ZodError } from "zod";
import { aiAnalysisSchema, normalizeAnalysis, type AnalysisResult } from "@/lib/analysis-schema";
import { AppError } from "@/lib/errors";
import { getAiConfig } from "@/server/config";
import { buildSystemPrompt, buildUserPrompt } from "./prompt";

/**
 * Limit czasu jednego wywołania Gemini. Zmierzone czasy dla krótkiego CV demo z odpowiedzią JSON wg schematu: 53–86 s
 * (ok. 2 tys. tokenów wyjściowych), więc dawne 90 s przerywało dłuższe CV. Musi być mniejszy niż `maxDuration`
 * trasy /api/analyses i limit czasu po stronie przeglądarki.
 */
export const AI_TIMEOUT_MS = 180_000;

export type AnalyzeParams = {
  cvText: string;
  jobTitle: string;
  companyName?: string;
  jobDescription: string;
};

/** Minimalny interfejs klienta — pozwala podmienić Gemini w testach. */
export type GenAiClient = Pick<GoogleGenAI, "models">;

/** Schemat JSON odpowiedzi wyprowadzony z tego samego schematu Zod, którym walidujemy wynik. */
export const RESPONSE_JSON_SCHEMA = (() => {
  const schema: Record<string, unknown> = z.toJSONSchema(aiAnalysisSchema);
  delete schema.$schema;
  return schema;
})();

const REFUSAL_REASONS: ReadonlySet<string> = new Set([
  FinishReason.SAFETY,
  FinishReason.BLOCKLIST,
  FinishReason.PROHIBITED_CONTENT,
  FinishReason.SPII,
  FinishReason.RECITATION,
]);

/** Tłumaczy błędy SDK Gemini na komunikaty aplikacji. Nie loguje treści CV ani klucza. */
export function mapAiError(err: unknown): AppError {
  if (err instanceof AppError) return err;
  if (err instanceof ZodError || err instanceof SyntaxError) return new AppError("AI_INVALID_RESPONSE");
  if (err instanceof ApiError) {
    const msg = err.message.toLowerCase();
    if (err.status === 401 || err.status === 403 || (err.status === 400 && msg.includes("api key"))) return new AppError("AI_AUTH");
    if (err.status === 429) {
      return msg.includes("quota")
        ? new AppError("AI_RATE_LIMIT", "Wyczerpano limit zapytań lub środków dla klucza Gemini API. Sprawdź limity w Google AI Studio.")
        : new AppError("AI_RATE_LIMIT");
    }
    if (err.status === 504) return new AppError("AI_TIMEOUT");
    if (err.status === 400 || err.status === 404) {
      return new AppError(
        "AI_UNAVAILABLE",
        "Usługa AI odrzuciła zapytanie. Sprawdź, czy model ustawiony w GEMINI_MODEL istnieje i obsługuje odpowiedzi JSON.",
      );
    }
    if (RETRYABLE_STATUSES.has(err.status)) {
      return new AppError("AI_UNAVAILABLE", "Usługa Gemini jest chwilowo przeciążona lub niedostępna (ponowiono próby bez powodzenia). Spróbuj ponownie za kilka minut.");
    }
    return new AppError("AI_UNAVAILABLE");
  }
  if (err instanceof Error && (err.name === "AbortError" || err.name === "TimeoutError")) return new AppError("AI_TIMEOUT");
  // fetch() rzuca TypeError przy braku sieci / DNS.
  if (err instanceof TypeError) {
    return new AppError("AI_UNAVAILABLE", "Brak połączenia z usługą AI. Sprawdź połączenie z internetem i spróbuj ponownie.");
  }
  return new AppError("INTERNAL");
}

let cachedClient: { key: string; client: GoogleGenAI } | null = null;

function getClient(apiKey: string): GoogleGenAI {
  if (cachedClient?.key !== apiKey) {
    cachedClient = { key: apiKey, client: new GoogleGenAI({ apiKey }) };
  }
  return cachedClient.client;
}

/** Ponawiane są wyłącznie chwilowe błędy serwera Gemini. 400/401/403/404/429 i pozostałe — nigdy. */
export const RETRYABLE_STATUSES: ReadonlySet<number> = new Set([500, 502, 503]);
/** Przerwy przed 1. i 2. ponowieniem (łącznie maks. 3 próby). Wszystkie próby mieszczą się w AI_TIMEOUT_MS. */
export const RETRY_DELAYS_MS = [2_000, 6_000] as const;

/** Nagłówek Retry-After: liczba sekund albo data HTTP. Zwraca milisekundy lub null. */
export function parseRetryAfter(value: string | null, now = Date.now()): number | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (/^\d+$/.test(trimmed)) return Number(trimmed) * 1000;
  const date = Date.parse(trimmed);
  return Number.isNaN(date) ? null : Math.max(0, date - now);
}

type Sleep = (ms: number, signal: AbortSignal) => Promise<void>;

const abortableSleep: Sleep = (ms, signal) =>
  new Promise((resolve, reject) => {
    if (signal.aborted) return reject(signal.reason);
    const timer = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => (clearTimeout(timer), reject(signal.reason)), { once: true });
  });

/**
 * Wykonuje analizę CV względem oferty przy użyciu Gemini Developer API (odpowiedź JSON zgodna ze schematem).
 * Chwilowe błędy serwera (HTTP 500/502/503) są ponawiane maks. 2 razy (przerwa ok. 2 s, potem ok. 6 s lub dłużej,
 * jeśli serwer poda Retry-After), a wszystkie próby razem mieszczą się w AI_TIMEOUT_MS.
 * Wynik jest parsowany i walidowany schematem Zod. Przy jakimkolwiek błędzie rzuca AppError — nigdy nie zwraca wyniku zastępczego.
 */
export async function analyzeWithAi(
  params: AnalyzeParams,
  client?: GenAiClient,
  options: { sleep?: Sleep } = {},
): Promise<{ result: AnalysisResult; model: string }> {
  const config = getAiConfig();
  if (!client && !config.configured) throw new AppError("AI_NOT_CONFIGURED");
  const ai = client ?? getClient(config.apiKey);
  const sleep = options.sleep ?? abortableSleep;
  const timeout = AbortSignal.timeout(AI_TIMEOUT_MS);
  const startedAt = Date.now();
  const deadline = startedAt + AI_TIMEOUT_MS;
  const maxAttempts = RETRY_DELAYS_MS.length + 1;
  const contents = buildUserPrompt(params);
  const systemInstruction = buildSystemPrompt();

  try {
    let response: Awaited<ReturnType<GenAiClient["models"]["generateContent"]>> | undefined;
    for (let attempt = 1; !response; attempt++) {
      const attemptStartedAt = Date.now();
      let retryAfter: string | null = null;
      try {
        response = await ai.models.generateContent({
          model: config.model,
          contents,
          config: {
            systemInstruction,
            responseMimeType: "application/json",
            responseJsonSchema: RESPONSE_JSON_SCHEMA,
            abortSignal: timeout,
            // SDK nie udostępnia nagłówków w ApiError — zapamiętujemy Retry-After z odpowiedzi błędu.
            httpOptions: {
              fetch: async (input, init) => {
                const res = await fetch(input, init);
                if (!res.ok) retryAfter = res.headers.get("retry-after");
                return res;
              },
            },
          },
        });
        console.info(`[ai-analysis] próba=${attempt}/${maxAttempts} http=200 czas=${Date.now() - attemptStartedAt}ms`);
      } catch (err) {
        const status = err instanceof ApiError ? err.status : undefined;
        console.error(
          `[ai-analysis] próba=${attempt}/${maxAttempts} ${status ? `http=${status}` : `typ=${err instanceof Error ? err.name : "unknown"}`} czas=${Date.now() - attemptStartedAt}ms`,
        );
        if (status === undefined || !RETRYABLE_STATUSES.has(status) || attempt >= maxAttempts || timeout.aborted) throw err;
        const delay = Math.max(RETRY_DELAYS_MS[attempt - 1], parseRetryAfter(retryAfter) ?? 0);
        // Ponowienie ma sens tylko, jeśli po przerwie zostanie jeszcze czas na odpowiedź w ramach limitu.
        if (Date.now() + delay >= deadline) throw err;
        console.info(`[ai-analysis] ponowienie za ${delay}ms (http=${status})`);
        await sleep(delay, timeout);
      }
    }

    if (response.promptFeedback?.blockReason) throw new AppError("AI_REFUSED");
    const candidate = response.candidates?.[0];
    if (!candidate) throw new AppError("AI_INVALID_RESPONSE");
    if (candidate.finishReason && REFUSAL_REASONS.has(candidate.finishReason)) throw new AppError("AI_REFUSED");
    if (candidate.finishReason === FinishReason.MAX_TOKENS) throw new AppError("AI_INVALID_RESPONSE");

    const text = response.text;
    if (!text?.trim()) throw new AppError("AI_INVALID_RESPONSE");

    const result = normalizeAnalysis(JSON.parse(text));
    const usage = response.usageMetadata;
    console.info(
      `[ai-analysis] OK model=${config.model} czas=${Date.now() - startedAt}ms tokeny_wej=${usage?.promptTokenCount ?? "?"} tokeny_wyj=${usage?.candidatesTokenCount ?? "?"}`,
    );
    return { result, model: response.modelVersion ?? config.model };
  } catch (err) {
    const mapped = timeout.aborted ? new AppError("AI_TIMEOUT") : mapAiError(err);
    // Logujemy tylko kod, typ/status HTTP i czas — bez treści CV, ogłoszenia, komunikatu API ani klucza.
    const cause = err instanceof ApiError ? `http=${err.status}` : `typ=${err instanceof Error ? err.name : "unknown"}`;
    console.error(`[ai-analysis] ${mapped.code} model=${config.model} ${cause} czas=${Date.now() - startedAt}ms`);
    throw mapped;
  }
}
