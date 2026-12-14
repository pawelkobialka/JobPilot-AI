import type { PrismaClient } from "@/generated/prisma/client";

/**
 * Rekordy sprzed wprowadzenia kont (userId = NULL) nie są widoczne dla żadnego użytkownika.
 * Można je przypisać WYŁĄCZNIE jawną operacją administratora (skrypt CLI), wskazując konto po adresie e-mail.
 * Celowo brak endpointu HTTP i automatycznego przypisania przy rejestracji.
 */

export async function countLegacyRecords(db: PrismaClient) {
  const [analyses, cvDocuments, jobOffers] = await Promise.all([
    db.analysis.count({ where: { userId: null } }),
    db.cvDocument.count({ where: { userId: null } }),
    db.jobOffer.count({ where: { userId: null } }),
  ]);
  return { analyses, cvDocuments, jobOffers };
}

export async function assignLegacyRecords(db: PrismaClient, email: string) {
  const normalized = email.trim().toLowerCase();
  const user = await db.user.findUnique({ where: { email: normalized }, select: { id: true, email: true } });
  if (!user) throw new Error(`Nie znaleziono konta o adresie ${normalized}. Konto musi istnieć przed przypisaniem danych.`);
  const [analyses, cvDocuments, jobOffers] = await db.$transaction([
    db.analysis.updateMany({ where: { userId: null }, data: { userId: user.id } }),
    db.cvDocument.updateMany({ where: { userId: null }, data: { userId: user.id } }),
    db.jobOffer.updateMany({ where: { userId: null }, data: { userId: user.id } }),
  ]);
  return { user, analyses: analyses.count, cvDocuments: cvDocuments.count, jobOffers: jobOffers.count };
}
