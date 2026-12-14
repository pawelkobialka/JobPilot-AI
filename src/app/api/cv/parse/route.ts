import { AppError } from "@/lib/errors";
import { MAX_FILE_SIZE } from "@/lib/validation";
import { errorResponse } from "@/server/http/respond";
import { parseCvFile } from "@/server/services/file-parser";
import { requireApiUser } from "@/server/session";

/** Wyodrębnia tekst z przesłanego pliku CV. Plik nie jest zapisywany — przetwarzanie odbywa się w pamięci. */
export async function POST(request: Request) {
  try {
    await requireApiUser(request);
    const length = Number(request.headers.get("content-length") ?? 0);
    if (length > MAX_FILE_SIZE + 64 * 1024) throw new AppError("FILE_TOO_LARGE");

    let form: FormData;
    try {
      form = await request.formData();
    } catch {
      throw new AppError("FILE_MISSING", "Nie udało się odczytać przesłanego pliku.");
    }
    const file = form.get("file");
    if (!(file instanceof File)) throw new AppError("FILE_MISSING");
    if (file.size > MAX_FILE_SIZE) throw new AppError("FILE_TOO_LARGE");

    const bytes = new Uint8Array(await file.arrayBuffer());
    const parsed = await parseCvFile({ name: file.name, type: file.type, size: file.size, bytes });
    return Response.json({
      text: parsed.text,
      fileName: file.name,
      kind: parsed.kind,
      pages: parsed.pages ?? null,
      characters: parsed.text.length,
    });
  } catch (err) {
    return errorResponse(err);
  }
}
