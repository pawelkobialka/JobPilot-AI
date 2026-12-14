import { z } from "zod";

export const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
export const CV_MIN_CHARS = 50;
export const CV_MAX_CHARS = 30_000;
export const JOB_MIN_CHARS = 50;
export const JOB_MAX_CHARS = 20_000;

export const ALLOWED_FILES = {
  pdf: ["application/pdf"],
  docx: ["application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
  txt: ["text/plain"],
} as const;

export type CvFileKind = keyof typeof ALLOWED_FILES;

/** Przeglądarki czasem nie podają typu MIME — wtedy decydują sygnatura i rozszerzenie. */
const GENERIC_MIME = ["", "application/octet-stream"];

export function detectFileKind(fileName: string, mimeType: string): CvFileKind | null {
  const ext = fileName.toLowerCase().split(".").pop() ?? "";
  if (!(ext in ALLOWED_FILES)) return null;
  const kind = ext as CvFileKind;
  const mime = mimeType.toLowerCase().split(";")[0].trim();
  const allowed: readonly string[] = ALLOWED_FILES[kind];
  if (allowed.includes(mime) || GENERIC_MIME.includes(mime)) return kind;
  return null;
}

const nonBlank = (min: number, max: number, tooShort: string, tooLong: string) =>
  z
    .string()
    .transform((s) => s.replace(/\u0000/g, "").trim())
    .refine((s) => s.replace(/\s/g, "").length >= min, tooShort)
    .refine((s) => s.length <= max, tooLong);

export const analysisInputSchema = z.object({
  cvText: nonBlank(
    CV_MIN_CHARS,
    CV_MAX_CHARS,
    `Treść CV jest pusta lub zbyt krótka (minimum ${CV_MIN_CHARS} znaków).`,
    `Treść CV jest zbyt długa (maksymalnie ${CV_MAX_CHARS.toLocaleString("pl-PL")} znaków).`,
  ),
  cvFileName: z.string().trim().max(255).optional().nullable(),
  jobTitle: z
    .string()
    .trim()
    .min(2, "Podaj nazwę stanowiska (minimum 2 znaki).")
    .max(150, "Nazwa stanowiska jest zbyt długa (maksymalnie 150 znaków)."),
  companyName: z
    .string()
    .trim()
    .max(150, "Nazwa firmy jest zbyt długa (maksymalnie 150 znaków).")
    .optional()
    .transform((v) => (v ? v : undefined)),
  jobDescription: nonBlank(
    JOB_MIN_CHARS,
    JOB_MAX_CHARS,
    `Treść ogłoszenia jest pusta lub zbyt krótka (minimum ${JOB_MIN_CHARS} znaków).`,
    `Treść ogłoszenia jest zbyt długa (maksymalnie ${JOB_MAX_CHARS.toLocaleString("pl-PL")} znaków).`,
  ),
  mode: z.enum(["ai", "demo"]).default("ai"),
  demoOfferId: z.string().optional(),
});

export type AnalysisInput = z.input<typeof analysisInputSchema>;

export const updateMessageSchema = z.object({
  applicationMessage: z
    .string()
    .trim()
    .min(1, "Wiadomość nie może być pusta.")
    .max(5000, "Wiadomość jest zbyt długa (maksymalnie 5000 znaków)."),
});
