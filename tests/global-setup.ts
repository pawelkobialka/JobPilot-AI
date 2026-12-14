import { execSync } from "node:child_process";
import { rmSync } from "node:fs";

/** Świeża baza testowa przed każdym uruchomieniem testów (migracje jak w produkcji). */
export default function setup() {
  for (const suffix of ["", "-journal", "-wal", "-shm"]) rmSync(`prisma/test.db${suffix}`, { force: true });
  execSync("npx prisma migrate deploy", {
    env: { ...process.env, DATABASE_URL: "file:./prisma/test.db" },
    stdio: "ignore",
  });
}
