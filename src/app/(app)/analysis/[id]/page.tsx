import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ModeBadge } from "@/components/shared/badges";
import { PageHeader } from "@/components/shared/page-header";
import { AnalysisView } from "@/components/results/analysis-view";
import { DeleteAnalysisButton } from "@/components/results/delete-analysis-button";
import { formatDate } from "@/lib/format";
import { getAnalysis } from "@/server/repositories/analyses";
import { requirePageUser } from "@/server/session";

export const metadata: Metadata = { title: "Wynik analizy" };

async function AnalysisLoader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requirePageUser();
  const analysis = await getAnalysis(user.id, id);
  if (!analysis) notFound();
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow={
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <ModeBadge mode={analysis.mode} />
            <span>{formatDate(analysis.createdAt)}</span>
            {analysis.model && <span>· model {analysis.model}</span>}
          </div>
        }
        title={analysis.jobTitle}
        description={analysis.company ?? "Firma nie została podana"}
        actions={
          <>
            <DeleteAnalysisButton id={analysis.id} jobTitle={analysis.jobTitle} redirectTo="/history" />
            <Button asChild>
              <Link href="/analysis/new">
                <Plus /> Nowa analiza
              </Link>
            </Button>
          </>
        }
      />
      <AnalysisView analysis={analysis} />
    </div>
  );
}

function AnalysisSkeleton() {
  return (
    <div className="space-y-8">
      <div className="space-y-3">
        <Skeleton className="h-4 w-48" />
        <Skeleton className="h-8 w-80" />
        <Skeleton className="h-4 w-40" />
      </div>
      <Skeleton className="h-64 rounded-xl" />
      <div className="grid gap-6 lg:grid-cols-2">
        <Skeleton className="h-56 rounded-xl" />
        <Skeleton className="h-56 rounded-xl" />
      </div>
    </div>
  );
}

export default function AnalysisPage(props: PageProps<"/analysis/[id]">) {
  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2 text-muted-foreground">
        <Link href="/history">
          <ArrowLeft /> Historia analiz
        </Link>
      </Button>
      <Suspense fallback={<AnalysisSkeleton />}>
        <AnalysisLoader params={props.params} />
      </Suspense>
    </div>
  );
}
