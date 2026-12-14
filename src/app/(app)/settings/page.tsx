import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckCircle2, Database, Info, Lock, Server, ShieldCheck, UserRound, XCircle } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader, SectionTitle } from "@/components/shared/page-header";
import { ChangePasswordForm } from "@/components/settings/change-password-form";
import { ClearHistoryButton } from "@/components/settings/clear-history-button";
import { DeleteAccountButton } from "@/components/settings/delete-account-button";
import { formatDate } from "@/lib/format";
import { APP_VERSION, getAiStatus } from "@/server/config";
import { getDashboardStats } from "@/server/repositories/analyses";
import { requirePageUser } from "@/server/session";

export const metadata: Metadata = { title: "Ustawienia" };

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 border-b py-3 last:border-0 sm:flex-row sm:items-center sm:justify-between">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-sm font-medium">{children}</span>
    </div>
  );
}

async function AiStatusCard() {
  await requirePageUser();
  const status = getAiStatus();
  return (
    <Card className="gap-4 p-6">
      <SectionTitle icon={<Server />}>Status dostawcy AI</SectionTitle>
      <div
        className={
          status.configured
            ? "flex items-center gap-3 rounded-xl border border-success/20 bg-success-soft p-4"
            : "flex items-center gap-3 rounded-xl border border-warning/25 bg-warning-soft p-4"
        }
      >
        {status.configured ? <CheckCircle2 className="size-5 text-success" /> : <XCircle className="size-5 text-warning" />}
        <div className="text-sm">
          <p className="font-medium">{status.configured ? "Analiza AI jest dostępna" : "Analiza AI jest niedostępna"}</p>
          <p className="text-muted-foreground">
            {status.configured
              ? "Klucz API został wykryty po stronie serwera."
              : "Brak klucza GEMINI_API_KEY. Aplikacja działa w trybie demo."}
          </p>
        </div>
      </div>
      <div>
        <Row label="Dostawca">{status.provider}</Row>
        <Row label="Model (GEMINI_MODEL)">
          <code className="rounded bg-muted px-1.5 py-0.5 text-xs">{status.model}</code>
        </Row>
        <Row label="Klucz API">{status.configured ? "Skonfigurowany (ukryty)" : "Nie skonfigurowano"}</Row>
      </div>
    </Card>
  );
}

async function HistoryCard() {
  const user = await requirePageUser();
  const stats = await getDashboardStats(user.id);
  return (
    <Card className="gap-4 p-6">
      <SectionTitle icon={<Database />}>Historia analiz</SectionTitle>
      <p className="text-sm text-muted-foreground">
        Twoja historia jest prywatna — widzisz ją tylko Ty. Wyczyszczenie historii usuwa wszystkie Twoje analizy, zapisane teksty CV i oferty pracy.
      </p>
      <div>
        <Row label="Zapisane analizy">{stats.totalAnalyses}</Row>
        <Row label="Zapisane oferty">{stats.savedOffers}</Row>
      </div>
      <div>
        <ClearHistoryButton count={stats.totalAnalyses} />
      </div>
    </Card>
  );
}

async function AccountCard() {
  const user = await requirePageUser();
  return (
    <Card className="gap-4 p-6 lg:col-span-2">
      <SectionTitle icon={<UserRound />}>Konto</SectionTitle>
      <div className="grid gap-8 lg:grid-cols-2">
        <div>
          <Row label="Nazwa">{user.name}</Row>
          <Row label="E-mail">
            <span className="break-all">{user.email}</span>
          </Row>
          <Row label="Konto utworzone">{formatDate(user.createdAt)}</Row>
        </div>
        <div className="space-y-3">
          <h3 className="text-sm font-semibold">Zmiana hasła</h3>
          <ChangePasswordForm />
        </div>
      </div>
    </Card>
  );
}

