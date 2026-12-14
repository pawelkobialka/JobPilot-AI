import { describe, expect, it } from "vitest";
import { authErrorMessage, changePasswordSchema, registerSchema, safeRedirectPath } from "@/lib/auth-schemas";

describe("safeRedirectPath", () => {
  it.each([
    ["/history", "/history"],
    ["/analysis/abc?x=1", "/analysis/abc?x=1"],
    [undefined, "/"],
    ["https://evil.example", "/"],
    ["//evil.example", "/"],
    ["/\\evil.example", "/"],
    ["javascript:alert(1)", "/"],
    ["/login", "/"],
  ])("%s → %s", (input, expected) => expect(safeRedirectPath(input)).toBe(expected));
});

describe("komunikaty błędów", () => {
  it("logowanie nie ujawnia, czy konto istnieje", () => {
    const a = authErrorMessage({ code: "INVALID_EMAIL_OR_PASSWORD", status: 401 }, "login");
    const b = authErrorMessage({ code: "USER_NOT_FOUND", status: 401 }, "login");
    expect(a).toBe(b);
  });
  it("limit prób ma osobny komunikat", () => {
    expect(authErrorMessage({ status: 429 }, "login")).toMatch(/Zbyt wiele prób/);
  });
});

describe("schematy formularzy", () => {
  it("rejestracja wymaga zgodnych haseł", () => {
    const r = registerSchema.safeParse({ name: "Jan", email: "jan@example.com", password: "haslo-12345", confirmPassword: "inne-12345" });
    expect(r.success).toBe(false);
  });
  it("nowe hasło musi różnić się od obecnego", () => {
    const r = changePasswordSchema.safeParse({ currentPassword: "haslo-12345", newPassword: "haslo-12345", confirmPassword: "haslo-12345" });
    expect(r.success).toBe(false);
  });
});
