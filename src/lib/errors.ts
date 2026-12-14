export type ErrorCode =
  | "VALIDATION"
  | "FILE_MISSING"
  | "FILE_TOO_LARGE"
  | "FILE_UNSUPPORTED"
  | "FILE_EMPTY"
  | "FILE_CORRUPTED"
  | "EXTRACTION_FAILED"
  | "AI_NOT_CONFIGURED"
  | "AI_AUTH"
  | "AI_RATE_LIMIT"
  | "AI_TIMEOUT"
  | "AI_UNAVAILABLE"
  | "AI_INVALID_RESPONSE"
  | "AI_REFUSED"
  | "DB_ERROR"
  | "NOT_FOUND"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "INTERNAL";

const STATUS: Record<ErrorCode, number> = {
  VALIDATION: 400,
  FILE_MISSING: 400,
  FILE_TOO_LARGE: 413,
  FILE_UNSUPPORTED: 415,
  FILE_EMPTY: 422,
  FILE_CORRUPTED: 422,
  EXTRACTION_FAILED: 422,
  AI_NOT_CONFIGURED: 503,
  AI_AUTH: 502,
  AI_RATE_LIMIT: 429,
  AI_TIMEOUT: 504,
  AI_UNAVAILABLE: 502,
  AI_INVALID_RESPONSE: 502,
  AI_REFUSED: 422,
  DB_ERROR: 500,
  NOT_FOUND: 404,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  INTERNAL: 500,
};

export const DEFAULT_MESSAGES: Record<ErrorCode, string> = {
  VALIDATION: "Sprawdź poprawność wprowadzonych danych.",
  FILE_MISSING: "Nie wybrano pliku.",
  FILE_TOO_LARGE: "Plik jest zbyt duży. Maksymalny rozmiar to 5 MB.",
  FILE_UNSUPPORTED: "Nieobsługiwany format pliku. Wybierz plik PDF, DOCX lub TXT.",
  FILE_EMPTY: "Plik nie zawiera tekstu, który można odczytać.",
  FILE_CORRUPTED: "Nie udało się otworzyć pliku — może być uszkodzony lub zabezpieczony hasłem.",
  EXTRACTION_FAILED: "Nie udało się wyodrębnić tekstu z pliku. Spróbuj innego formatu lub wklej treść CV ręcznie.",
  AI_NOT_CONFIGURED:
    "Usługa AI nie jest skonfigurowana. Dodaj klucz GEMINI_API_KEY w pliku .env lub skorzystaj z trybu demo.",
  AI_AUTH: "Klucz Gemini API jest nieprawidłowy lub nie ma uprawnień do wybranego modelu.",
  AI_RATE_LIMIT: "Przekroczono limit zapytań do usługi AI. Odczekaj chwilę i spróbuj ponownie.",
  AI_TIMEOUT: "Usługa AI nie odpowiedziała w wymaganym czasie. Spróbuj ponownie za chwilę.",
  AI_UNAVAILABLE: "Usługa AI jest chwilowo niedostępna. Spróbuj ponownie później.",
  AI_INVALID_RESPONSE: "Usługa AI zwróciła niepoprawną odpowiedź. Analiza nie została zapisana — spróbuj ponownie.",
  AI_REFUSED: "Model AI odmówił wykonania analizy dla przesłanych treści.",
  DB_ERROR: "Wystąpił błąd bazy danych. Spróbuj ponownie.",
  NOT_FOUND: "Nie znaleziono analizy. Mogła zostać usunięta.",
  UNAUTHORIZED: "Sesja wygasła lub nie jesteś zalogowany. Zaloguj się ponownie.",
  FORBIDDEN: "Odrzucono żądanie z niezaufanego źródła. Odśwież stronę i spróbuj ponownie.",
  INTERNAL: "Wystąpił nieoczekiwany błąd. Spróbuj ponownie.",
};

export class AppError extends Error {
  readonly code: ErrorCode;
  readonly status: number;
  readonly details?: Record<string, string>;

  constructor(code: ErrorCode, message?: string, details?: Record<string, string>) {
    super(message ?? DEFAULT_MESSAGES[code]);
    this.name = "AppError";
    this.code = code;
    this.status = STATUS[code];
    this.details = details;
  }
}

export type ApiErrorBody = {
  error: { code: ErrorCode; message: string; details?: Record<string, string> };
};
