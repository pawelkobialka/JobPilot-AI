import { FlaskConical, Sparkles } from "lucide-react";
import type { Priority } from "@/lib/analysis-schema";
import { cn } from "@/lib/utils";

const PRIORITY = {
  high: { label: "Wysoki priorytet", className: "bg-danger-soft text-danger ring-danger/15" },
  medium: { label: "Średni priorytet", className: "bg-warning-soft text-warning ring-warning/20" },
  low: { label: "Niski priorytet", className: "bg-muted text-muted-foreground ring-foreground/10" },
} as const;

export function PriorityBadge({ priority }: { priority: Priority }) {
  const p = PRIORITY[priority];
  return (
    <span className={cn("inline-flex h-6 items-center rounded-full px-2.5 text-xs font-medium ring-1 ring-inset", p.className)}>
      {p.label}
    </span>
  );
}

export function ModeBadge({ mode, className }: { mode: string; className?: string }) {
  if (mode === "demo") {
    return (
      <span
        className={cn(
          "inline-flex h-5 items-center gap-1 rounded-full bg-warning-soft px-2 text-[11px] font-semibold tracking-wide text-warning uppercase ring-1 ring-inset ring-warning/20",
          className,
        )}
      >
        <FlaskConical className="size-3" />
        Demo
      </span>
    );
  }
  return (
    <span
      className={cn(
        "inline-flex h-5 items-center gap-1 rounded-full bg-brand-soft px-2 text-[11px] font-semibold tracking-wide text-primary uppercase ring-1 ring-inset ring-primary/15",
        className,
      )}
    >
      <Sparkles className="size-3" />
      AI
    </span>
  );
}
