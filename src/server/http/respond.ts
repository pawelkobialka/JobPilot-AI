import "server-only";
import { ZodError } from "zod";
import { AppError, type ApiErrorBody } from "@/lib/errors";

export function zodDetails(err: ZodError): Record<string, string> {
  const details: Record<string, string> = {};
  for (const issue of err.issues) {
    const key = issue.path.join(".") || "_";
    details[key] ??= issue.message;
  }
  return details;
}

/** Zamienia dowolny błąd na odpowiedź JSON z polskim komunikatem. Szczegóły techniczne nie trafiają do klienta. */
export function errorResponse(err: unknown): Response {
  let appError: AppError;
  if (err instanceof AppError) appError = err;
  else if (err instanceof ZodError) {
    const details = zodDetails(err);
    appError = new AppError("VALIDATION", Object.values(details)[0], details);
  } else {
    console.error(`[api] unhandled ${err instanceof Error ? err.name : "unknown"}`);
    appError = new AppError("INTERNAL");
  }
  const body: ApiErrorBody = {
    error: { code: appError.code, message: appError.message, details: appError.details },
  };
  return Response.json(body, { status: appError.status });
}
