export type ScoreTone = "high" | "medium" | "low";

export function scoreTone(score: number): ScoreTone {
  if (score >= 75) return "high";
  if (score >= 50) return "medium";
  return "low";
}

export function scoreLabel(score: number): string {
  const tone = scoreTone(score);
  if (tone === "high") return "Wysokie dopasowanie";
  if (tone === "medium") return "Częściowe dopasowanie";
  return "Niskie dopasowanie";
}

const dateFormatter = new Intl.DateTimeFormat("pl-PL", {
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Warsaw",
});

export function formatDate(date: Date | string): string {
  return dateFormatter.format(new Date(date));
}

/** Polska odmiana rzeczownika: 1 analiza, 2 analizy, 5 analiz. */
export function pluralPl(n: number, one: string, few: string, many: string): string {
  if (n === 1) return one;
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
}
