import { describe, expect, it } from "vitest";
import { AppError } from "@/lib/errors";
import { normalizeExtractedText, parseCvFile } from "@/server/services/file-parser";
import { buildDocx, buildPdf } from "./helpers";

const CV_LINES = ["Jan Kowalski - Java Developer", "Doswiadczenie: 5 lat w Spring Boot", "Umiejetnosci: Java, SQL, Docker"];

function file(name: string, type: string, bytes: Uint8Array) {
  return { name, type, size: bytes.length, bytes };
}

async function expectCode(p: Promise<unknown>, code: string) {
  const err = await p.catch((e: unknown) => e);
  expect(err).toBeInstanceOf(AppError);
  expect((err as AppError).code).toBe(code);
}

describe("parseCvFile — PDF", () => {
  it("wyodrębnia tekst z poprawnego PDF", async () => {
    const res = await parseCvFile(file("cv.pdf", "application/pdf", buildPdf(CV_LINES)));
    expect(res.kind).toBe("pdf");
    expect(res.pages).toBe(1);
    expect(res.text).toContain("Jan Kowalski");
    expect(res.text).toContain("Spring Boot");
  });

  it("odrzuca plik .pdf bez sygnatury PDF", async () => {
    await expectCode(parseCvFile(file("cv.pdf", "application/pdf", new TextEncoder().encode("to nie jest pdf"))), "FILE_CORRUPTED");
  });

  it("odrzuca uszkodzony PDF", async () => {
    const bytes = new TextEncoder().encode("%PDF-1.4\n" + "x".repeat(200));
    const err = await parseCvFile(file("cv.pdf", "application/pdf", bytes)).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(AppError);
    expect(["FILE_CORRUPTED", "EXTRACTION_FAILED", "FILE_EMPTY"]).toContain((err as AppError).code);
  });

  it("odrzuca PDF bez tekstu (np. skan)", async () => {
    await expectCode(parseCvFile(file("skan.pdf", "application/pdf", buildPdf([]))), "FILE_EMPTY");
  });
});

describe("parseCvFile — DOCX", () => {
  it("wyodrębnia tekst z DOCX z polskimi znakami", async () => {
    const bytes = await buildDocx(["Anna Nowicka", "Doświadczenie: React, TypeScript, Next.js", "Język angielski — B2"]);
    const res = await parseCvFile(
      file("cv.docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", bytes),
    );
    expect(res.kind).toBe("docx");
    expect(res.text).toContain("Doświadczenie: React, TypeScript, Next.js");
    expect(res.text).toContain("Język angielski");
  });

  it("odrzuca uszkodzony DOCX", async () => {
    const bytes = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 1, 2, 3, 4, 5, 6, 7, 8]);
    await expectCode(parseCvFile(file("cv.docx", "", bytes)), "FILE_CORRUPTED");
  });
});

describe("parseCvFile — TXT i walidacja", () => {
  it("czyta UTF-8", async () => {
    const res = await parseCvFile(file("cv.txt", "text/plain", new TextEncoder().encode("Zażółć gęślą jaźń — programista Python, 3 lata")));
    expect(res.text).toBe("Zażółć gęślą jaźń — programista Python, 3 lata");
  });

  it("czyta Windows-1250", async () => {
    // "Łódź, doświadczenie: 4 lata w Javie" w kodowaniu CP1250
    const cp1250 = new Uint8Array([
      0xa3, 0xf3, 0x64, 0x9f, 0x2c, 0x20, 0x64, 0x6f, 0x9c, 0x77, 0x69, 0x61, 0x64, 0x63, 0x7a, 0x65, 0x6e, 0x69, 0x65, 0x3a, 0x20,
      0x34, 0x20, 0x6c, 0x61, 0x74, 0x61, 0x20, 0x77, 0x20, 0x4a, 0x61, 0x76, 0x69, 0x65,
    ]);
    const res = await parseCvFile(file("cv.txt", "text/plain", cp1250));
    expect(res.text).toBe("Łódź, doświadczenie: 4 lata w Javie");
  });

  it("odrzuca pusty plik", async () => {
    await expectCode(parseCvFile(file("cv.txt", "text/plain", new Uint8Array())), "FILE_EMPTY");
  });

  it("odrzuca plik zawierający same białe znaki", async () => {
    await expectCode(parseCvFile(file("cv.txt", "text/plain", new TextEncoder().encode("   \n\n  "))), "FILE_EMPTY");
  });

  it("odrzuca zbyt duży plik", async () => {
    const big = new Uint8Array(5 * 1024 * 1024 + 1).fill(0x61);
    await expectCode(parseCvFile(file("cv.txt", "text/plain", big)), "FILE_TOO_LARGE");
  });

  it("odrzuca nieobsługiwany format", async () => {
    await expectCode(parseCvFile(file("cv.png", "image/png", new Uint8Array([1, 2, 3]))), "FILE_UNSUPPORTED");
  });

  it("odrzuca binarny plik udający TXT", async () => {
    await expectCode(parseCvFile(file("cv.txt", "text/plain", new Uint8Array([0x41, 0, 0x42, 0, 0x43]))), "FILE_CORRUPTED");
  });
});

describe("normalizeExtractedText", () => {
  it("usuwa nadmiarowe spacje, znaki sterujące i puste linie", () => {
    expect(normalizeExtractedText("  A\u0007  B \r\n\r\n\r\n\r\n C\t\tD  ")).toBe("A B\n\nC D");
  });
});
