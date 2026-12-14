import { AppError } from "@/lib/errors";
import { MAX_FILE_SIZE, detectFileKind, type CvFileKind } from "@/lib/validation";

export type ParsedCv = { text: string; kind: CvFileKind; pages?: number };

/** Ujednolica białe znaki: usuwa znaki sterujące, nadmiarowe spacje i puste linie. */
export function normalizeExtractedText(text: string): string {
  return text
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/[ \t\u00A0]+/g, " ")
    .split("\n")
    .map((l) => l.trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

const startsWith = (buf: Uint8Array, sig: number[]) => sig.every((b, i) => buf[i] === b);
const PDF_SIG = [0x25, 0x50, 0x44, 0x46]; // %PDF
const ZIP_SIG = [0x50, 0x4b, 0x03, 0x04]; // PK..

function decodeText(buf: Uint8Array): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(buf);
  } catch {
    // Pliki zapisane w starszym kodowaniu polskiego Windowsa.
    return new TextDecoder("windows-1250").decode(buf);
  }
}

async function extractPdf(buf: Uint8Array): Promise<{ text: string; pages: number }> {
  const { extractText, getDocumentProxy } = await import("unpdf");
  let pdf;
  try {
    pdf = await getDocumentProxy(buf);
  } catch {
    throw new AppError("FILE_CORRUPTED");
  }
  try {
    const { text, totalPages } = await extractText(pdf, { mergePages: true });
    return { text, pages: totalPages };
  } catch {
    throw new AppError("EXTRACTION_FAILED");
  }
}

async function extractDocx(buf: Uint8Array): Promise<string> {
  const mammoth = await import("mammoth");
  try {
    const { value } = await mammoth.extractRawText({ buffer: Buffer.from(buf) });
    return value;
  } catch {
    throw new AppError("FILE_CORRUPTED");
  }
}

/**
 * Wyodrębnia tekst z pliku CV. Plik przetwarzany jest wyłącznie w pamięci i nie jest zapisywany na dysku.
 */
export async function parseCvFile(input: {
  name: string;
  type: string;
  size: number;
  bytes: Uint8Array;
}): Promise<ParsedCv> {
  if (input.size === 0 || input.bytes.length === 0) throw new AppError("FILE_EMPTY", "Wybrany plik jest pusty.");
  if (input.size > MAX_FILE_SIZE || input.bytes.length > MAX_FILE_SIZE) throw new AppError("FILE_TOO_LARGE");

  const kind = detectFileKind(input.name, input.type);
  if (!kind) throw new AppError("FILE_UNSUPPORTED");

  let raw: string;
  let pages: number | undefined;
  if (kind === "pdf") {
    if (!startsWith(input.bytes, PDF_SIG)) throw new AppError("FILE_CORRUPTED", "Plik nie jest poprawnym dokumentem PDF.");
    ({ text: raw, pages } = await extractPdf(input.bytes));
  } else if (kind === "docx") {
    if (!startsWith(input.bytes, ZIP_SIG)) throw new AppError("FILE_CORRUPTED", "Plik nie jest poprawnym dokumentem DOCX.");
    raw = await extractDocx(input.bytes);
  } else {
    if (input.bytes.includes(0)) throw new AppError("FILE_CORRUPTED", "Plik TXT zawiera dane binarne.");
    raw = decodeText(input.bytes);
  }

  const text = normalizeExtractedText(raw);
  if (text.replace(/\s/g, "").length < 20) {
    throw new AppError(
      "FILE_EMPTY",
      kind === "pdf"
        ? "Nie znaleziono tekstu w pliku PDF. Jeśli to skan lub zdjęcie, wklej treść CV ręcznie."
        : "Plik nie zawiera tekstu, który można odczytać.",
    );
  }
  return { text, kind, pages };
}
