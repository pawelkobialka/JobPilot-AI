import { z } from "zod";

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;

const email = z
  .string()
  .trim()
  .min(1, "Podaj adres e-mail.")
  .max(254, "Adres e-mail jest zbyt długi.")
  .email("Podaj poprawny adres e-mail.");

const password = z
  .string()
  .min(PASSWORD_MIN, `Hasło musi mieć co najmniej ${PASSWORD_MIN} znaków.`)
  .max(PASSWORD_MAX, `Hasło może mieć maksymalnie ${PASSWORD_MAX} znaków.`);

export const nameSchema = z
  .string()
  .trim()
  .min(1, "Podaj imię lub nazwę konta.")
  .max(60, "Nazwa może mieć maksymalnie 60 znaków.")
  .refine((v) => !/[<>]/.test(v), "Nazwa zawiera niedozwolone znaki.");

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Podaj hasło.").max(PASSWORD_MAX, "Nieprawidłowy e-mail lub hasło."),
});

export const registerSchema = z
  .object({ name: nameSchema, email, password, confirmPassword: z.string() })
  .refine((v) => v.password === v.confirmPassword, { path: ["confirmPassword"], message: "Hasła nie są identyczne." });

export const changePasswordSchema = z
  .object({ currentPassword: z.string().min(1, "Podaj obecne hasło."), newPassword: password, confirmPassword: z.string() })
  .refine((v) => v.newPassword === v.confirmPassword, { path: ["confirmPassword"], message: "Hasła nie są identyczne." })
  .refine((v) => v.newPassword !== v.currentPassword, { path: ["newPassword"], message: "Nowe hasło musi różnić się od obecnego." });

/** Dopuszcza tylko ścieżki względne w tej aplikacji — chroni przed otwartym przekierowaniem. */
export function safeRedirectPath(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return "/";
  if (next.startsWith("/login") || next.startsWith("/register") || next.startsWith("/api")) return "/";
  return next;
}

type AuthErrorLike = { code?: string | null; status?: number | null; message?: string | null } | null | undefined;

/** Polskie komunikaty dla błędów Better Auth. Logowanie zawsze zwraca ten sam komunikat (bez ujawniania, czy konto istnieje). */
export function authErrorMessage(error: AuthErrorLike, context: "login" | "register" | "changePassword" | "deleteAccount"): string {
  if (!error) return "Wystąpił nieoczekiwany błąd. Spróbuj ponownie.";
  if (error.status === 429) return "Zbyt wiele prób. Odczekaj chwilę i spróbuj ponownie.";
  if (error.status === 403) return "Żądanie zostało odrzucone ze względów bezpieczeństwa. Odśwież stronę i spróbuj ponownie.";
  switch (context) {
    case "login":
      return "Nieprawidłowy e-mail lub hasło.";
    case "register":
      if (error.code === "PASSWORD_TOO_SHORT") return `Hasło musi mieć co najmniej ${PASSWORD_MIN} znaków.`;
      if (error.code === "PASSWORD_TOO_LONG") return `Hasło może mieć maksymalnie ${PASSWORD_MAX} znaków.`;
      if (error.code === "INVALID_EMAIL") return "Podaj poprawny adres e-mail.";
      if (error.code?.startsWith("USER_ALREADY_EXISTS")) return "Nie udało się utworzyć konta. Jeśli masz już konto, zaloguj się.";
      return "Nie udało się utworzyć konta. Sprawdź dane i spróbuj ponownie.";
    case "changePassword":
      if (error.code === "INVALID_PASSWORD") return "Obecne hasło jest nieprawidłowe.";
      if (error.code === "PASSWORD_TOO_SHORT") return `Nowe hasło musi mieć co najmniej ${PASSWORD_MIN} znaków.`;
      return "Nie udało się zmienić hasła. Spróbuj ponownie.";
    case "deleteAccount":
      if (error.code === "INVALID_PASSWORD" || error.code === "PASSWORD_REQUIRED") return "Hasło jest nieprawidłowe.";
      return "Nie udało się usunąć konta. Spróbuj ponownie.";
  }
}
