import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AppError } from "@/lib/errors";
import { auth, type SessionUser } from "@/server/auth";

/**
 * Jedyne źródło identyfikatora użytkownika: sesja zweryfikowana po stronie serwera.
 * userId przesłany przez klienta nigdy nie jest używany.
 */

/** Dla stron serwerowych — brak sesji kończy się przekierowaniem do logowania. */
export async function requirePageUser(): Promise<SessionUser> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");
  return session.user;
}

/** Dla stron logowania/rejestracji — zalogowany użytkownik trafia na dashboard. */
export async function redirectIfAuthenticated(): Promise<void> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (session) redirect("/");
}

const MUTATING = new Set(["POST", "PUT", "PATCH", "DELETE"]);

function allowedOrigins(request: Request): Set<string> {
  const origins = new Set([new URL(request.url).origin]);
  if (process.env.BETTER_AUTH_URL) origins.add(new URL(process.env.BETTER_AUTH_URL).origin);
  return origins;
}

/** Ochrona CSRF dla API aplikacji: operacje zmieniające dane muszą pochodzić z tej samej domeny. */
export function assertSameOrigin(request: Request): void {
  if (!MUTATING.has(request.method)) return;
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite && fetchSite !== "same-origin") throw new AppError("FORBIDDEN");
  const origin = request.headers.get("origin");
  if (!origin || !allowedOrigins(request).has(origin)) throw new AppError("FORBIDDEN");
}

/** Dla Route Handlerów — weryfikuje Origin (CSRF) i sesję; brak sesji → 401. */
export async function requireApiUser(request: Request): Promise<SessionUser> {
  assertSameOrigin(request);
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) throw new AppError("UNAUTHORIZED");
  return session.user;
}
