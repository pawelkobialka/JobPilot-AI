import { describe, expect, it } from "vitest";
import {
  buildSystemPrompt,
  buildUserPrompt,
  currentYearMonth,
  findFutureDates,
  isFutureYearMonth,
} from "@/server/services/prompt";

// Grudzień 2026 (czas polski).
const NOW = new Date("2026-12-14T12:00:00Z");
const DEC_2026 = { year: 2026, month: 12 };

describe("kontekst daty w analizie", () => {
  it("bieżący miesiąc liczony dynamicznie w strefie Europe/Warsaw", () => {
    expect(currentYearMonth(NOW)).toEqual(DEC_2026);
    // 31.12 23:30 UTC to już 1 stycznia w Polsce.
    expect(currentYearMonth(new Date("2026-12-31T23:30:00Z"))).toEqual({ year: 2027, month: 1 });
  });

  it.each([
    ["08.2026", { year: 2026, month: 8 }, false],
    ["10.2026", { year: 2026, month: 10 }, false],
    ["12.2026 (bieżący miesiąc)", { year: 2026, month: 12 }, false],
    ["01.2027", { year: 2027, month: 1 }, true],
  ])("%s względem 12.2026 → przyszła: %s", (_label, date, future) => {
    expect(isFutureYearMonth(date, DEC_2026)).toBe(future);
  });

  it("w CV wykrywa tylko rzeczywiście przyszłe daty zatrudnienia", () => {
    const cv = "Frontend Developer, 08.2026 – 10.2026\nStaż 03/2025 – 07/2026\nLead Developer, od 01.2027\nProjekt 2027-03";
    expect(findFutureDates(cv, DEC_2026)).toEqual(["01.2027", "03.2027"]);
    expect(findFutureDates("Developer 08.2026 – 10.2026, obecnie", DEC_2026)).toEqual([]);
  });

  it("instrukcja systemowa zawiera aktualną datę i zasadę porównywania dat", () => {
    const prompt = buildSystemPrompt(NOW);
    expect(prompt).toContain("Dzisiejsza data to 14.12.2026");
    expect(prompt).toContain("bieżący miesiąc: 12.2026");
    expect(prompt).toMatch(/Nie uznawaj daty za przyszłą, jeśli jest wcześniejsza lub równa bieżącemu miesiącowi 12\.2026/);
    expect(prompt).toMatch(/Nie zgłaszaj problemu tylko dlatego, że data zatrudnienia zawiera rok 2026/);
    // Data nie jest wpisana na stałe — inna chwila daje inną datę.
    expect(buildSystemPrompt(new Date("2027-03-05T10:00:00Z"))).toContain("Dzisiejsza data to 05.03.2027");
  });

  it("wiadomość użytkownika zawiera wyliczoną przez serwer listę przyszłych dat", () => {
    const base = { jobTitle: "Dev", jobDescription: "Opis oferty" };
    expect(buildUserPrompt({ ...base, cvText: "Praca 08.2026 – 10.2026" }, NOW)).toContain(
      "Daty w CV późniejsze niż bieżący miesiąc (wyliczone przez serwer): brak.",
    );
    expect(buildUserPrompt({ ...base, cvText: "Praca od 01.2027" }, NOW)).toContain(
      "Daty w CV późniejsze niż bieżący miesiąc (wyliczone przez serwer): 01.2027.",
    );
  });
});
