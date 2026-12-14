import { createAuthClient } from "better-auth/react";

/** Klient Better Auth — działa na tej samej domenie, nie zawiera żadnych sekretów. */
export const authClient = createAuthClient();

/**
 * Pełne przeładowanie po zmianie stanu sesji (logowanie, wylogowanie, usunięcie konta).
 * Celowo nie router.push: czyści pamięć podręczną routera, więc dane poprzedniego użytkownika nie zostają w przeglądarce.
 */
export function reloadTo(path: string): void {
  window.location.assign(path);
}
