import { getDemoOffer, DEMO_CV } from "@/lib/demo-data";
import { AppError } from "@/lib/errors";
import { analysisInputSchema } from "@/lib/validation";
import { errorResponse } from "@/server/http/respond";
import { clearHistory, createAnalysis, listAnalyses } from "@/server/repositories/analyses";
import { analyzeWithAi } from "@/server/services/ai-analysis";
import { requireApiUser } from "@/server/session";

// Musi przekraczać AI_TIMEOUT_MS (180 s), aby serwer zdążył zwrócić komunikat błędu; mieści się w limicie 300 s platform serverless.
export const maxDuration = 210;

/** Lista analiz zalogowanego użytkownika. */
export async function GET(request: Request) {
  try {
    const user = await requireApiUser(request);
    return Response.json({ analyses: await listAnalyses(user.id) });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireApiUser(request);
    let json: unknown;
    try {
      json = await request.json();
    } catch {
      throw new AppError("VALIDATION", "Nieprawidłowy format żądania.");
    }

    // Tryb demo: zawsze używa przykładowego CV i oferty — gotowy wynik dotyczy tylko tych danych.
    const maybeDemo = json as { mode?: unknown; demoOfferId?: unknown };
    if (maybeDemo?.mode === "demo") {
      const offer = getDemoOffer(typeof maybeDemo.demoOfferId === "string" ? maybeDemo.demoOfferId : undefined);
      if (!offer) throw new AppError("VALIDATION", "Wybierz przykładową ofertę pracy.");
      const { id } = await createAnalysis(user.id, {
        cvText: DEMO_CV.text,
        cvFileName: DEMO_CV.fileName,
        jobTitle: offer.title,
        companyName: offer.company,
        jobDescription: offer.description,
        mode: "demo",
        model: null,
        result: offer.result,
      });
      return Response.json({ id }, { status: 201 });
    }

    const input = analysisInputSchema.parse(json);
    const { result, model } = await analyzeWithAi({
      cvText: input.cvText,
      jobTitle: input.jobTitle,
      companyName: input.companyName,
      jobDescription: input.jobDescription,
    });
    const { id } = await createAnalysis(user.id, { ...input, mode: "ai", model, result });
    return Response.json({ id }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}

/** Czyści historię analiz zalogowanego użytkownika (wraz z jego tekstami CV i ofertami). */
export async function DELETE(request: Request) {
  try {
    const user = await requireApiUser(request);
    const deleted = await clearHistory(user.id);
    return Response.json({ deleted });
  } catch (err) {
    return errorResponse(err);
  }
}
