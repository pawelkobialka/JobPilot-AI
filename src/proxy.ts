import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Szybkie (optymistyczne) przekierowanie niezalogowanych do /login.
 * To NIE jest jedyna kontrola: każda strona i każdy endpoint weryfikuje sesję w bazie po stronie serwera.
 */
export function proxy(request: NextRequest) {
  if (getSessionCookie(request)) return NextResponse.next();
  const url = new URL("/login", request.url);
  const target = request.nextUrl.pathname + request.nextUrl.search;
  if (target !== "/") url.searchParams.set("next", target);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/", "/analysis/:path*", "/history/:path*", "/settings/:path*"],
};
