import Link from "next/link";
import { SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/layout/logo";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-6 px-6 text-center">
      <Logo />
      <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-brand-soft text-primary">
        <SearchX className="size-5" />
      </span>
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Nie znaleziono strony</h1>
        <p className="mt-2 max-w-sm text-sm text-muted-foreground">
          Strona lub analiza, której szukasz, nie istnieje albo została usunięta.
        </p>
      </div>
      <div className="flex gap-2">
        <Button asChild>
          <Link href="/">Dashboard</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/history">Historia analiz</Link>
        </Button>
      </div>
    </div>
  );
}
