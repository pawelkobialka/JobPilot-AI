import {
  BadgeCheck,
  BookOpen,
  Briefcase,
  CircleHelp,
  FileSearch,
  FlaskConical,
  GraduationCap,
  Info,
  KeyRound,
  Lightbulb,
  Mail,
  SearchX,
  ThumbsUp,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { PriorityBadge } from "@/components/shared/badges";
import { SectionTitle } from "@/components/shared/page-header";
import { ScoreRing } from "@/components/shared/score-ring";
import { PRIORITIES } from "@/lib/analysis-schema";
import { scoreLabel, scoreTone } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { AnalysisDetails } from "@/server/repositories/analyses";
import { ApplicationMessage } from "./application-message";

function Section({ icon, title, children, className, aside }: { icon: React.ReactNode; title: string; children: React.ReactNode; className?: string; aside?: React.ReactNode }) {
  return (
    <Card className={cn("gap-4 p-5 sm:p-6", className)}>
      <SectionTitle icon={icon} aside={aside}>
        {title}
      </SectionTitle>
      {children}
    </Card>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="text-sm text-muted-foreground">{children}</p>;
}

function Chips({ items, tone }: { items: string[]; tone: "success" | "danger" | "brand" }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {items.map((s) => (
        <li
          key={s}
          className={cn(
            "rounded-lg px-2.5 py-1 text-[13px] font-medium ring-1 ring-inset",
            tone === "success" && "bg-success-soft text-success ring-success/15",
            tone === "danger" && "bg-danger-soft text-danger ring-danger/15",
            tone === "brand" && "bg-brand-soft text-primary ring-primary/15",
          )}
        >
          {s}
        </li>
      ))}
    </ul>
  );
}

const TONE_TEXT = { high: "text-success", medium: "text-warning", low: "text-danger" } as const;

export function AnalysisView({ analysis }: { analysis: AnalysisDetails }) {
  const r = analysis.result;
  const tone = scoreTone(r.matchScore);
  const improvements = [...r.improvements].sort((a, b) => PRIORITIES.indexOf(a.priority) - PRIORITIES.indexOf(b.priority));

  return (
    <div className="space-y-6">
      {analysis.mode === "demo" && (
        <div className="flex gap-3 rounded-xl border border-warning/25 bg-warning-soft p-4 text-sm">
          <FlaskConical className="mt-0.5 size-5 shrink-0 text-warning" />
          <div>
            <p className="font-medium">Przykładowa analiza (tryb demo)</p>
            <p className="mt-0.5 text-muted-foreground">
              Ten wynik został przygotowany wcześniej jako przykład działania aplikacji i nie został wygenerowany przez model AI. Dotyczy
              fikcyjnego CV i fikcyjnej oferty.
            </p>
          </div>
        </div>
      )}

      <Card className="gap-0 p-6 sm:p-8">
        <div className="flex flex-col items-center gap-8 md:flex-row md:items-start">
          <div className="flex flex-col items-center gap-3">
            <ScoreRing score={r.matchScore} />
            <span className={cn("text-sm font-semibold", TONE_TEXT[tone])}>{scoreLabel(r.matchScore)}</span>
          </div>
          <div className="min-w-0 flex-1 space-y-4">
            <div>
              <h2 className="text-lg font-semibold tracking-tight">Podsumowanie</h2>
              <p className="mt-2 text-[15px] leading-relaxed text-pretty">{r.summary}</p>
            </div>
            {r.scoreExplanation && (
              <div>
                <h3 className="text-sm font-semibold">Dlaczego taka ocena?</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-pretty text-muted-foreground">{r.scoreExplanation}</p>
              </div>
            )}
            <div className="grid grid-cols-3 gap-3 pt-1">
              {[
                { label: "zgodnych umiejętności", value: r.matchedSkills.length },
                { label: "brakujących elementów", value: r.missingSkills.length },
                { label: "sugestii poprawy", value: r.improvements.length },
              ].map((s) => (
                <div key={s.label} className="rounded-xl bg-muted/60 px-3 py-2.5">
                  <div className="text-xl font-semibold tabular-nums">{s.value}</div>
                  <div className="text-xs text-muted-foreground">{s.label}</div>
                </div>
              ))}
            </div>
            <p className="flex items-start gap-2 rounded-lg border bg-muted/30 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
              <Info className="mt-px size-3.5 shrink-0" />
              Ocena jest szacunkiem zgodności CV z treścią ogłoszenia (umiejętności, doświadczenie, wykształcenie, wymagane kwalifikacje i
              słowa kluczowe). Nie jest prawdopodobieństwem zatrudnienia ani decyzją rekrutacyjną.
            </p>
          </div>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Section icon={<ThumbsUp />} title="Twoje mocne strony">
          {r.strengths.length ? (
            <ul className="space-y-2.5">
              {r.strengths.map((s) => (
                <li key={s} className="flex gap-2.5 text-sm leading-relaxed">
                  <BadgeCheck className="mt-0.5 size-4 shrink-0 text-success" />
                  {s}
                </li>
              ))}
            </ul>
          ) : (
            <Empty>Analiza nie wskazała wyraźnych mocnych stron w kontekście tej oferty.</Empty>
          )}
        </Section>

        <div className="grid gap-6">
          <Section icon={<BadgeCheck />} title="Umiejętności zgodne z ofertą">
            {r.matchedSkills.length ? <Chips items={r.matchedSkills} tone="success" /> : <Empty>CV nie potwierdza wymagań z oferty.</Empty>}
          </Section>
          <Section icon={<SearchX />} title="Brakujące informacje i umiejętności">
            <p className="-mt-1 text-xs text-muted-foreground">
              Elementy wymagane w ofercie, których Twoje CV nie wykazuje. Nie oznacza to, że ich nie masz — jeśli je posiadasz, opisz je w CV.
            </p>
            {r.missingSkills.length ? <Chips items={r.missingSkills} tone="danger" /> : <Empty>Nie wykryto istotnych braków.</Empty>}
          </Section>
        </div>

        <Section icon={<Briefcase />} title="Analiza doświadczenia">
          <p className="text-sm leading-relaxed text-pretty">{r.experienceAnalysis}</p>
        </Section>
        <Section icon={<GraduationCap />} title="Analiza wykształcenia">
          <p className="text-sm leading-relaxed text-pretty">{r.educationAnalysis}</p>
        </Section>
      </div>

      <Section icon={<Lightbulb />} title="Sugestie poprawy CV">
        {improvements.length ? (
          <ol className="grid gap-3 md:grid-cols-2">
            {improvements.map((imp, i) => (
              <li key={i} className="flex flex-col gap-2.5 rounded-xl border bg-muted/20 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{imp.section}</span>
                  <PriorityBadge priority={imp.priority} />
                </div>
                <p className="text-sm">
                  <span className="font-medium">Problem: </span>
                  <span className="text-muted-foreground">{imp.problem}</span>
                </p>
                <p className="text-sm leading-relaxed">
                  <span className="font-medium">Sugestia: </span>
                  {imp.suggestion}
                </p>
              </li>
            ))}
          </ol>
        ) : (
          <Empty>Brak sugestii poprawy.</Empty>
        )}
        <p className="text-xs text-muted-foreground">
          Wprowadzaj tylko zmiany zgodne z prawdą. JobPilot AI nie zaleca dopisywania doświadczenia ani umiejętności, których nie posiadasz.
        </p>
      </Section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Section icon={<KeyRound />} title="Słowa kluczowe">
          <p className="-mt-1 text-xs text-muted-foreground">Użyj ich w CV tylko wtedy, gdy odpowiadają Twojemu rzeczywistemu doświadczeniu.</p>
          {r.recommendedKeywords.length ? <Chips items={r.recommendedKeywords} tone="brand" /> : <Empty>Brak rekomendacji.</Empty>}
        </Section>
        <Section icon={<CircleHelp />} title="Pytania przygotowujące do rozmowy">
          {r.interviewQuestions.length ? (
            <ol className="space-y-2.5">
              {r.interviewQuestions.map((q, i) => (
                <li key={q} className="flex gap-3 text-sm leading-relaxed">
                  <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-md bg-brand-soft text-[11px] font-semibold text-primary tabular-nums">
                    {i + 1}
                  </span>
                  {q}
                </li>
              ))}
            </ol>
          ) : (
            <Empty>Brak pytań.</Empty>
          )}
        </Section>
      </div>

      <Section icon={<Mail />} title="Wiadomość do rekrutera">
        <p className="-mt-1 text-xs text-muted-foreground">Możesz edytować treść przed skopiowaniem. Zmiany możesz zapisać w historii.</p>
        <ApplicationMessage analysisId={analysis.id} initialMessage={r.applicationMessage} />
      </Section>

      <Section icon={<FileSearch />} title="Dane wejściowe">
        <div className="grid gap-4 lg:grid-cols-2">
          <details className="group rounded-xl border">
            <summary className="flex cursor-pointer items-center gap-2 px-4 py-3 text-sm font-medium">
              <BookOpen className="size-4 text-muted-foreground" />
              Tekst CV {analysis.cvFileName && <span className="truncate font-normal text-muted-foreground">({analysis.cvFileName})</span>}
            </summary>
            <pre className="max-h-96 overflow-auto border-t px-4 py-3 font-sans text-[13px] leading-relaxed whitespace-pre-wrap">{analysis.cvText}</pre>
          </details>
          <details className="group rounded-xl border">
            <summary className="flex cursor-pointer items-center gap-2 px-4 py-3 text-sm font-medium">
              <Briefcase className="size-4 text-muted-foreground" />
              Treść ogłoszenia
            </summary>
            <pre className="max-h-96 overflow-auto border-t px-4 py-3 font-sans text-[13px] leading-relaxed whitespace-pre-wrap">
              {analysis.jobDescription}
            </pre>
          </details>
        </div>
      </Section>
    </div>
  );
}
