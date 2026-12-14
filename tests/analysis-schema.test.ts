import { describe, expect, it } from "vitest";
import { analysisResultSchema, normalizeAnalysis } from "@/lib/analysis-schema";
import { DEMO_OFFERS } from "@/lib/demo-data";

const base = {
  matchScore: 72.6,
  scoreExplanation: " Dobre dopasowanie. ",
  summary: " Podsumowanie. ",
  strengths: ["React", " React ", ""],
  missingSkills: ["Docker"],
  matchedSkills: ["TypeScript"],
  experienceAnalysis: "Doświadczenie.",
  educationAnalysis: "Wykształcenie.",
  improvements: [
    { section: "Doświadczenie", problem: "Brak liczb", suggestion: "Dodaj liczby", priority: "high" },
    { section: "Inne", problem: "x", suggestion: "  ", priority: "low" },
  ],
  recommendedKeywords: ["CI/CD"],
  interviewQuestions: ["Pytanie?"],
  applicationMessage: " Dzień dobry ",
};

describe("normalizeAnalysis", () => {
  it("zaokrągla ocenę, przycina tekst, usuwa duplikaty i puste pozycje", () => {
    const r = normalizeAnalysis(base);
    expect(r.matchScore).toBe(73);
    expect(r.summary).toBe("Podsumowanie.");
    expect(r.strengths).toEqual(["React"]);
    expect(r.improvements).toHaveLength(1);
    expect(r.applicationMessage).toBe("Dzień dobry");
  });

  it("ogranicza ocenę do zakresu 0–100", () => {
    expect(normalizeAnalysis({ ...base, matchScore: 140 }).matchScore).toBe(100);
    expect(normalizeAnalysis({ ...base, matchScore: -5 }).matchScore).toBe(0);
  });

  it("odrzuca niekompletną odpowiedź zamiast ją uzupełniać", () => {
    const incomplete: Partial<typeof base> = { ...base };
    delete incomplete.summary;
    expect(() => normalizeAnalysis(incomplete)).toThrow();
    expect(() => normalizeAnalysis({ ...base, summary: "   " })).toThrow();
    expect(() => normalizeAnalysis({ ...base, matchScore: Number.NaN })).toThrow();
  });

  it("odrzuca nieznany priorytet", () => {
    expect(() =>
      normalizeAnalysis({ ...base, improvements: [{ section: "a", problem: "b", suggestion: "c", priority: "urgent" }] }),
    ).toThrow();
  });
});

describe("dane trybu demo", () => {
  it.each(DEMO_OFFERS.map((o) => [o.id, o]))("%s ma poprawny wynik", (_id, offer) => {
    expect(analysisResultSchema.safeParse(offer.result).success).toBe(true);
  });
});
