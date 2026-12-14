import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

// Gemini zastępujemy atrapą klienta — reszta serwisu AI (schemat, walidacja Zod, mapowanie błędów) działa naprawdę.
const generateContent = vi.fn();
vi.mock("@google/genai", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@google/genai")>();
  return {
    ...actual,
    GoogleGenAI: class {
      models = { generateContent };
    },
  };
});

import * as analysesRoute from "@/app/api/analyses/route";
import * as analysisRoute from "@/app/api/analyses/[id]/route";
import * as parseRoute from "@/app/api/cv/parse/route";
import { DEMO_OFFERS } from "@/lib/demo-data";
import { auth } from "@/server/auth";
import { prisma } from "@/server/db";
import { assignLegacyRecords } from "@/server/legacy";

const BASE = "http://localhost:3000";
const PASSWORD = "Bardzo-Tajne-Haslo-123";
let ipSeq = 0;
const nextIp = () => `10.0.${Math.floor(++ipSeq / 250)}.${ipSeq % 250}`;

function authRequest(path: string, body: unknown, opts: { cookie?: string; ip?: string; origin?: string } = {}) {
  return auth.handler(
    new Request(`${BASE}/api/auth${path}`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: opts.origin ?? BASE,
        "x-forwarded-for": opts.ip ?? nextIp(),
        ...(opts.cookie ? { cookie: opts.cookie } : {}),
      },
      body: JSON.stringify(body),
    }),
  );
}

const cookieOf = (res: Response) =>
  res.headers
    .getSetCookie()
    .map((c) => c.split(";")[0])
    .join("; ");

async function register(label: string) {
  const email = `${label}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}@example.com`;
  const res = await authRequest("/sign-up/email", { name: label, email, password: PASSWORD });
  expect(res.status).toBe(200);
  const cookie = cookieOf(res);
  expect(cookie).toMatch(/session_token=/);
  const user = await prisma.user.findUniqueOrThrow({ where: { email } });
  return { email, cookie, id: user.id };
}

