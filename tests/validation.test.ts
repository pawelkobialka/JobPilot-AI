import { describe, expect, it } from "vitest";
import { analysisInputSchema, detectFileKind, updateMessageSchema } from "@/lib/validation";

const valid = {
  cvText: "Jan Kowalski. Doświadczenie: 5 lat jako programista Java w banku, Spring Boot, SQL, Docker.",
  jobTitle: "Java Developer",
  companyName: "",
  jobDescription: "Szukamy programisty Java z doświadczeniem w Spring Boot, mikroserwisach i bazach danych SQL.",
};

describe("analysisInputSchema", () => {
  it("akceptuje poprawne dane i zamienia pustą firmę na undefined", () => {
    const out = analysisInputSchema.parse(valid);
    expect(out.companyName).toBeUndefined();
    expect(out.mode).toBe("ai");
  });

  it("odrzuca puste CV (same białe znaki)", () => {
    const r = analysisInputSchema.safeParse({ ...valid, cvText: "   \n\n   \t  " });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].path).toEqual(["cvText"]);
    expect(r.error?.issues[0].message).toMatch(/CV jest pusta/);
  });

  it("odrzuca puste ogłoszenie", () => {
    const r = analysisInputSchema.safeParse({ ...valid, jobDescription: "" });
    expect(r.success).toBe(false);
    expect(r.error?.issues.some((i) => i.path[0] === "jobDescription")).toBe(true);
  });

  it("odrzuca zbyt długie CV", () => {
    const r = analysisInputSchema.safeParse({ ...valid, cvText: "a".repeat(30_001) });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].message).toMatch(/zbyt długa/);
  });

  it("wymaga nazwy stanowiska", () => {
    const r = analysisInputSchema.safeParse({ ...valid, jobTitle: " " });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].path).toEqual(["jobTitle"]);
  });

  it("usuwa bajty NUL i przycina tekst", () => {
    const out = analysisInputSchema.parse({ ...valid, cvText: `  ${valid.cvText}\u0000  ` });
    expect(out.cvText).toBe(valid.cvText);
  });

  it("waliduje edycję wiadomości", () => {
    expect(updateMessageSchema.safeParse({ applicationMessage: "  " }).success).toBe(false);
    expect(updateMessageSchema.parse({ applicationMessage: " Dzień dobry " }).applicationMessage).toBe("Dzień dobry");
  });
});

describe("detectFileKind", () => {
  it.each([
    ["cv.pdf", "application/pdf", "pdf"],
    ["CV.PDF", "", "pdf"],
    ["cv.docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "docx"],
    ["cv.docx", "application/octet-stream", "docx"],
    ["cv.txt", "text/plain; charset=utf-8", "txt"],
  ])("%s (%s) → %s", (name, mime, kind) => {
    expect(detectFileKind(name, mime)).toBe(kind);
  });

  it.each([
    ["cv.doc", "application/msword"],
    ["cv.exe", "application/octet-stream"],
    ["cv.pdf", "image/png"],
    ["cv.txt", "application/pdf"],
    ["cv", "text/plain"],
  ])("odrzuca %s (%s)", (name, mime) => {
    expect(detectFileKind(name, mime)).toBeNull();
  });
});
