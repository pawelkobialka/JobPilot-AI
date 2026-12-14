import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, ClipboardPaste, FileUp, ListChecks, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  DashboardStats,
  DashboardStatsSkeleton,
  RecentAnalyses,
  RecentAnalysesSkeleton,
} from "@/components/dashboard/dashboard-data";

const STEPS = [
  { icon: FileUp, title: "Prześlij CV", text: "Plik PDF, DOCX lub TXT — albo wklej treść ręcznie. Tekst możesz poprawić przed analizą." },
  { icon: ClipboardPaste, title: "Wklej ogłoszenie", text: "Dodaj treść oferty, nazwę stanowiska i opcjonalnie firmę." },
  { icon: Sparkles, title: "Analiza AI", text: "Model porównuje umiejętności, doświadczenie, wykształcenie i słowa kluczowe." },
  { icon: ListChecks, title: "Konkretne wskazówki", text: "Otrzymujesz ocenę, luki, sugestie zmian w CV, pytania na rozmowę i gotową wiadomość." },
];

export default function DashboardPage() {
  return (
    <div className="space-y-10">
      <section className="relative overflow-hidden rounded-2xl border bg-card px-6 py-8 sm:px-10 sm:py-10">
        <div
          className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full opacity-[0.12] blur-3xl bg-gradient-brand"
          aria-hidden
        />
        <p className="text-sm font-medium text-primary">JobPilot AI</p>
        <h1 className="mt-2 max-w-2xl text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
          Cześć! Gotowy na kolejny krok w karierze?
        </h1>
        <p className="mt-3 max-w-xl text-[15px] text-pretty text-muted-foreground sm:text-base">
          Przeanalizuj swoje CV i sprawdź, jak dobrze pasujesz do wybranej oferty pracy.
        </p>
        <div className="mt-7 flex flex-wrap gap-2.5">
          <Button asChild size="lg" className="h-10 px-4 shadow-sm shadow-primary/25">
            <Link href="/analysis/new">
              Rozpocznij analizę <ArrowRight />
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="h-10 px-4">
            <Link href="/history">Historia analiz</Link>
          </Button>
        </div>
      </section>

      <section aria-labelledby="stats-heading" className="space-y-4">
        <h2 id="stats-heading" className="sr-only">Statystyki</h2>
        <Suspense fallback={<DashboardStatsSkeleton />}>
          <DashboardStats />
        </Suspense>
      </section>

      <section aria-labelledby="recent-heading" className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 id="recent-heading" className="text-lg font-semibold tracking-tight">Ostatnie analizy</h2>
          <Button asChild variant="ghost" size="sm">
            <Link href="/history">
              Zobacz wszystkie <ArrowRight />
            </Link>
          </Button>
        </div>
        <Suspense fallback={<RecentAnalysesSkeleton />}>
          <RecentAnalyses />
        </Suspense>
      </section>

      <section aria-labelledby="how-heading" className="space-y-4">
        <h2 id="how-heading" className="text-lg font-semibold tracking-tight">Jak działa JobPilot?</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(({ icon: Icon, title, text }, i) => (
            <Card key={title} className="gap-0 p-5">
              <div className="flex items-center justify-between">
                <span className="inline-flex size-9 items-center justify-center rounded-xl bg-brand-soft text-primary">
                  <Icon className="size-4.5" />
                </span>
                <span className="text-xs font-semibold text-muted-foreground tabular-nums">0{i + 1}</span>
              </div>
              <h3 className="mt-4 font-semibold tracking-tight">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{text}</p>
            </Card>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          Ocena dopasowania to szacunek zgodności CV z ogłoszeniem — nie jest prawdopodobieństwem zatrudnienia.
        </p>
      </section>
    </div>
  );
}
