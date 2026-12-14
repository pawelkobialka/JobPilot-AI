"use client";

import { useState } from "react";
import { Check, Copy, Loader2, RotateCcw, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ApiClientError, apiFetch } from "@/lib/api-client";

export function ApplicationMessage({ analysisId, initialMessage }: { analysisId: string; initialMessage: string }) {
  const [saved, setSaved] = useState(initialMessage);
  const [value, setValue] = useState(initialMessage);
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const dirty = value !== saved;

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast.success("Skopiowano wiadomość do schowka");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Nie udało się skopiować. Zaznacz tekst i skopiuj go ręcznie (Ctrl+C).");
    }
  }

  async function save() {
    setSaving(true);
    try {
      await apiFetch(`/api/analyses/${analysisId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ applicationMessage: value }),
      });
      setSaved(value.trim());
      setValue(value.trim());
      toast.success("Zapisano zmiany w wiadomości");
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "Nie udało się zapisać zmian.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-3">
      <Textarea
        value={value}
        onChange={(e) => setValue(e.target.value)}
        rows={14}
        aria-label="Wiadomość do rekrutera"
        className="min-h-64 resize-y text-[14px] leading-relaxed"
      />
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={copy} disabled={!value.trim()}>
          {copied ? <Check /> : <Copy />}
          {copied ? "Skopiowano" : "Kopiuj do schowka"}
        </Button>
        <Button variant="outline" onClick={save} disabled={!dirty || saving || !value.trim()}>
          {saving ? <Loader2 className="animate-spin" /> : <Save />}
          Zapisz zmiany
        </Button>
        {dirty && (
          <Button variant="ghost" onClick={() => setValue(saved)}>
            <RotateCcw /> Cofnij zmiany
          </Button>
        )}
        <span className="ml-auto text-xs text-muted-foreground tabular-nums">
          {value.trim() ? value.trim().split(/\s+/).length : 0} słów
        </span>
      </div>
    </div>
  );
}
