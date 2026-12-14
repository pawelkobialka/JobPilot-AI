import type { ApiErrorBody } from "@/lib/errors";

export class ApiClientError extends Error {
  constructor(
    message: string,
    readonly code: string,
    readonly details?: Record<string, string>,
  ) {
    super(message);
    this.name = "ApiClientError";
  }
}

/** Wywołanie API z czytelnymi, polskimi komunikatami błędów (także przy braku sieci i przekroczeniu czasu). */
export async function apiFetch<T>(
  url: string,
  init: RequestInit & { timeoutMs?: number } = {},
): Promise<T> {
  const { timeoutMs = 30_000, signal, ...rest } = init;
  const timeout = AbortSignal.timeout(timeoutMs);
  const combined = signal ? AbortSignal.any([signal, timeout]) : timeout;

  let res: Response;
  try {
    res = await fetch(url, { ...rest, signal: combined });
  } catch (err) {
    if (signal?.aborted) throw new ApiClientError("Operacja została anulowana.", "ABORTED");
    if (timeout.aborted || (err instanceof DOMException && err.name === "TimeoutError")) {
      throw new ApiClientError("Przekroczono czas oczekiwania na odpowiedź serwera. Spróbuj ponownie.", "TIMEOUT");
    }
    throw new ApiClientError("Brak połączenia z serwerem. Sprawdź połączenie z internetem i spróbuj ponownie.", "NETWORK");
  }

  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    // brak treści JSON
  }
  if (!res.ok) {
    const err = (body as ApiErrorBody | null)?.error;
    throw new ApiClientError(
      err?.message ?? `Serwer zwrócił błąd (${res.status}). Spróbuj ponownie.`,
      err?.code ?? "HTTP_" + res.status,
      err?.details,
    );
  }
  return body as T;
}
