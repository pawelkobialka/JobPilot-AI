import { cn } from "@/lib/utils";
import { scoreTone } from "@/lib/format";

const TONE_STROKE = { high: "stroke-success", medium: "stroke-warning", low: "stroke-danger" } as const;

export function ScoreRing({
  score,
  size = 168,
  strokeWidth = 12,
  className,
  showLabel = true,
}: {
  score: number;
  size?: number;
  strokeWidth?: number;
  className?: string;
  showLabel?: boolean;
}) {
  const r = (size - strokeWidth) / 2;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - Math.min(100, Math.max(0, score)) / 100);
  const tone = scoreTone(score);
  return (
    <div
      className={cn("relative inline-flex shrink-0 items-center justify-center", className)}
      style={{ width: size, height: size }}
      role="img"
      aria-label={`Ocena dopasowania: ${score} na 100`}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={strokeWidth} className="stroke-muted" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          className={cn(TONE_STROKE[tone], "transition-[stroke-dashoffset] duration-1000 ease-out")}
        />
      </svg>
      {showLabel && (
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-4xl font-semibold tracking-tight tabular-nums" style={{ fontSize: size * 0.25 }}>
            {score}
          </span>
          <span className="text-xs font-medium text-muted-foreground">na 100</span>
        </div>
      )}
    </div>
  );
}

export function ScorePill({ score, className }: { score: number; className?: string }) {
  const tone = scoreTone(score);
  return (
    <span
      className={cn(
        "inline-flex h-6 min-w-11 items-center justify-center rounded-full px-2 text-xs font-semibold tabular-nums",
        tone === "high" && "bg-success-soft text-success",
        tone === "medium" && "bg-warning-soft text-warning",
        tone === "low" && "bg-danger-soft text-danger",
        className,
      )}
    >
      {score}%
    </span>
  );
}
