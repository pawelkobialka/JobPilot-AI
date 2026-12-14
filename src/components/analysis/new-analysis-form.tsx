"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { AlertCircle, ArrowRight, ChevronDown, FileText, FlaskConical, KeyRound, Loader2, Sparkles, Wand2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { ApiClientError, apiFetch } from "@/lib/api-client";
import { DEMO_CV, DEMO_OFFERS } from "@/lib/demo-data";
import { cn } from "@/lib/utils";
import { CV_MAX_CHARS, JOB_MAX_CHARS, analysisInputSchema } from "@/lib/validation";
import { AnalysisProgress } from "./analysis-progress";
import { CvDropzone } from "./cv-dropzone";

const formSchema = analysisInputSchema.pick({ cvText: true, jobTitle: true, companyName: true, jobDescription: true });
type FormInput = z.input<typeof formSchema>;
type FormOutput = z.output<typeof formSchema>;
type Field = keyof FormInput;

function FieldError({ message, id }: { message?: string; id: string }) {
  if (!message) return null;
  return (
    <p id={id} className="flex items-center gap-1.5 text-xs font-medium text-danger" role="alert">
      <AlertCircle className="size-3.5" />
      {message}
    </p>
  );
}

function Counter({ value, max }: { value: number; max: number }) {
  return (
    <span className={cn("text-xs tabular-nums text-muted-foreground", value > max && "font-medium text-danger")}>
      {value.toLocaleString("pl-PL")} / {max.toLocaleString("pl-PL")}
    </span>
  );
}