function DangerZoneCard() {
  return (
    <Card className="gap-4 border-danger/20 p-6 lg:col-span-2">
      <SectionTitle icon={<ShieldCheck />}>Usunięcie konta</SectionTitle>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-2xl text-sm text-muted-foreground">
          Trwale usuwa konto, wszystkie Twoje analizy, zapisane teksty CV, oferty pracy i aktywne sesje. Tej operacji nie można cofnąć.
        </p>
        <DeleteAccountButton />
      </div>
    </Card>
  );
}

export default function SettingsPage() {
  return (
    <div className="space-y-8">
      <PageHeader title="Ustawienia" description="Twoje konto, konfiguracja usługi AI, zarządzanie danymi i informacje o aplikacji." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Suspense fallback={<Skeleton className="h-72 rounded-xl lg:col-span-2" />}>
          <AccountCard />
        </Suspense>

        <Suspense fallback={<Skeleton className="h-80 rounded-xl" />}>
          <AiStatusCard />
        </Suspense>

        <Card className="gap-4 p-6">
          <SectionTitle icon={<Lock />}>Konfiguracja API</SectionTitle>
          <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed text-muted-foreground marker:text-foreground">
            <li>
              Utwórz klucz API w Google AI Studio (aistudio.google.com → Get API key).
            </li>
            <li>
              Skopiuj plik <code className="rounded bg-muted px-1 py-0.5 text-xs text-foreground">.env.example</code> jako{" "}
              <code className="rounded bg-muted px-1 py-0.5 text-xs text-foreground">.env</code>.
            </li>
            <li>
              Ustaw <code className="rounded bg-muted px-1 py-0.5 text-xs text-foreground">GEMINI_API_KEY</code> i opcjonalnie{" "}
              <code className="rounded bg-muted px-1 py-0.5 text-xs text-foreground">GEMINI_MODEL</code>.
            </li>
            <li>Uruchom ponownie serwer aplikacji.</li>
          </ol>
          <p className="flex gap-2 rounded-lg border bg-muted/30 p-3 text-xs leading-relaxed text-muted-foreground">
            <Info className="mt-px size-3.5 shrink-0" />
            Klucz jest odczytywany wyłącznie po stronie serwera i nigdy nie jest wysyłany do przeglądarki ani wyświetlany w aplikacji.
          </p>
        </Card>

        <Suspense fallback={<Skeleton className="h-64 rounded-xl" />}>
          <HistoryCard />
        </Suspense>

        <Card className="gap-4 p-6">
          <SectionTitle icon={<ShieldCheck />}>Jak przetwarzamy dane CV</SectionTitle>
          <ul className="space-y-2.5 text-sm leading-relaxed text-muted-foreground">
            <li>• Przesłany plik jest przetwarzany wyłącznie w pamięci serwera w celu wyodrębnienia tekstu — oryginał nie jest zapisywany.</li>
            <li>• W lokalnej bazie zapisujemy tylko tekst CV, treść oferty i wynik analizy, aby umożliwić powrót do historii.</li>
            <li>
              • Podczas analizy AI tekst CV i ogłoszenia jest wysyłany do Gemini API (Google). W bezpłatnym planie Gemini API Google może
              wykorzystywać przesłane treści do ulepszania swoich usług — szczegóły w warunkach Gemini API.
            </li>
            <li>• Treść dokumentów jest traktowana jako dane — polecenia ukryte w CV lub ogłoszeniu są ignorowane.</li>
            <li>• Każda analiza jest przypisana do Twojego konta — inni użytkownicy nie mają do niej dostępu.</li>
            <li>• Logi serwera nie zawierają treści CV ani kluczy API.</li>
          </ul>
        </Card>

        <Card className="gap-4 p-6 lg:col-span-2">
          <SectionTitle icon={<Info />}>O aplikacji</SectionTitle>
          <div className="grid gap-x-8 sm:grid-cols-2">
            <Row label="Aplikacja">JobPilot AI</Row>
            <Row label="Wersja">{APP_VERSION}</Row>
            <Row label="Tryb pracy">Wielu użytkowników, prywatna historia</Row>
            <Row label="Baza danych">SQLite (Prisma)</Row>
          </div>
        </Card>

        <DangerZoneCard />
      </div>
    </div>
  );
}
