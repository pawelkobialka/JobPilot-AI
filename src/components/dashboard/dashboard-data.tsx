import Link from "next/link";
import { ArrowRight, BarChart3, Briefcase, FileCheck2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ModeBadge } from "@/components/shared/badges";
import { ScorePill } from "@/components/shared/score-ring";
import { formatDate } from "@/lib/format";
import { getDashboardStats, listAnalyses } from "@/server/repositories/analyses";
import { requirePageUser } from "@/server/session";

function StatCard({ icon, label, value, hint }: { icon: React.ReactNode; label: string; value: React.ReactNode; hint: string }) {
  return (
    <Card className="gap-0 p-5">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-muted-foreground">{label}</span>
        <span className="inline-flex size-8 items-center justify-center rounded-lg bg-brand-soft text-primary [&_svg]:size-4">{icon}</span>
      </div>
      <div className="mt-3 text-3xl font-semibold tracking-tight tabular-nums">{value}</div>
      <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
    </Card>
  );
}

export async function DashboardStats() {
  const user = await requirePageUser();
  const stats = await getDashboardStats(user.id);
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <StatCard icon={<FileCheck2 />} label="Ukończone analizy" value={stats.totalAnalyses} hint="Wszystkie zapisane analizy" />
      <StatCard
        icon={<BarChart3 />}
        label="Średnie dopasowanie"
        value={stats.averageScore === null ? "—" : `${stats.averageScore}%`}
        hint={stats.averageScore === null ? "Pojawi się po pierwszej analizie" : "Średnia ocen ze wszystkich analiz"}
      />
      <StatCard icon={<Briefcase />} label="Zapisane oferty" value={stats.savedOffers} hint="Oferty pracy w historii" />
    </div>
  );
}

export function DashboardStatsSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {[0, 1, 2].map((i) => (
        <Card key={i} className="gap-3 p-5">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-8 w-16" />
          <Skeleton className="h-3 w-40" />
        </Card>
      ))}
    </div>
  );
}

export async function RecentAnalyses() {
  const user = await requirePageUser();
  const items = await listAnalyses(user.id, 5);
  if (items.length === 0) {
    return (
      <Card className="items-center gap-0 border-dashed px-6 py-12 text-center ring-0 outline-1 outline-border outline-dashed">
        <span className="bg-gradient-brand inline-flex size-12 items-center justify-center rounded-2xl text-white shadow-md shadow-primary/20">
          <Sparkles className="size-5" />
        </span>
        <h3 className="mt-5 text-lg font-semibold tracking-tight">Nie masz jeszcze żadnych analiz</h3>
        <p className="mt-2 max-w-md text-sm text-pretty text-muted-foreground">
          Prześlij swoje CV, wklej ogłoszenie i w kilkadziesiąt sekund dowiedz się, co zrobić, aby zwiększyć swoje szanse na rozmowę.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Button asChild size="lg">
            <Link href="/analysis/new">
              Rozpocznij pierwszą analizę <ArrowRight />
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/analysis/new?tryb=demo">Zobacz przykład (demo)</Link>
          </Button>
        </div>
      </Card>
    );
  }
  return (
    <Card className="gap-0 py-0">
      <ul className="divide-y">
        {items.map((a) => (
          <li key={a.id}>
            <Link
              href={`/analysis/${a.id}`}
              className="flex items-center gap-4 px-5 py-3.5 transition-colors outline-none hover:bg-muted/60 focus-visible:bg-muted/60"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="truncate font-medium">{a.jobTitle}</span>
                  <ModeBadge mode={a.mode} />
                </div>
                <div className="mt-0.5 truncate text-xs text-muted-foreground">
                  {a.company ?? "Firma nie podana"} · {formatDate(a.createdAt)}
                </div>
              </div>
              <ScorePill score={a.matchScore} />
              <ArrowRight className="size-4 text-muted-foreground" />
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}

export function RecentAnalysesSkeleton() {
  return (
    <Card className="gap-0 py-0">
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex items-center gap-4 border-b px-5 py-4 last:border-0">
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-56" />
            <Skeleton className="h-3 w-40" />
          </div>
          <Skeleton className="h-6 w-12 rounded-full" />
        </div>
      ))}
    </Card>
  );
}
