"use client";

import { useId, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, FileText, Loader2, UploadCloud, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ApiClientError, apiFetch } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { MAX_FILE_SIZE } from "@/lib/validation";

type ParseResponse = { text: string; fileName: string; kind: string; pages: number | null; characters: number };

const ACCEPT = ".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain";

function preValidate(file: File): string | null {
  const ext = file.name.toLowerCase().split(".").pop();
  if (!ext || !["pdf", "docx", "txt"].includes(ext)) {
    return ext === "doc"
      ? "Format .doc (starszy Word) nie jest obsługiwany. Zapisz plik jako .docx lub PDF."
      : "Nieobsługiwany format pliku. Wybierz plik PDF, DOCX lub TXT.";
  }
  if (file.size === 0) return "Wybrany plik jest pusty.";
  if (file.size > MAX_FILE_SIZE) return "Plik jest zbyt duży. Maksymalny rozmiar to 5 MB.";
  return null;
}

export function CvDropzone({
  onExtracted,
  disabled,
}: {
  onExtracted: (data: { text: string; fileName: string }) => void;
  disabled?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const id = useId();
  const [dragging, setDragging] = useState(false);
  const [status, setStatus] = useState<
    | { state: "idle" }
    | { state: "uploading"; name: string }
    | { state: "done"; name: string; info: string }
    | { state: "error"; message: string }
  >({ state: "idle" });

  async function handleFile(file: File | undefined) {
    if (!file) return;
    const problem = preValidate(file);
    if (problem) {
      setStatus({ state: "error", message: problem });
      return;
    }
    setStatus({ state: "uploading", name: file.name });
    const form = new FormData();
    form.append("file", file);
    try {
      const res = await apiFetch<ParseResponse>("/api/cv/parse", { method: "POST", body: form, timeoutMs: 60_000 });
      onExtracted({ text: res.text, fileName: res.fileName });
      const pages = res.pages ? ` · ${res.pages} ${res.pages === 1 ? "strona" : "str."}` : "";
      setStatus({
        state: "done",
        name: res.fileName,
        info: `${res.kind.toUpperCase()}${pages} · ${res.characters.toLocaleString("pl-PL")} znaków`,
      });
    } catch (err) {
      setStatus({
        state: "error",
        message: err instanceof ApiClientError ? err.message : "Nie udało się przetworzyć pliku.",
      });
    } finally {
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  const busy = status.state === "uploading";

  return (
    <div className="space-y-2">
      <label
        htmlFor={id}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled && !busy) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (!disabled && !busy) void handleFile(e.dataTransfer.files?.[0]);
        }}
        className={cn(
          "flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed bg-muted/40 px-4 py-6 text-center transition-colors",
          "has-[input:focus-visible]:ring-3 has-[input:focus-visible]:ring-ring/50",
          dragging ? "border-primary bg-brand-soft" : "hover:border-primary/40 hover:bg-brand-soft/50",
          (disabled || busy) && "pointer-events-none opacity-70",
        )}
      >
        <input
          ref={inputRef}
          id={id}
          type="file"
          accept={ACCEPT}
          className="sr-only"
          disabled={disabled || busy}
          onChange={(e) => void handleFile(e.target.files?.[0])}
        />
        {busy ? (
          <Loader2 className="size-6 animate-spin text-primary" />
        ) : (
          <span className="inline-flex size-10 items-center justify-center rounded-xl bg-card text-primary shadow-xs ring-1 ring-foreground/5">
            <UploadCloud className="size-5" />
          </span>
        )}
        <span className="mt-3 text-sm font-medium">
          {busy ? `Odczytywanie pliku ${status.name}…` : "Przeciągnij plik CV lub kliknij, aby wybrać"}
        </span>
        <span className="mt-1 text-xs text-muted-foreground">PDF, DOCX lub TXT · maks. 5 MB</span>
      </label>

      {status.state === "done" && (
        <div className="flex items-center gap-2.5 rounded-lg border bg-success-soft/60 px-3 py-2 text-sm" role="status">
          <CheckCircle2 className="size-4 shrink-0 text-success" />
          <FileText className="size-4 shrink-0 text-muted-foreground" />
          <span className="min-w-0 flex-1 truncate font-medium">{status.name}</span>
          <span className="hidden text-xs text-muted-foreground sm:inline">{status.info}</span>
          <Button type="button" variant="ghost" size="icon-xs" aria-label="Ukryj informację" onClick={() => setStatus({ state: "idle" })}>
            <X />
          </Button>
        </div>
      )}
      {status.state === "error" && (
        <div className="flex items-start gap-2.5 rounded-lg border border-danger/20 bg-danger-soft px-3 py-2 text-sm text-danger" role="alert">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <span className="flex-1">{status.message}</span>
        </div>
      )}
    </div>
  );
}