function appRequest(path: string, init: { method?: string; cookie?: string; body?: unknown; origin?: string | null } = {}) {
  const headers: Record<string, string> = {};
  if (init.cookie) headers.cookie = init.cookie;
  if (init.origin !== null) headers.origin = init.origin ?? BASE;
  if (init.body !== undefined) headers["content-type"] = "application/json";
  return new Request(`${BASE}${path}`, {
    method: init.method ?? "GET",
    headers,
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
}

const params = (id: string) => ({ params: Promise.resolve({ id }) }) as RouteContext<"/api/analyses/[id]">;

async function createDemo(cookie: string, offerId = DEMO_OFFERS[0].id) {
  const res = await analysesRoute.POST(appRequest("/api/analyses", { method: "POST", cookie, body: { mode: "demo", demoOfferId: offerId } }));
  expect(res.status).toBe(201);
  return ((await res.json()) as { id: string }).id;
}

async function listIds(cookie: string) {
  const res = await analysesRoute.GET(appRequest("/api/analyses", { cookie }));
  expect(res.status).toBe(200);
  return ((await res.json()) as { analyses: { id: string }[] }).analyses.map((a) => a.id);
}

const aiPayload = {
  matchScore: 77,
  scoreExplanation: "Wyjaśnienie.",
  summary: "Podsumowanie z Gemini.",
  strengths: ["Java"],
  missingSkills: ["Kubernetes"],
  matchedSkills: ["Spring Boot"],
  experienceAnalysis: "Doświadczenie.",
  educationAnalysis: "Wykształcenie.",
  improvements: [{ section: "Doświadczenie", problem: "Brak liczb", suggestion: "Dodaj liczby", priority: "high" }],
  recommendedKeywords: ["mikroserwisy"],
  interviewQuestions: ["Jak projektujesz API?"],
  applicationMessage: "Dzień dobry",
};

const aiInput = {
  cvText: "Jan Kowalski — programista Java, 5 lat doświadczenia w Spring Boot, SQL i mikroserwisach.",
  jobTitle: "Java Developer",
  jobDescription: "Szukamy programisty Java z doświadczeniem w Spring Boot, mikroserwisach i relacyjnych bazach danych.",
};

let alice: Awaited<ReturnType<typeof register>>;
let bob: Awaited<ReturnType<typeof register>>;
let aliceAnalysisId: string;

beforeAll(async () => {
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  alice = await register("alicja");
  bob = await register("bartek");
  aliceAnalysisId = await createDemo(alice.cookie);
});

afterAll(async () => {
  vi.restoreAllMocks();
  await prisma.$disconnect();
});

describe("1–4. Rejestracja, logowanie, wylogowanie", () => {
  it("1. rejestruje użytkownika i przechowuje wyłącznie hash Argon2id", async () => {
    const account = await prisma.account.findFirstOrThrow({ where: { userId: alice.id, providerId: "credential" } });
    expect(account.password).toMatch(/^\$argon2id\$/);
    expect(account.password).not.toContain(PASSWORD);
    const session = await auth.api.getSession({ headers: new Headers({ cookie: alice.cookie }) });
    expect(session?.user.id).toBe(alice.id);
  });

  it("ustawia ciasteczko sesji HttpOnly i SameSite=Lax", async () => {
    const res = await authRequest("/sign-in/email", { email: alice.email, password: PASSWORD });
    const setCookie = res.headers.getSetCookie().find((c) => c.includes("session_token"))!;
    expect(setCookie).toMatch(/HttpOnly/i);
    expect(setCookie).toMatch(/SameSite=Lax/i);
  });

  it("odrzuca rejestrację z niepoprawną nazwą lub zbyt krótkim hasłem (walidacja serwerowa)", async () => {
    const shortPwd = await authRequest("/sign-up/email", { name: "X", email: `x-${Date.now()}@example.com`, password: "123" });
    expect(shortPwd.status).toBe(400);
    const badName = await authRequest("/sign-up/email", { name: "<script>", email: `y-${Date.now()}@example.com`, password: PASSWORD });
    expect(badName.status).toBe(400);
  });

  it("2. loguje poprawnymi danymi", async () => {
    const res = await authRequest("/sign-in/email", { email: alice.email, password: PASSWORD });
    expect(res.status).toBe(200);
    const session = await auth.api.getSession({ headers: new Headers({ cookie: cookieOf(res) }) });
    expect(session?.user.email).toBe(alice.email);
  });

  it("3. odrzuca nieprawidłowe hasło tym samym błędem co nieistniejący e-mail", async () => {
    const wrong = await authRequest("/sign-in/email", { email: alice.email, password: "zle-haslo-123" });
    const unknown = await authRequest("/sign-in/email", { email: "nie-istnieje@example.com", password: "zle-haslo-123" });
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(wrong.status);
    const [a, b] = [(await wrong.json()) as { code: string }, (await unknown.json()) as { code: string }];
    expect(a.code).toBe("INVALID_EMAIL_OR_PASSWORD");
    expect(b.code).toBe(a.code);
    expect(wrong.headers.getSetCookie().some((c) => c.includes("session_token=") && !c.includes("Max-Age=0"))).toBe(false);
  });

  it("4. wylogowanie unieważnia sesję po stronie serwera", async () => {
    const login = await authRequest("/sign-in/email", { email: bob.email, password: PASSWORD });
    const cookie = cookieOf(login);
    expect((await analysesRoute.GET(appRequest("/api/analyses", { cookie }))).status).toBe(200);
    const out = await authRequest("/sign-out", {}, { cookie });
    expect(out.status).toBe(200);
    expect(await auth.api.getSession({ headers: new Headers({ cookie }) })).toBeNull();
    expect((await analysesRoute.GET(appRequest("/api/analyses", { cookie }))).status).toBe(401);
  });
});

describe("5–8. Izolacja danych między kontami", () => {
  it("5. użytkownik widzi swoją historię", async () => {
    const res = await analysisRoute.GET(appRequest(`/api/analyses/${aliceAnalysisId}`, { cookie: alice.cookie }), params(aliceAnalysisId));
    expect(res.status).toBe(200);
    expect(await listIds(alice.cookie)).toContain(aliceAnalysisId);
  });

  it("6. drugi użytkownik nie widzi cudzej historii", async () => {
    const bobOwn = await createDemo(bob.cookie, DEMO_OFFERS[1].id);
    const bobIds = await listIds(bob.cookie);
    expect(bobIds).toContain(bobOwn);
    expect(bobIds).not.toContain(aliceAnalysisId);
    expect(await listIds(alice.cookie)).not.toContain(bobOwn);
  });

  it("7. zmiana ID nie daje dostępu do cudzego raportu (odczyt i edycja → 404)", async () => {
    const read = await analysisRoute.GET(appRequest(`/api/analyses/${aliceAnalysisId}`, { cookie: bob.cookie }), params(aliceAnalysisId));
    expect(read.status).toBe(404);
    const body = JSON.stringify(await read.json());
    expect(body).not.toContain("Nordlight");

    const patch = await analysisRoute.PATCH(
      appRequest(`/api/analyses/${aliceAnalysisId}`, { method: "PATCH", cookie: bob.cookie, body: { applicationMessage: "Przejęte!" } }),
      params(aliceAnalysisId),
    );
    expect(patch.status).toBe(404);
    const stored = await prisma.analysis.findUniqueOrThrow({ where: { id: aliceAnalysisId } });
    expect(stored.result).not.toContain("Przejęte!");
  });

  it("8. nie można usunąć cudzej analizy ani wyczyścić cudzej historii", async () => {
    const del = await analysisRoute.DELETE(appRequest(`/api/analyses/${aliceAnalysisId}`, { method: "DELETE", cookie: bob.cookie }), params(aliceAnalysisId));
    expect(del.status).toBe(404);
    const clear = await analysesRoute.DELETE(appRequest("/api/analyses", { method: "DELETE", cookie: bob.cookie }));
    expect(clear.status).toBe(200);
    expect(await prisma.analysis.findUnique({ where: { id: aliceAnalysisId } })).not.toBeNull();
    expect(await listIds(alice.cookie)).toContain(aliceAnalysisId);
  });

  it("ignoruje userId podany przez klienta", async () => {
    const res = await analysesRoute.POST(
      appRequest("/api/analyses", { method: "POST", cookie: bob.cookie, body: { mode: "demo", demoOfferId: DEMO_OFFERS[2].id, userId: alice.id } }),
    );
    const { id } = (await res.json()) as { id: string };
    expect((await prisma.analysis.findUniqueOrThrow({ where: { id } })).userId).toBe(bob.id);
  });

  it("właściciel może edytować i usunąć własną analizę", async () => {
    const id = await createDemo(alice.cookie);
    const patch = await analysisRoute.PATCH(
      appRequest(`/api/analyses/${id}`, { method: "PATCH", cookie: alice.cookie, body: { applicationMessage: "Nowa treść" } }),
      params(id),
    );
    expect(patch.status).toBe(200);
    const del = await analysisRoute.DELETE(appRequest(`/api/analyses/${id}`, { method: "DELETE", cookie: alice.cookie }), params(id));
    expect(del.status).toBe(200);
    expect(await prisma.analysis.findUnique({ where: { id } })).toBeNull();
  });
});

describe("9. Endpointy prywatne bez logowania", () => {
  it("zwracają 401 dla każdej operacji", async () => {
    const id = aliceAnalysisId;
    const form = new FormData();
    form.append("file", new File(["Treść CV ".repeat(10)], "cv.txt", { type: "text/plain" }));
    const responses = await Promise.all([
      analysesRoute.GET(appRequest("/api/analyses")),
      analysesRoute.POST(appRequest("/api/analyses", { method: "POST", body: { mode: "demo", demoOfferId: DEMO_OFFERS[0].id } })),
      analysesRoute.DELETE(appRequest("/api/analyses", { method: "DELETE" })),
      analysisRoute.GET(appRequest(`/api/analyses/${id}`), params(id)),
      analysisRoute.PATCH(appRequest(`/api/analyses/${id}`, { method: "PATCH", body: { applicationMessage: "x" } }), params(id)),
      analysisRoute.DELETE(appRequest(`/api/analyses/${id}`, { method: "DELETE" }), params(id)),
      parseRoute.POST(new Request(`${BASE}/api/cv/parse`, { method: "POST", headers: { origin: BASE }, body: form })),
    ]);
    expect(responses.map((r) => r.status)).toEqual([401, 401, 401, 401, 401, 401, 401]);
    expect(await prisma.analysis.findUnique({ where: { id } })).not.toBeNull();
  });

  it("odrzuca sfałszowane ciasteczko sesji", async () => {
    const res = await analysesRoute.GET(appRequest("/api/analyses", { cookie: "better-auth.session_token=falszywy.token" }));
    expect(res.status).toBe(401);
  });
});

describe("Ochrona CSRF i brute force", () => {
  it("odrzuca zmiany z obcego originu lub bez nagłówka Origin (403)", async () => {
    const evil = await analysisRoute.DELETE(
      appRequest(`/api/analyses/${aliceAnalysisId}`, { method: "DELETE", cookie: alice.cookie, origin: "https://evil.example" }),
      params(aliceAnalysisId),
    );
    const missing = await analysesRoute.POST(
      appRequest("/api/analyses", { method: "POST", cookie: alice.cookie, origin: null, body: { mode: "demo", demoOfferId: DEMO_OFFERS[0].id } }),
    );
    expect([evil.status, missing.status]).toEqual([403, 403]);
    expect(await prisma.analysis.findUnique({ where: { id: aliceAnalysisId } })).not.toBeNull();
  });

  it("Better Auth odrzuca logowanie z obcego originu", async () => {
    const res = await authRequest("/sign-in/email", { email: alice.email, password: PASSWORD }, { origin: "https://evil.example" });
    expect(res.status).toBe(403);
  });

  it("blokuje kolejne próby logowania po przekroczeniu limitu (429)", async () => {
    const ip = "203.0.113.7";
    const statuses: number[] = [];
    for (let i = 0; i < 7; i++) {
      statuses.push((await authRequest("/sign-in/email", { email: alice.email, password: `zle-${i}-haslo` }, { ip })).status);
    }
    expect(statuses.slice(0, 5).every((s) => s === 401)).toBe(true);
    expect(statuses.at(-1)).toBe(429);
  });
});

describe("11–12. Analizy po dodaniu kont", () => {
  it("11. analiza Gemini działa i zapisuje wynik zalogowanemu użytkownikowi", async () => {
    vi.stubEnv("GEMINI_API_KEY", "klucz-testowy");
    generateContent.mockResolvedValueOnce({
      modelVersion: "gemini-test",
      candidates: [{ finishReason: "STOP" }],
      text: JSON.stringify(aiPayload),
    });
    const res = await analysesRoute.POST(appRequest("/api/analyses", { method: "POST", cookie: bob.cookie, body: aiInput }));
    vi.unstubAllEnvs();
    expect(res.status).toBe(201);
    const { id } = (await res.json()) as { id: string };
    const row = await prisma.analysis.findUniqueOrThrow({ where: { id }, include: { cv: true, jobOffer: true } });
    expect(row).toMatchObject({ userId: bob.id, mode: "ai", model: "gemini-test", matchScore: 77 });
    expect(row.cv.userId).toBe(bob.id);
    expect(row.jobOffer.userId).toBe(bob.id);
    expect(generateContent.mock.calls[0][0].config.responseMimeType).toBe("application/json");
    // Raport AI Bartka jest niedostępny dla Alicji.
    expect((await analysisRoute.GET(appRequest(`/api/analyses/${id}`, { cookie: alice.cookie }), params(id))).status).toBe(404);
  });

  it("11b. błąd Gemini nie zapisuje analizy", async () => {
    vi.stubEnv("GEMINI_API_KEY", "klucz-testowy");
    const before = await prisma.analysis.count({ where: { userId: bob.id } });
    generateContent.mockResolvedValueOnce({ candidates: [{ finishReason: "STOP" }], text: "{zepsuty json" });
    const res = await analysesRoute.POST(appRequest("/api/analyses", { method: "POST", cookie: bob.cookie, body: aiInput }));
    vi.unstubAllEnvs();
    expect(res.status).toBe(502);
    expect(await prisma.analysis.count({ where: { userId: bob.id } })).toBe(before);
  });

  it("11c. chwilowy błąd 503 jest ponawiany, a jedno kliknięcie tworzy dokładnie jeden zapis", async () => {
    vi.stubEnv("GEMINI_API_KEY", "klucz-testowy");
    vi.spyOn(console, "info").mockImplementation(() => undefined);
    const before = await prisma.analysis.count({ where: { userId: bob.id } });
    const { ApiError } = await import("@google/genai");
    generateContent.mockClear();
    generateContent
      .mockRejectedValueOnce(new ApiError({ status: 503, message: "overloaded" }))
      .mockResolvedValueOnce({ modelVersion: "gemini-test", candidates: [{ finishReason: "STOP" }], text: JSON.stringify(aiPayload) });
    const res = await analysesRoute.POST(appRequest("/api/analyses", { method: "POST", cookie: bob.cookie, body: aiInput }));
    vi.unstubAllEnvs();
    expect(res.status).toBe(201);
    expect(generateContent).toHaveBeenCalledTimes(2);
    expect(await prisma.analysis.count({ where: { userId: bob.id } })).toBe(before + 1);
  });

  it("12. tryb DEMO działa dla zalogowanego użytkownika i zapisuje analizę jako jego", async () => {
    const id = await createDemo(bob.cookie, DEMO_OFFERS[2].id);
    const res = await analysisRoute.GET(appRequest(`/api/analyses/${id}`, { cookie: bob.cookie }), params(id));
    const { analysis } = (await res.json()) as { analysis: { mode: string; jobTitle: string } };
    expect(analysis).toMatchObject({ mode: "demo", jobTitle: DEMO_OFFERS[2].title });
  });
});

describe("Stare rekordy bez właściciela", () => {
  it("nie są widoczne dla nowych kont i trafiają do właściciela tylko po jawnym przypisaniu", async () => {
    const legacy = await prisma.analysis.create({
      data: {
        mode: "demo",
        matchScore: 50,
        summary: "stara",
        result: JSON.stringify(DEMO_OFFERS[0].result),
        cv: { create: { text: "Stare CV" } },
        jobOffer: { create: { title: "Stara oferta", description: "opis" } },
      },
    });
    const carol = await register("celina");
    expect(await listIds(carol.cookie)).not.toContain(legacy.id);
    expect((await analysisRoute.GET(appRequest(`/api/analyses/${legacy.id}`, { cookie: carol.cookie }), params(legacy.id))).status).toBe(404);

    const result = await assignLegacyRecords(prisma, carol.email);
    expect(result.analyses).toBeGreaterThanOrEqual(1);
    expect(await listIds(carol.cookie)).toContain(legacy.id);
    expect(await listIds(alice.cookie)).not.toContain(legacy.id);
    await expect(assignLegacyRecords(prisma, "brak@example.com")).rejects.toThrow(/Nie znaleziono konta/);
  });
});

describe("10. Usunięcie konta", () => {
  it("wymaga poprawnego hasła", async () => {
    const noPwd = await authRequest("/delete-user", {}, { cookie: alice.cookie });
    const wrongPwd = await authRequest("/delete-user", { password: "zle-haslo-123" }, { cookie: alice.cookie });
    expect(noPwd.status).toBe(400);
    expect(wrongPwd.status).toBe(400);
    expect(await prisma.user.findUnique({ where: { id: alice.id } })).not.toBeNull();
  });

  it("usuwa konto, sesje i wszystkie analizy, CV oraz oferty — bez naruszania danych innych kont", async () => {
    await createDemo(alice.cookie, DEMO_OFFERS[1].id);
    const bobBefore = await prisma.analysis.count({ where: { userId: bob.id } });
    expect(await prisma.analysis.count({ where: { userId: alice.id } })).toBeGreaterThan(0);

    const res = await authRequest("/delete-user", { password: PASSWORD }, { cookie: alice.cookie });
    expect(res.status).toBe(200);

    const where = { userId: alice.id };
    expect(await prisma.user.findUnique({ where: { id: alice.id } })).toBeNull();
    expect(
      await Promise.all([
        prisma.session.count({ where }),
        prisma.account.count({ where }),
        prisma.analysis.count({ where }),
        prisma.cvDocument.count({ where }),
        prisma.jobOffer.count({ where }),
      ]),
    ).toEqual([0, 0, 0, 0, 0]);
    expect(await prisma.analysis.findUnique({ where: { id: aliceAnalysisId } })).toBeNull();
    expect(await prisma.analysis.count({ where: { userId: bob.id } })).toBe(bobBefore);
    expect((await analysesRoute.GET(appRequest("/api/analyses", { cookie: alice.cookie }))).status).toBe(401);
  });
});
