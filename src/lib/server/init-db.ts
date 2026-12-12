import { hashPassword } from "./crypto";
import { dbFirst, dbRun } from "./d1-client";
import { D1_SCHEMA_STATEMENTS } from "./d1-schema";

let initPromise: Promise<boolean> | null = null;

export async function seedDefaultAdmin(): Promise<void> {
  const existing = await dbFirst<{ id: string }>("SELECT id FROM users WHERE username = ?", [
    "admin"
  ]);
  if (existing) return;

  const now = Date.now();
  const hashed = await hashPassword("admin123");
  await dbRun(
    `INSERT OR IGNORE INTO users (id, username, password, name, role, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [crypto.randomUUID(), "admin", hashed, "Administrator", "admin", now, now]
  );
}

export async function ensureDatabaseReady(): Promise<boolean> {
  if (!initPromise) {
    initPromise = (async () => {
      for (const stmt of D1_SCHEMA_STATEMENTS) {
        await dbRun(stmt);
      }
      await seedDefaultAdmin();
      return true;
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }

  return initPromise;
}
