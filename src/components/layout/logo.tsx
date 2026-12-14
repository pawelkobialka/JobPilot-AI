import Link from "next/link";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "bg-gradient-brand inline-flex size-8 items-center justify-center rounded-lg text-white shadow-sm shadow-primary/20",
        className,
      )}
      aria-hidden
    >
      <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 11.5 21 4l-7.5 18-2.6-7.9L3 11.5Z" />
        <path d="m10.9 14.1 4-4" />
      </svg>
    </span>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <Link href="/" className={cn("flex items-center gap-2.5 rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50", className)}>
      <LogoMark />
      <span className="text-[15px] font-semibold tracking-tight">
        JobPilot <span className="text-gradient-brand">AI</span>
      </span>
    </Link>
  );
}
