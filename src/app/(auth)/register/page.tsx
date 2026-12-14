import type { Metadata } from "next";
import { Suspense } from "react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { RegisterForm } from "@/components/auth/register-form";
import { redirectIfAuthenticated } from "@/server/session";

export const metadata: Metadata = { title: "Rejestracja" };

async function RegisterLoader() {
  await redirectIfAuthenticated();
  return <RegisterForm />;
}

export default function RegisterPage() {
  return (
    <Card className="gap-6 p-6 sm:p-8">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Utwórz konto</h1>
        <p className="mt-1 text-sm text-muted-foreground">Zapisuj analizy CV i wracaj do nich w dowolnym momencie.</p>
      </div>
      <Suspense fallback={<Skeleton className="h-96 rounded-lg" />}>
        <RegisterLoader />
      </Suspense>
    </Card>
  );
}
