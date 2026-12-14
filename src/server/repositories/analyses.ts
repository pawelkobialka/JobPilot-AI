import "server-only";
import { analysisResultSchema, type AnalysisResult } from "@/lib/analysis-schema";
import { AppError } from "@/lib/errors";
import { prisma } from "@/server/db";

/**
 * Warstwa dostępu do danych. KAŻDA funkcja wymaga `userId` pochodzącego z sesji serwerowej
 * i filtruje po nim zapytania — rekordy innych użytkowników oraz stare rekordy bez właściciela
 * (userId = NULL) są nieosiągalne. Brak rekordu i cudzy rekord dają ten sam wynik (NOT_FOUND),
 * aby nie ujawniać istnienia cudzych danych.
 */

export type AnalysisListItem = {
  id: string;
  jobTitle: string;
  company: string | null;
  matchScore: number;
  mode: string;
  createdAt: Date;
};

export type AnalysisDetails = AnalysisListItem & {
  model: string | null;
  cvFileName: string | null;
  cvText: string;
  jobDescription: string;
  result: AnalysisResult;
};

function assertUserId(userId: string): void {
  // Ochrona przed przypadkowym wywołaniem bez użytkownika (np. undefined), które zdjęłoby filtr.
  if (typeof userId !== "string" || userId.length === 0) throw new AppError("UNAUTHORIZED");
}

async function db<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (err instanceof AppError) throw err;
    console.error(`[db] ${err instanceof Error ? err.name + ": " + err.message.split("\n")[0] : "unknown"}`);
    throw new AppError("DB_ERROR");
  }
}

const listSelect = {
  id: true,
  matchScore: true,
  mode: true,
  createdAt: true,
  jobOffer: { select: { title: true, company: true } },
} as const;

type ListRow = { id: string; matchScore: number; mode: string; createdAt: Date; jobOffer: { title: string; company: string | null } };
const toListItem = (r: ListRow): AnalysisListItem => ({
  id: r.id,
  jobTitle: r.jobOffer.title,
  company: r.jobOffer.company,
  matchScore: r.matchScore,
  mode: r.mode,
  createdAt: r.createdAt,
});

export async function listAnalyses(userId: string, limit?: number): Promise<AnalysisListItem[]> {
  assertUserId(userId);
  return db(async () => {
    const rows = await prisma.analysis.findMany({
      where: { userId },
      select: listSelect,
      orderBy: { createdAt: "desc" },
      take: limit,
    });
    return rows.map(toListItem);
  });
}

export async function getDashboardStats(userId: string) {
  assertUserId(userId);
  return db(async () => {
    const [agg, offers] = await Promise.all([
      prisma.analysis.aggregate({ where: { userId }, _count: { _all: true }, _avg: { matchScore: true } }),
      prisma.jobOffer.count({ where: { userId } }),
    ]);
    return {
      totalAnalyses: agg._count._all,
      averageScore: agg._avg.matchScore === null ? null : Math.round(agg._avg.matchScore),
      savedOffers: offers,
    };
  });
}

export async function getAnalysis(userId: string, id: string): Promise<AnalysisDetails | null> {
  assertUserId(userId);
  return db(async () => {
    const row = await prisma.analysis.findFirst({
      where: { id, userId },
      include: { jobOffer: true, cv: true },
    });
    if (!row) return null;
    let result: AnalysisResult;
    try {
      result = analysisResultSchema.parse(JSON.parse(row.result));
    } catch {
      throw new AppError("DB_ERROR", "Zapisany wynik analizy jest uszkodzony i nie może zostać wyświetlony.");
    }
    return {
      ...toListItem(row),
      model: row.model,
      cvFileName: row.cv.fileName,
      cvText: row.cv.text,
      jobDescription: row.jobOffer.description,
      result,
    };
  });
}

export async function createAnalysis(
  userId: string,
  input: {
    cvText: string;
    cvFileName?: string | null;
    jobTitle: string;
    companyName?: string;
    jobDescription: string;
    mode: "ai" | "demo";
    model?: string | null;
    result: AnalysisResult;
  },
): Promise<{ id: string }> {
  assertUserId(userId);
  return db(() =>
    prisma.analysis.create({
      data: {
        user: { connect: { id: userId } },
        mode: input.mode,
        model: input.model ?? null,
        matchScore: input.result.matchScore,
        summary: input.result.summary,
        result: JSON.stringify(input.result),
        cv: { create: { user: { connect: { id: userId } }, text: input.cvText, fileName: input.cvFileName ?? null } },
        jobOffer: {
          create: { user: { connect: { id: userId } }, title: input.jobTitle, company: input.companyName ?? null, description: input.jobDescription },
        },
      },
      select: { id: true },
    }),
  );
}

export async function updateApplicationMessage(userId: string, id: string, applicationMessage: string): Promise<void> {
  assertUserId(userId);
  await db(async () => {
    const row = await prisma.analysis.findFirst({ where: { id, userId }, select: { result: true } });
    if (!row) throw new AppError("NOT_FOUND");
    const result = analysisResultSchema.parse(JSON.parse(row.result));
    // updateMany z warunkiem userId — zapis nie może trafić w cudzy rekord nawet przy wyścigu.
    const { count } = await prisma.analysis.updateMany({
      where: { id, userId },
      data: { result: JSON.stringify({ ...result, applicationMessage }) },
    });
    if (count === 0) throw new AppError("NOT_FOUND");
  });
}

/** Usuwa analizę wraz z powiązanym tekstem CV i ofertą (jeśli nie są używane przez inne analizy). */
export async function deleteAnalysis(userId: string, id: string): Promise<void> {
  assertUserId(userId);
  await db(async () => {
    await prisma.$transaction(async (tx) => {
      const row = await tx.analysis.findFirst({ where: { id, userId }, select: { cvId: true, jobOfferId: true } });
      if (!row) throw new AppError("NOT_FOUND");
      await tx.analysis.deleteMany({ where: { id, userId } });
      await tx.cvDocument.deleteMany({ where: { id: row.cvId, userId, analyses: { none: {} } } });
      await tx.jobOffer.deleteMany({ where: { id: row.jobOfferId, userId, analyses: { none: {} } } });
    });
  });
}

/** Czyści historię WYŁĄCZNIE wskazanego użytkownika. */
export async function clearHistory(userId: string): Promise<number> {
  assertUserId(userId);
  return db(async () => {
    const [deleted] = await prisma.$transaction([
      prisma.analysis.deleteMany({ where: { userId } }),
      prisma.cvDocument.deleteMany({ where: { userId } }),
      prisma.jobOffer.deleteMany({ where: { userId } }),
    ]);
    return deleted.count;
  });
}
