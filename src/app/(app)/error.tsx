"use client";

import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const isDb = /baz[ay] danych|uszkodzony/i.test(error.message);
  return (
    <Card className="mx-auto max-w-lg items-center gap-0 px-6 py-12 text-center">
      <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-danger-soft text-danger">
        <AlertTriangle className="size-5" />
      </span>
      <h1 className="mt-5 text-lg font-semibold tracking-tight">Coś poszło nie tak</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {isDb ? error.message : "Nie udało się wczytać tej strony. Spróbuj ponownie za chwilę."}
      </p>
      <div className="mt-6 flex gap-2">
        <Button onClick={reset}>
          <RotateCcw /> Spróbuj ponownie
        </Button>
        <Button variant="outline" asChild>
          <Link href="/">Wróć do dashboardu</Link>
        </Button>
      </div>
    </Card>
  );
}
