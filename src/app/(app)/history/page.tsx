import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, History, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ModeBadge } from "@/components/shared/badges";
import { PageHeader } from "@/components/shared/page-header";
import { ScorePill } from "@/components/shared/score-ring";
import { DeleteAnalysisButton } from "@/components/results/delete-analysis-button";
import { formatDate, pluralPl } from "@/lib/format";
import { listAnalyses } from "@/server/repositories/analyses";
import { requirePageUser } from "@/server/session";

export const metadata: Metadata = { title: "Historia analiz" };

async function HistoryList() {
  const user = await requirePageUser();
  const items = await listAnalyses(user.id);
  if (items.length === 0) {
    return (
      <Card className="items-center gap-0 px-6 py-14 text-center">
        <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-brand-soft text-primary">
          <History className="size-5" />
        </span>
        <h2 className="mt-5 text-lg font-semibold tracking-tight">Historia jest pusta</h2>
        <p className="mt-2 max-w-sm text-sm text-muted-foreground">Każda wykonana analiza zostanie tu zapisana, abyś mógł do niej wrócić.</p>
        <Button asChild size="lg" className="mt-6">
          <Link href="/analysis/new">
            <Plus /> Nowa analiza
          </Link>
        </Button>
      </Card>
    );
  }
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        {items.length} {pluralPl(items.length, "analiza", "analizy", "analiz")}
      </p>
      <Card className="gap-0 py-0">
        <div className="hidden grid-cols-[1fr_200px_90px_80px] gap-4 border-b bg-muted/40 px-5 py-2.5 text-xs font-medium text-muted-foreground md:grid">
          <span>Stanowisko</span>
          <span>Data</span>
          <span>Dopasowanie</span>
          <span className="sr-only">Akcje</span>
        </div>
        <ul className="divide-y">
          {items.map((a) => (
            <li key={a.id} className="group relative grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-5 py-3.5 transition-colors hover:bg-muted/50 md:grid-cols-[1fr_200px_90px_80px]">
              <div className="min-w-0">
                <Link href={`/analysis/${a.id}`} className="outline-none after:absolute after:inset-0 focus-visible:underline">
                  <span className="flex items-center gap-2">
                    <span className="truncate font-medium">{a.jobTitle}</span>
                    <ModeBadge mode={a.mode} />
                  </span>
                </Link>
                <span className="block truncate text-xs text-muted-foreground">{a.company ?? "Firma nie podana"}</span>
              </div>
              <span className="col-start-1 row-start-2 text-xs text-muted-foreground md:col-start-auto md:row-start-auto md:text-sm">
                {formatDate(a.createdAt)}
              </span>
              <span className="col-start-2 row-start-1 md:col-start-auto md:row-start-auto">
                <ScorePill score={a.matchScore} />
              </span>
              <span className="relative z-10 col-start-2 row-start-2 flex items-center justify-end gap-1 md:col-start-auto md:row-start-auto">
                <DeleteAnalysisButton id={a.id} jobTitle={a.jobTitle} compact />
                <ArrowRight className="hidden size-4 text-muted-foreground md:block" />
              </span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

export default function HistoryPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        title="Historia analiz"
        description="Wróć do wcześniejszych wyników, porównaj oferty i usuń analizy, których już nie potrzebujesz."
        actions={
          <Button asChild>
            <Link href="/analysis/new">
              <Plus /> Nowa analiza
            </Link>
          </Button>
        }
      />
      <Suspense
        fallback={
          <Card className="gap-0 py-0">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-4 border-b px-5 py-4 last:border-0">
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-56" />
                  <Skeleton className="h-3 w-32" />
                </div>
                <Skeleton className="h-6 w-12 rounded-full" />
              </div>
            ))}
          </Card>
        }
      >
        <HistoryList />
      </Suspense>
    </div>
  );
}