export function NewAnalysisForm({
  aiConfigured,
  model,
  initialMode,
}: {
  aiConfigured: boolean;
  model: string;
  initialMode: "ai" | "demo";
}) {
  const router = useRouter();
  const [mode, setMode] = useState<"ai" | "demo">(initialMode);
  const [cvFileName, setCvFileName] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [demoOfferId, setDemoOfferId] = useState(DEMO_OFFERS[0].id);
  const [demoSubmitting, setDemoSubmitting] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const form = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(formSchema),
    defaultValues: { cvText: "", jobTitle: "", companyName: "", jobDescription: "" },
    mode: "onTouched",
  });
  const { register, handleSubmit, setValue, control, formState, setError } = form;
  const cvLength = useWatch({ control, name: "cvText" }).length;
  const jobLength = useWatch({ control, name: "jobDescription" }).length;

  async function onSubmit(values: FormOutput) {
    setSubmitError(null);
    setRunning(true);
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const { id } = await apiFetch<{ id: string }>("/api/analyses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, cvFileName, mode: "ai" }),
        signal: controller.signal,
        timeoutMs: 220_000, // dłużej niż limit serwera (maxDuration 210 s), aby dotarł komunikat z serwera
      });
      toast.success("Analiza gotowa");
      router.push(`/analysis/${id}`);
    } catch (err) {
      setRunning(false);
      if (err instanceof ApiClientError) {
        if (err.code === "ABORTED") {
          toast.info("Analiza została anulowana.");
          return;
        }
        if (err.details) {
          for (const [key, message] of Object.entries(err.details)) {
            if (key in formSchema.shape) setError(key as Field, { message });
          }
        }
        setSubmitError(err.message);
      } else {
        setSubmitError("Wystąpił nieoczekiwany błąd. Spróbuj ponownie.");
      }
    }
  }

  async function runDemo() {
    setDemoSubmitting(true);
    try {
      const { id } = await apiFetch<{ id: string }>("/api/analyses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "demo", demoOfferId }),
      });
      router.push(`/analysis/${id}`);
    } catch (err) {
      setDemoSubmitting(false);
      toast.error(err instanceof ApiClientError ? err.message : "Nie udało się utworzyć przykładowej analizy.");
    }
  }

  function fillSampleOffer(id: string) {
    const offer = DEMO_OFFERS.find((o) => o.id === id);
    if (!offer) return;
    setValue("jobTitle", offer.title, { shouldValidate: true });
    setValue("companyName", offer.company, { shouldValidate: true });
    setValue("jobDescription", offer.description, { shouldValidate: true });
  }

  const selectedOffer = DEMO_OFFERS.find((o) => o.id === demoOfferId) ?? DEMO_OFFERS[0];

  return (
    <>
      {running && <AnalysisProgress onCancel={() => abortRef.current?.abort()} />}
      <Tabs value={mode} onValueChange={(v) => setMode(v as "ai" | "demo")} className="gap-6">
        <TabsList className="h-10 self-start">
          <TabsTrigger value="ai" className="px-4">
            <Sparkles /> Analiza AI
          </TabsTrigger>
          <TabsTrigger value="demo" className="px-4">
            <FlaskConical /> Tryb demo
          </TabsTrigger>
        </TabsList>

        <TabsContent value="ai">
          {!aiConfigured && (
            <div className="mb-6 flex flex-col gap-3 rounded-xl border border-warning/25 bg-warning-soft p-4 sm:flex-row sm:items-center">
              <KeyRound className="size-5 shrink-0 text-warning" />
              <div className="flex-1 text-sm">
                <p className="font-medium">Usługa AI nie jest skonfigurowana</p>
                <p className="mt-0.5 text-muted-foreground">
                  Dodaj klucz <code className="rounded bg-card px-1 py-0.5 text-xs">GEMINI_API_KEY</code> w pliku{" "}
                  <code className="rounded bg-card px-1 py-0.5 text-xs">.env</code> i uruchom ponownie serwer. Do tego czasu możesz
                  obejrzeć przykładową analizę w trybie demo.
                </p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" asChild>
                  <Link href="/settings">Ustawienia</Link>
                </Button>
                <Button onClick={() => setMode("demo")}>Tryb demo</Button>
              </div>
            </div>
          )}

          <form onSubmit={(e) => void handleSubmit(onSubmit)(e)} noValidate className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base font-semibold">
                    <FileText className="size-4 text-primary" /> Twoje CV
                  </CardTitle>
                  <CardDescription>Prześlij plik lub wklej treść. Wyodrębniony tekst możesz poprawić przed analizą.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <CvDropzone
                    disabled={running}
                    onExtracted={({ text, fileName }) => {
                      setValue("cvText", text, { shouldValidate: true, shouldDirty: true });
                      setCvFileName(fileName);
                    }}
                  />
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <Label htmlFor="cvText">Treść CV</Label>
                      <Button
                        type="button"
                        variant="link"
                        size="xs"
                        className="h-auto px-0"
                        onClick={() => {
                          setValue("cvText", DEMO_CV.text, { shouldValidate: true });
                          setCvFileName(null);
                        }}
                      >
                        <Wand2 /> Wstaw przykładowe CV
                      </Button>
                    </div>
                    <Textarea
                      id="cvText"
                      rows={14}
                      placeholder="Wklej tutaj treść swojego CV albo prześlij plik powyżej…"
                      className="max-h-[480px] min-h-56 resize-y font-mono text-[13px] leading-relaxed"
                      aria-invalid={!!formState.errors.cvText}
                      aria-describedby="cvText-error"
                      {...register("cvText")}
                    />
                    <div className="flex items-start justify-between gap-2">
                      <FieldError id="cvText-error" message={formState.errors.cvText?.message} />
                      <span className="ml-auto">
                        <Counter value={cvLength} max={CV_MAX_CHARS} />
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base font-semibold">
                    <Sparkles className="size-4 text-primary" /> Oferta pracy
                  </CardTitle>
                  <CardDescription>Wklej pełną treść ogłoszenia — im więcej szczegółów, tym trafniejsza analiza.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="jobTitle">Stanowisko</Label>
                      <Input
                        id="jobTitle"
                        placeholder="np. Frontend Developer"
                        aria-invalid={!!formState.errors.jobTitle}
                        aria-describedby="jobTitle-error"
                        {...register("jobTitle")}
                      />
                      <FieldError id="jobTitle-error" message={formState.errors.jobTitle?.message} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="companyName">
                        Firma <span className="font-normal text-muted-foreground">(opcjonalnie)</span>
                      </Label>
                      <Input
                        id="companyName"
                        placeholder="np. Acme sp. z o.o."
                        aria-invalid={!!formState.errors.companyName}
                        aria-describedby="companyName-error"
                        {...register("companyName")}
                      />
                      <FieldError id="companyName-error" message={formState.errors.companyName?.message} />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <Label htmlFor="jobDescription">Treść ogłoszenia</Label>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button type="button" variant="link" size="xs" className="h-auto px-0">
                            <Wand2 /> Wstaw przykładową ofertę <ChevronDown />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          {DEMO_OFFERS.map((o) => (
                            <DropdownMenuItem key={o.id} onSelect={() => fillSampleOffer(o.id)}>
                              {o.title}
                            </DropdownMenuItem>
                          ))}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                    <Textarea
                      id="jobDescription"
                      rows={14}
                      placeholder="Wklej tutaj treść ogłoszenia: obowiązki, wymagania, mile widziane…"
                      className="max-h-[480px] min-h-56 resize-y text-[13px] leading-relaxed"
                      aria-invalid={!!formState.errors.jobDescription}
                      aria-describedby="jobDescription-error"
                      {...register("jobDescription")}
                    />
                    <div className="flex items-start justify-between gap-2">
                      <FieldError id="jobDescription-error" message={formState.errors.jobDescription?.message} />
                      <span className="ml-auto">
                        <Counter value={jobLength} max={JOB_MAX_CHARS} />
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {submitError && (
              <div className="flex items-start gap-3 rounded-xl border border-danger/20 bg-danger-soft p-4 text-sm" role="alert">
                <AlertCircle className="mt-0.5 size-4 shrink-0 text-danger" />
                <div>
                  <p className="font-medium text-danger">Nie udało się wykonać analizy</p>
                  <p className="mt-0.5 text-foreground/80">{submitError}</p>
                </div>
              </div>
            )}

            <div className="flex flex-col-reverse items-stretch gap-3 rounded-xl border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-muted-foreground">
                {aiConfigured ? (
                  <>
                    Model: <span className="font-medium text-foreground">{model}</span> · Analiza trwa zwykle 30–90 sekund. Treść CV jest
                    wysyłana do Gemini API (Google) wyłącznie w celu analizy.
                  </>
                ) : (
                  "Analiza AI będzie dostępna po skonfigurowaniu klucza API."
                )}
              </p>
              <Button type="submit" size="lg" className="h-10 px-5" disabled={!aiConfigured || running}>
                {running ? <Loader2 className="animate-spin" /> : <Sparkles />}
                Analizuj dopasowanie
              </Button>
            </div>
          </form>
        </TabsContent>

        <TabsContent value="demo" className="space-y-6">
          <div className="flex gap-3 rounded-xl border border-warning/25 bg-warning-soft p-4 text-sm">
            <FlaskConical className="mt-0.5 size-5 shrink-0 text-warning" />
            <div>
              <p className="font-medium">To jest tryb demonstracyjny</p>
              <p className="mt-0.5 text-muted-foreground">
                Wyniki w trybie demo zostały przygotowane wcześniej jako przykład i <strong>nie są generowane przez model AI</strong>.
                Dotyczą wyłącznie poniższego, fikcyjnego CV i wybranej oferty. Zapisana analiza będzie oznaczona etykietą „Demo”.
              </p>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base font-semibold">Przykładowe CV</CardTitle>
                <CardDescription>Fikcyjna kandydatka: Anna Nowicka, Frontend Developer</CardDescription>
              </CardHeader>
              <CardContent>
                <pre className="max-h-[420px] overflow-auto rounded-lg border bg-muted/40 p-4 font-sans text-[13px] leading-relaxed whitespace-pre-wrap">
                  {DEMO_CV.text}
                </pre>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base font-semibold">Wybierz przykładową ofertę</CardTitle>
                <CardDescription>Każda oferta pokazuje inny poziom dopasowania.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div role="radiogroup" aria-label="Przykładowe oferty" className="grid gap-2">
                  {DEMO_OFFERS.map((o) => {
                    const checked = o.id === demoOfferId;
                    return (
                      <button
                        key={o.id}
                        type="button"
                        role="radio"
                        aria-checked={checked}
                        onClick={() => setDemoOfferId(o.id)}
                        className={cn(
                          "flex items-center gap-3 rounded-xl border p-3.5 text-left transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                          checked ? "border-primary bg-brand-soft" : "hover:bg-muted/60",
                        )}
                      >
                        <span
                          className={cn(
                            "inline-flex size-4 shrink-0 items-center justify-center rounded-full border",
                            checked && "border-primary",
                          )}
                        >
                          {checked && <span className="size-2 rounded-full bg-primary" />}
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-medium">{o.title}</span>
                          <span className="block text-xs text-muted-foreground">{o.company} (firma fikcyjna)</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
                <pre className="max-h-[230px] overflow-auto rounded-lg border bg-muted/40 p-4 font-sans text-[13px] leading-relaxed whitespace-pre-wrap">
                  {selectedOffer.description}
                </pre>
              </CardContent>
            </Card>
          </div>

          <div className="flex flex-col-reverse items-stretch gap-3 rounded-xl border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-muted-foreground">
              Chcesz przeanalizować własne CV? Przejdź do zakładki „Analiza AI”
              {aiConfigured ? "." : " po dodaniu klucza API."}
            </p>
            <Button size="lg" className="h-10 px-5" onClick={runDemo} disabled={demoSubmitting}>
              {demoSubmitting ? <Loader2 className="animate-spin" /> : <ArrowRight />}
              Pokaż przykładową analizę
            </Button>
          </div>
        </TabsContent>
      </Tabs>
    </>
  );
}
