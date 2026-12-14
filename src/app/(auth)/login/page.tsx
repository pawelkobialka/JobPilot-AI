import type { Metadata } from "next";
import { Suspense } from "react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { LoginForm } from "@/components/auth/login-form";
import { redirectIfAuthenticated } from "@/server/session";

export const metadata: Metadata = { title: "Logowanie" };

async function LoginLoader({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await redirectIfAuthenticated();
  const { next } = await searchParams;
  return <LoginForm next={typeof next === "string" ? next : undefined} />;
}

export default function LoginPage(props: PageProps<"/login">) {
  return (
    <Card className="gap-6 p-6 sm:p-8">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Zaloguj się</h1>
        <p className="mt-1 text-sm text-muted-foreground">Wróć do swoich analiz i historii.</p>
      </div>
      <Suspense fallback={<Skeleton className="h-64 rounded-lg" />}>
        <LoginLoader searchParams={props.searchParams} />
      </Suspense>
    </Card>
  );
}
