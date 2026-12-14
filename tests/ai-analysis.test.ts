import { ApiError, FinishReason } from "@google/genai";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { analysisResultSchema } from "@/lib/analysis-schema";
import { AppError } from "@/lib/errors";
import {
  AI_TIMEOUT_MS,
  RESPONSE_JSON_SCHEMA,
  RETRY_DELAYS_MS,
  analyzeWithAi,
  mapAiError,
  parseRetryAfter,
  type GenAiClient,
} from "@/server/services/ai-analysis";

const params = { cvText: "CV kandydata ".repeat(10), jobTitle: "Dev", jobDescription: "Oferta pracy ".repeat(10) };

const parsed = {
  matchScore: 81,
  scoreExplanation: "Wyjaśnienie.",
  summary: "Podsumowanie.",
  strengths: ["A"],
  missingSkills: ["B"],
  matchedSkills: ["C"],
  experienceAnalysis: "D",
  educationAnalysis: "E",
  improvements: [{ section: "S", problem: "P", suggestion: "X", priority: "medium" }],
  recommendedKeywords: ["K"],
  interviewQuestions: ["Q?"],
  applicationMessage: "Dzień dobry",
};

function client(impl: () => Promise<unknown>): GenAiClient {
  return { models: { generateContent: vi.fn(impl) } } as unknown as GenAiClient;
}

const okResponse = (overrides: Record<string, unknown> = {}) => ({
  modelVersion: "gemini-test",
  candidates: [{ finishReason: FinishReason.STOP }],
  text: JSON.stringify(parsed),
  ...overrides,
});

const apiError = (status: number, message: string) => new ApiError({ status, message });
const noSleep = async () => undefined;

async function codeOf(p: Promise<unknown>) {
  const err = await p.catch((e: unknown) => e);
  expect(err).toBeInstanceOf(AppError);
  return (err as AppError).code;
}

describe("analyzeWithAi (Gemini)", () => {
  const env = { ...process.env };
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
  });
  afterEach(() => {
    process.env = { ...env };
    vi.restoreAllMocks();
  });

  it("parsuje JSON i zwraca wynik zwalidowany schematem Zod", async () => {
    const { result, model } = await analyzeWithAi(params, client(async () => okResponse()));
    expect(analysisResultSchema.parse(result)).toEqual(result);
    expect(result.matchScore).toBe(81);
    expect(model).toBe("gemini-test");
  });

  it("wymusza odpowiedź JSON ze schematem i oddziela instrukcje systemowe od danych", async () => {
    process.env.GEMINI_MODEL = "gemini-z-env";
    const c = client(async () => okResponse());
    await analyzeWithAi(params, c);
    const req = (c.models.generateContent as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0];
    expect(req.model).toBe("gemini-z-env");
    expect(req.config.responseMimeType).toBe("application/json");
    expect(req.config.responseJsonSchema).toBe(RESPONSE_JSON_SCHEMA);
    expect(req.config.systemInstruction).toMatch(/ZASADY BEZPIECZEŃSTWA/);
    expect(req.config.abortSignal).toBeInstanceOf(AbortSignal);
    expect(req.contents).toContain("<cv_document>");
    expect(req.contents).not.toMatch(/ZASADY BEZPIECZEŃSTWA/);
  });

  it("schemat JSON odpowiedzi obejmuje wszystkie pola wyniku", () => {
    const schema = RESPONSE_JSON_SCHEMA as { required: string[]; properties: Record<string, unknown> };
    expect(schema).not.toHaveProperty("$schema");
    expect(schema.required.sort()).toEqual(Object.keys(parsed).sort());
  });

  it("zgłasza brak konfiguracji bez GEMINI_API_KEY", async () => {
    delete process.env.GEMINI_API_KEY;
    expect(await codeOf(analyzeWithAi(params))).toBe("AI_NOT_CONFIGURED");
  });

  it("zablokowany prompt → AI_REFUSED", async () => {
    const res = okResponse({ promptFeedback: { blockReason: "SAFETY" }, candidates: [], text: undefined });
    expect(await codeOf(analyzeWithAi(params, client(async () => res)))).toBe("AI_REFUSED");
  });

  it("odpowiedź przerwana ze względów bezpieczeństwa → AI_REFUSED", async () => {
    const res = okResponse({ candidates: [{ finishReason: FinishReason.SAFETY }], text: undefined });
    expect(await codeOf(analyzeWithAi(params, client(async () => res)))).toBe("AI_REFUSED");
  });

  it("ucięta odpowiedź (MAX_TOKENS) → AI_INVALID_RESPONSE", async () => {
    const res = okResponse({ candidates: [{ finishReason: FinishReason.MAX_TOKENS }] });
    expect(await codeOf(analyzeWithAi(params, client(async () => res)))).toBe("AI_INVALID_RESPONSE");
  });

  it.each([
    ["brak kandydatów", { candidates: undefined }],
    ["pusty tekst", { text: "" }],
    ["niepoprawny JSON", { text: "{matchScore: 81" }],
    ["JSON niezgodny ze schematem", { text: JSON.stringify({ matchScore: "dużo" }) }],
  ])("%s → AI_INVALID_RESPONSE", async (_label, overrides) => {
    expect(await codeOf(analyzeWithAi(params, client(async () => okResponse(overrides))))).toBe("AI_INVALID_RESPONSE");
  });

  it("nie loguje treści CV ani klucza", async () => {
    process.env.GEMINI_API_KEY = "tajny-klucz-testowy";
    const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    await analyzeWithAi(params, client(async () => Promise.reject(apiError(500, "boom"))), { sleep: noSleep }).catch(() => undefined);
    const logged = spy.mock.calls.flat().join(" ");
    expect(logged).toContain("AI_UNAVAILABLE");
    expect(logged).not.toContain("CV kandydata");
    expect(logged).not.toContain("tajny-klucz-testowy");
  });

  it("loguje status HTTP i czas, a błąd API (503) nie jest raportowany jako timeout", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const code = await codeOf(analyzeWithAi(params, client(async () => Promise.reject(apiError(503, "The model is overloaded"))), { sleep: noSleep }));
    expect(code).toBe("AI_UNAVAILABLE");
    const logged = spy.mock.calls.flat().join(" ");
    expect(logged).toMatch(/AI_UNAVAILABLE model=\S+ http=503 czas=\d+ms/);
    expect(logged).not.toContain("overloaded");
  });

  it("limity czasu: Gemini < maxDuration trasy < limit przeglądarki", async () => {
    const { maxDuration } = await import("@/app/api/analyses/route");
    const form = await import("node:fs").then((fs) => fs.readFileSync("src/components/analysis/new-analysis-form.tsx", "utf8"));
    const clientTimeout = Number(/timeoutMs: ([\d_]+)/.exec(form)![1].replaceAll("_", ""));
    expect(AI_TIMEOUT_MS).toBeLessThan(maxDuration * 1000);
    expect(maxDuration * 1000).toBeLessThan(clientTimeout);
  });
});

