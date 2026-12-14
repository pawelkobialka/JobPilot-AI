import { z } from "zod";

export const PRIORITIES = ["high", "medium", "low"] as const;
export type Priority = (typeof PRIORITIES)[number];

export const improvementSchema = z.object({
  section: z.string(),
  problem: z.string(),
  suggestion: z.string(),
  priority: z.enum(PRIORITIES),
});

/**
 * Struktura wyniku analizy zwracana przez model (Structured Outputs).
 * Z tego schematu generowany jest też schemat JSON odpowiedzi Gemini (responseJsonSchema): wszystkie pola wymagane, bez wartości domyślnych.
 */
export const aiAnalysisSchema = z.object({
  matchScore: z.number(),
  scoreExplanation: z.string(),
  summary: z.string(),
  strengths: z.array(z.string()),
  missingSkills: z.array(z.string()),
  matchedSkills: z.array(z.string()),
  experienceAnalysis: z.string(),
  educationAnalysis: z.string(),
  improvements: z.array(improvementSchema),
  recommendedKeywords: z.array(z.string()),
  interviewQuestions: z.array(z.string()),
  applicationMessage: z.string(),
});

/** Wynik zapisywany w bazie — po normalizacji (ocena całkowita 0–100, bez pustych pozycji). */
export const analysisResultSchema = aiAnalysisSchema.extend({
  matchScore: z.number().int().min(0).max(100),
  summary: z.string().min(1),
});

export type AnalysisResult = z.infer<typeof analysisResultSchema>;

const cleanList = (items: string[]) =>
  Array.from(new Set(items.map((s) => s.trim()).filter(Boolean)));

/**
 * Normalizuje surową odpowiedź modelu i weryfikuje ją schematem.
 * Rzuca ZodError, jeśli odpowiedź jest niekompletna — nigdy nie „dopisuje” brakujących wyników.
 */
export function normalizeAnalysis(raw: unknown): AnalysisResult {
  const parsed = aiAnalysisSchema.parse(raw);
  const score = Number.isFinite(parsed.matchScore) ? parsed.matchScore : NaN;
  return analysisResultSchema.parse({
    ...parsed,
    matchScore: Math.round(Math.min(100, Math.max(0, score))),
    summary: parsed.summary.trim(),
    scoreExplanation: parsed.scoreExplanation.trim(),
    strengths: cleanList(parsed.strengths),
    missingSkills: cleanList(parsed.missingSkills),
    matchedSkills: cleanList(parsed.matchedSkills),
    recommendedKeywords: cleanList(parsed.recommendedKeywords),
    interviewQuestions: cleanList(parsed.interviewQuestions),
    improvements: parsed.improvements.filter((i) => i.suggestion.trim()),
    applicationMessage: parsed.applicationMessage.trim(),
  });
}
