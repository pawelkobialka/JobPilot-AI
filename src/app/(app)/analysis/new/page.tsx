import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { NewAnalysisForm } from "@/components/analysis/new-analysis-form";
import { PageHeader } from "@/components/shared/page-header";
import { getAiStatus } from "@/server/config";
import { requirePageUser } from "@/server/session";

export const metadata: Metadata = { title: "Nowa analiza" };

async function FormLoader({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requirePageUser();
  const status = getAiStatus();
  const params = await searchParams;
  const initialMode = params.tryb === "demo" || !status.configured ? "demo" : "ai";
  return <NewAnalysisForm aiConfigured={status.configured} model={status.model} initialMode={initialMode} />;
}

export default function NewAnalysisPage(props: PageProps<"/analysis/new">) {
  return (
    <div className="space-y-8">
      <PageHeader
        title="Nowa analiza"
        description="Dodaj swoje CV i ogłoszenie o pracę. JobPilot AI oceni dopasowanie i podpowie, co poprawić."
      />
      <Suspense
        fallback={
          <div className="space-y-6">
            <Skeleton className="h-10 w-72" />
            <div className="grid gap-6 lg:grid-cols-2">
              <Skeleton className="h-[520px] rounded-xl" />
              <Skeleton className="h-[520px] rounded-xl" />
            </div>
          </div>
        }
      >
        <FormLoader searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}