describe("mapAiError", () => {
  it.each([
    [apiError(400, "API key not valid. Please pass a valid API key."), "AI_AUTH"],
    [apiError(403, "Permission denied"), "AI_AUTH"],
    [apiError(429, "Resource has been exhausted"), "AI_RATE_LIMIT"],
    [apiError(504, "Deadline exceeded"), "AI_TIMEOUT"],
    [apiError(404, "models/xyz is not found"), "AI_UNAVAILABLE"],
    [apiError(503, "The model is overloaded"), "AI_UNAVAILABLE"],
    [Object.assign(new Error("aborted"), { name: "AbortError" }), "AI_TIMEOUT"],
    [new TypeError("fetch failed"), "AI_UNAVAILABLE"],
    [new SyntaxError("Unexpected token"), "AI_INVALID_RESPONSE"],
    [new Error("???"), "INTERNAL"],
  ])("%s → %s", (err, code) => {
    expect(mapAiError(err).code).toBe(code);
  });

  it("rozpoznaje wyczerpany limit (quota)", () => {
    expect(mapAiError(apiError(429, "You exceeded your current quota")).message).toMatch(/Google AI Studio/);
  });

  it("komunikat o złym modelu wskazuje GEMINI_MODEL", () => {
    expect(mapAiError(apiError(404, "not found")).message).toMatch(/GEMINI_MODEL/);
  });
});

