import "server-only";
import { hash, verify } from "@node-rs/argon2";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { PASSWORD_MAX, PASSWORD_MIN, nameSchema } from "@/lib/auth-schemas";
import { prisma } from "@/server/db";

/** Argon2id z parametrami zalecanymi przez OWASP (m = 19 MiB, t = 2, p = 1). */
const ARGON2ID = { algorithm: 2, memoryCost: 19_456, timeCost: 2, parallelism: 1 } as const; // 2 = Algorithm.Argon2id

const isProduction = process.env.NODE_ENV === "production";

/**
 * Better Auth: sesje w bazie (ciasteczko HttpOnly, SameSite=Lax, Secure w produkcji),
 * ochrona CSRF przez weryfikację nagłówka Origin oraz limity prób logowania/rejestracji.
 * Sekret: BETTER_AUTH_SECRET, adres aplikacji: BETTER_AUTH_URL (tylko zmienne środowiskowe).
 */
export const auth = betterAuth({
  appName: "JobPilot AI",
  database: prismaAdapter(prisma, { provider: "sqlite" }),
  emailAndPassword: {
    enabled: true,
    autoSignIn: true,
    minPasswordLength: PASSWORD_MIN,
    maxPasswordLength: PASSWORD_MAX,
    password: {
      hash: (password) => hash(password, ARGON2ID),
      verify: ({ hash: stored, password }) => verify(stored, password),
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 dni
    updateAge: 60 * 60 * 24, // odświeżenie raz na dobę
  },
  user: {
    deleteUser: { enabled: true },
  },
  rateLimit: {
    enabled: true,
    storage: "database",
    window: 60,
    max: 100,
    customRules: {
      "/sign-in/email": { window: 60, max: 5 },
      "/sign-up/email": { window: 15 * 60, max: 10 },
      "/change-password": { window: 60, max: 5 },
      "/delete-user": { window: 60, max: 5 },
    },
  },
  advanced: {
    // Jawnie: ochrona CSRF/origin włączona zawsze (Better Auth domyślnie wyłącza ją przy NODE_ENV=test).
    disableCSRFCheck: false,
    disableOriginCheck: false,
    useSecureCookies: isProduction,
    defaultCookieAttributes: { httpOnly: true, sameSite: "lax", secure: isProduction },
  },
  hooks: {
    // Usunięcie konta zawsze wymaga ponownego podania hasła (nie wystarczy „świeża” sesja).
    before: createAuthMiddleware(async (ctx) => {
      // Walidacja nazwy konta po stronie serwera (e-mail i długość hasła sprawdza Better Auth).
      if (ctx.path === "/sign-up/email" || ctx.path === "/update-user") {
        const name = (ctx.body as { name?: unknown } | undefined)?.name;
        if (ctx.path === "/sign-up/email" || name !== undefined) {
          const parsed = nameSchema.safeParse(name);
          if (!parsed.success) throw new APIError("BAD_REQUEST", { code: "INVALID_NAME", message: "Invalid name" });
        }
      }
      if (ctx.path === "/delete-user") {
        const password = (ctx.body as { password?: unknown } | undefined)?.password;
        if (typeof password !== "string" || password.length === 0) {
          throw new APIError("BAD_REQUEST", { code: "PASSWORD_REQUIRED", message: "Password is required" });
        }
      }
    }),
  },
});

export type SessionUser = typeof auth.$Infer.Session.user;
