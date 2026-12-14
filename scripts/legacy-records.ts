/**
 * Zarządzanie rekordami sprzed wprowadzenia kont (userId = NULL).
 *
 *   npm run legacy:records                                   — pokaż liczbę nieprzypisanych rekordów
 *   npm run legacy:records -- --assign-to=ja@example.com     — podgląd (bez zmian)
 *   npm run legacy:records -- --assign-to=ja@example.com --confirm   — przypisz w jednej transakcji
 */
import "dotenv/config";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../src/generated/prisma/client";
import { assignLegacyRecords, countLegacyRecords } from "../src/server/legacy";

const args = process.argv.slice(2);
const assignTo = args.find((a) => a.startsWith("--assign-to="))?.split("=")[1];
const confirm = args.includes("--confirm");

const db = new PrismaClient({ adapter: new PrismaBetterSqlite3({ url: process.env.DATABASE_URL ?? "file:./prisma/dev.db" }) });

async function main() {
  const counts = await countLegacyRecords(db);
  console.log("Nieprzypisane rekordy:", counts);
  if (!assignTo) return;
  if (!confirm) {
    console.log(`Podgląd: rekordy zostałyby przypisane do ${assignTo}. Dodaj --confirm, aby wykonać operację.`);
    return;
  }
  const result = await assignLegacyRecords(db, assignTo);
  console.log(`Przypisano do ${result.user.email}:`, {
    analyses: result.analyses,
    cvDocuments: result.cvDocuments,
    jobOffers: result.jobOffers,
  });
}

main()
  .catch((err: unknown) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