describe("ponawianie wywołań Gemini", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.spyOn(console, "info").mockImplementation(() => undefined);
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  /** Klient, który kolejno rzuca podane błędy, a potem zwraca poprawną odpowiedź. */
  function flaky(errors: unknown[]) {
    const queue = [...errors];
    const c = client(async () => {
      const next = queue.shift();
      if (next) throw next;
      return okResponse();
    });
    return { c, calls: () => (c.models.generateContent as unknown as ReturnType<typeof vi.fn>).mock.calls.length };
  }

  const recordingSleep = () => {
    const delays: number[] = [];
    return { delays, sleep: async (ms: number) => void delays.push(ms) };
  };

  it.each([500, 502, 503])("ponawia HTTP %i i zwraca wynik po udanym ponowieniu", async (status) => {
    const { c, calls } = flaky([apiError(status, "chwilowy błąd")]);
    const { delays, sleep } = recordingSleep();
    const { result } = await analyzeWithAi(params, c, { sleep });
    expect(result.matchScore).toBe(81);
    expect(calls()).toBe(2);
    expect(delays).toEqual([2_000]);
  });

  it("sukces za trzecim razem: przerwy ok. 2 s i 6 s", async () => {
    const { c, calls } = flaky([apiError(503, "overloaded"), apiError(500, "internal")]);
    const { delays, sleep } = recordingSleep();
    await analyzeWithAi(params, c, { sleep });
    expect(calls()).toBe(3);
    expect(delays).toEqual([...RETRY_DELAYS_MS]);
  });

  it("po wyczerpaniu prób (1 + 2 ponowienia) zwraca czytelny błąd AI_UNAVAILABLE, nie timeout", async () => {
    const { c, calls } = flaky([apiError(503, "a"), apiError(503, "b"), apiError(503, "c"), apiError(503, "d")]);
    const err = (await analyzeWithAi(params, c, { sleep: noSleep }).catch((e: unknown) => e)) as AppError;
    expect(calls()).toBe(3);
    expect(err.code).toBe("AI_UNAVAILABLE");
    expect(err.message).toMatch(/chwilowo przeciążona/);
  });

  it.each([400, 401, 403, 404, 429, 504])("nie ponawia HTTP %i", async (status) => {
    const { c, calls } = flaky([apiError(status, "API key not valid"), apiError(status, "x")]);
    const { delays, sleep } = recordingSleep();
    await analyzeWithAi(params, c, { sleep }).catch(() => undefined);
    expect(calls()).toBe(1);
    expect(delays).toEqual([]);
  });

  it("nie ponawia błędów sieci ani niepoprawnej odpowiedzi", async () => {
    const net = flaky([new TypeError("fetch failed")]);
    await analyzeWithAi(params, net.c, { sleep: noSleep }).catch(() => undefined);
    expect(net.calls()).toBe(1);

    const bad = client(async () => okResponse({ text: "{zepsuty" }));
    expect(await codeOf(analyzeWithAi(params, bad, { sleep: noSleep }))).toBe("AI_INVALID_RESPONSE");
    expect((bad.models.generateContent as unknown as ReturnType<typeof vi.fn>).mock.calls.length).toBe(1);
  });

  it("uwzględnia nagłówek Retry-After, gdy jest dłuższy niż domyślna przerwa", async () => {
    vi.stubGlobal("fetch", async () => new Response("{}", { status: 503, headers: { "retry-after": "5" } }));
    let first = true;
    const c = client(async (...args: unknown[]) => {
      if (!first) return okResponse();
      first = false;
      // Tak jak SDK: wywołuje przekazany fetch, a potem rzuca ApiError ze statusem.
      const req = args[0] as { config: { httpOptions: { fetch: typeof fetch } } };
      await req.config.httpOptions.fetch("https://example.invalid", {});
      throw apiError(503, "overloaded");
    });
    const { delays, sleep } = recordingSleep();
    await analyzeWithAi(params, c, { sleep });
    expect(delays).toEqual([5_000]);
  });

  it("nie ponawia, jeśli Retry-After przekracza pozostały limit czasu", async () => {
    vi.stubGlobal("fetch", async () => new Response("{}", { status: 503, headers: { "retry-after": String(AI_TIMEOUT_MS / 1000 + 60) } }));
    let calls = 0;
    const c = client(async (...args: unknown[]) => {
      calls++;
      const req = args[0] as { config: { httpOptions: { fetch: typeof fetch } } };
      await req.config.httpOptions.fetch("https://example.invalid", {});
      throw apiError(503, "overloaded");
    });
    expect(await codeOf(analyzeWithAi(params, c, { sleep: noSleep }))).toBe("AI_UNAVAILABLE");
    expect(calls).toBe(1);
  });

  it("loguje numer próby, status HTTP i czas — bez treści CV, oferty ani klucza", async () => {
    process.env.GEMINI_API_KEY = "tajny-klucz-testowy";
    const err = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const info = vi.spyOn(console, "info").mockImplementation(() => undefined);
    await analyzeWithAi(params, flaky([apiError(503, "overloaded CV kandydata")]).c, { sleep: noSleep });
    const logged = [...err.mock.calls, ...info.mock.calls].flat().join("\n");
    expect(logged).toMatch(/próba=1\/3 http=503 czas=\d+ms/);
    expect(logged).toMatch(/próba=2\/3 http=200 czas=\d+ms/);
    expect(logged).not.toContain("CV kandydata");
    expect(logged).not.toContain("Oferta pracy");
    expect(logged).not.toContain("tajny-klucz-testowy");
    delete process.env.GEMINI_API_KEY;
  });

  it("parseRetryAfter: sekundy, data HTTP, wartości niepoprawne", () => {
    const now = Date.parse("2026-12-14T12:00:00Z");
    expect(parseRetryAfter("3", now)).toBe(3_000);
    expect(parseRetryAfter("Mon, 14 Dec 2026 12:00:10 GMT", now)).toBe(10_000);
    expect(parseRetryAfter(null, now)).toBeNull();
    expect(parseRetryAfter("bzdura", now)).toBeNull();
  });
});
