import { describe, expect, it } from "vitest";
import { pluralPl, scoreLabel, scoreTone } from "@/lib/format";

describe("format", () => {
  it.each([
    [1, "analiza"],
    [2, "analizy"],
    [4, "analizy"],
    [5, "analiz"],
    [12, "analiz"],
    [22, "analizy"],
    [0, "analiz"],
  ])("pluralPl(%i) → %s", (n, word) => {
    expect(pluralPl(n, "analiza", "analizy", "analiz")).toBe(word);
  });

  it("klasyfikuje ocenę", () => {
    expect(scoreTone(80)).toBe("high");
    expect(scoreTone(60)).toBe("medium");
    expect(scoreTone(20)).toBe("low");
    expect(scoreLabel(75)).toBe("Wysokie dopasowanie");
  });
});
