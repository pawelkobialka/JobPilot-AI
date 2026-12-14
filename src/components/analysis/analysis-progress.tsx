"use client";

import { useEffect, useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

const STEPS = [
  { at: 0, label: "Przygotowanie danych" },
  { at: 3, label: "Porównywanie CV z wymaganiami oferty" },
  { at: 15, label: "Ocena doświadczenia i wykształcenia" },
  { at: 30, label: "Przygotowanie rekomendacji i wiadomości" },
];

/**
 * Wskaźnik postępu analizy. Model nie raportuje postępu, więc etapy są orientacyjne (na podstawie czasu),
 * a pasek zbliża się do 95% do momentu otrzymania odpowiedzi.
 */
export function AnalysisProgress({ onCancel }: { onCancel: () => void }) {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    const start = Date.now();
    const t = setInterval(() => setElapsed((Date.now() - start) / 1000), 250);
    return () => clearInterval(t);
  }, []);
  const value = Math.min(95, 95 * (1 - Math.exp(-elapsed / 22)));
  const current = STEPS.reduce((acc, s, i) => (elapsed >= s.at ? i : acc), 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/20 p-4 backdrop-blur-sm" role="dialog" aria-modal aria-labelledby="progress-title">
      <div className="w-full max-w-md rounded-2xl border bg-card p-6 shadow-xl animate-in fade-in zoom-in-95">
        <div className="flex items-center gap-3">
          <span className="bg-gradient-brand inline-flex size-10 items-center justify-center rounded-xl text-white">
            <Loader2 className="size-5 animate-spin" />
          </span>
          <div>
            <h2 id="progress-title" className="font-semibold tracking-tight">Analizujemy Twoje CV</h2>
            <p className="text-xs text-muted-foreground tabular-nums">Upłynęło {Math.floor(elapsed)} s · zwykle 30–90 s</p>
          </div>
        </div>
        <Progress value={value} className="mt-5 h-1.5" aria-label="Postęp analizy" />
        <ol className="mt-5 space-y-2.5">
          {STEPS.map((s, i) => (
            <li key={s.label} className={cn("flex items-center gap-2.5 text-sm", i > current && "text-muted-foreground")}>
              <span
                className={cn(
                  "inline-flex size-5 items-center justify-center rounded-full text-[11px] font-semibold",
                  i < current && "bg-success-soft text-success",
                  i === current && "bg-brand-soft text-primary",
                  i > current && "bg-muted",
                )}
              >
                {i < current ? <Check className="size-3" /> : i === current ? <Loader2 className="size-3 animate-spin" /> : i + 1}
              </span>
              {s.label}
            </li>
          ))}
        </ol>
        <div className="mt-6 flex justify-end">
          <Button variant="ghost" onClick={onCancel}>
            Anuluj
          </Button>
        </div>
      </div>
    </div>
  );
}
