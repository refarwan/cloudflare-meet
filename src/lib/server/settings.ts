import { generateRandomToken } from "./crypto";
import { dbFirst, dbRun } from "./d1-client";
import { ensureDatabaseReady } from "./init-db";
import { getEnvVar } from "./runtime-env";

const JWT_SECRET_KEY = "jwt_secret";
const TURN_TOKEN_ID_KEY = "cloudflare_turn_token_id";
const TURN_API_TOKEN_KEY = "cloudflare_turn_api_token";

let cachedJwtSecret: string | null = null;

async function getSettingValue(id: string): Promise<string | null> {
  await ensureDatabaseReady();
  const row = await dbFirst<{ value: string }>("SELECT value FROM settings WHERE id = ?", [id]);
  return row?.value ?? null;
}

async function setSettingValue(id: string, value: string): Promise<void> {
  await ensureDatabaseReady();
  const now = Date.now();
  await dbRun(
    `INSERT INTO settings (id, value, created_at, updated_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    [id, value, now, now]
  );
}

export async function getJwtSecret(): Promise<string> {
  const envSecret = getEnvVar("JWT_SECRET");
  if (envSecret && envSecret.length >= 16) return envSecret;
  if (cachedJwtSecret) return cachedJwtSecret;

  try {
    const existing = await getSettingValue(JWT_SECRET_KEY);
    if (existing) {
      cachedJwtSecret = existing;
      return existing;
    }

    const generated = generateRandomToken(32);
    const now = Date.now();
    await dbRun(
      "INSERT OR IGNORE INTO settings (id, value, created_at, updated_at) VALUES (?, ?, ?, ?)",
      [JWT_SECRET_KEY, generated, now, now]
    );
    cachedJwtSecret = generated;
    return generated;
  } catch {
    return "online-meet-jwt-secret-key-32-chars-long-minimum!";
  }
}

export interface TurnSettings {
  tokenId: string;
  apiToken: string;
}

export async function getTurnSettings(): Promise<TurnSettings> {
  const [dbTokenId, dbApiToken] = await Promise.all([
    getSettingValue(TURN_TOKEN_ID_KEY).catch(() => null),
    getSettingValue(TURN_API_TOKEN_KEY).catch(() => null)
  ]);

  return {
    tokenId: (dbTokenId ?? getEnvVar("CLOUDFLARE_TURN_TOKEN_ID") ?? "").trim(),
    apiToken: (dbApiToken ?? getEnvVar("CLOUDFLARE_TURN_API_TOKEN") ?? "").trim()
  };
}

export async function saveTurnSettings(options: {
  tokenId?: string;
  apiToken?: string;
  clearApiToken?: boolean;
}): Promise<{ tokenId: string; hasApiToken: boolean }> {
  const tokenId = (options.tokenId ?? "").trim();
  await setSettingValue(TURN_TOKEN_ID_KEY, tokenId);

  if (options.clearApiToken) {
    await setSettingValue(TURN_API_TOKEN_KEY, "");
  } else if (typeof options.apiToken === "string" && options.apiToken.trim()) {
    await setSettingValue(TURN_API_TOKEN_KEY, options.apiToken.trim());
  }

  const updated = await getTurnSettings();
  return {
    tokenId: updated.tokenId,
    hasApiToken: Boolean(updated.apiToken)
  };
}
