import { ShieldCheck } from "lucide-react";
import { Logo } from "@/components/layout/logo";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden px-4 py-10">
      <div className="pointer-events-none absolute -top-40 left-1/2 size-[520px] -translate-x-1/2 rounded-full opacity-[0.08] blur-3xl bg-gradient-brand" aria-hidden />
      <div className="relative w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <Logo />
          <p className="mt-2 text-xs text-muted-foreground">Twoja kariera. Twoje możliwości. Wsparcie AI.</p>
        </div>
        {children}
        <p className="mt-6 flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground">
          <ShieldCheck className="size-3.5" />
          Twoja historia analiz jest prywatna i widoczna tylko dla Ciebie.
        </p>
      </div>
    </div>
  );
}
