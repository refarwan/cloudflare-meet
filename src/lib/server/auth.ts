import { verifyPassword } from "./crypto";
import { dbFirst, dbRun } from "./d1-client";
import { ensureDatabaseReady } from "./init-db";
import { decodeJwt, signJwt, verifyJwt } from "./jwt";
import { getJwtSecret } from "./settings";

export interface JwtAccessTokenPayload {
  sub: string;
  sid?: string;
  username: string;
  name: string;
  role: "admin";
  iat: number;
  exp: number;
}

export interface JwtRefreshTokenPayload {
  sub: string;
  jti: string;
  iat: number;
  exp: number;
}

interface UserRow {
  id: string;
  username: string;
  password: string;
  name: string;
  role: "admin";
  created_at: number;
}

interface RefreshTokenRow {
  id: string;
  user_id: string;
  expires_at: number;
}

const ACCESS_TOKEN_EXP_SECONDS = 15 * 60;
const REFRESH_TOKEN_EXP_MS = 1000 * 60 * 60 * 24 * 30;

export async function createAccessToken(
  user: AuthUser,
  secret: string,
  sid?: string
): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  return signJwt(
    {
      sub: user.id,
      ...(sid ? { sid } : {}),
      username: user.username,
      name: user.name,
      role: user.role,
      iat: now,
      exp: now + ACCESS_TOKEN_EXP_SECONDS
    },
    secret
  );
}

export async function loginAdmin(
  username: string,
  password: string
): Promise<{ user: AuthUser; accessToken: string; refreshToken: string } | null> {
  await ensureDatabaseReady();

  const clean = username.trim().toLowerCase();
  const row = await dbFirst<UserRow>(
    "SELECT id, username, password, name, role, created_at FROM users WHERE lower(username) = ?",
    [clean]
  );
  if (!row) return null;

  const valid = await verifyPassword(password, row.password);
  if (!valid) return null;

  const user: AuthUser = {
    id: row.id,
    username: row.username,
    name: row.name || row.username,
    role: row.role,
    createdAt: Number(row.created_at)
  };

  const secret = await getJwtSecret();
  const now = Math.floor(Date.now() / 1000);
  const jti = `rt-${crypto.randomUUID()}`;
  const expiresAt = Date.now() + REFRESH_TOKEN_EXP_MS;

  const accessToken = await createAccessToken(user, secret, jti);
  const refreshToken = await signJwt(
    { sub: user.id, jti, iat: now, exp: Math.floor(expiresAt / 1000) },
    secret
  );

  await dbRun(
    "INSERT INTO refresh_tokens (id, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)",
    [jti, user.id, expiresAt, Date.now()]
  );

  return { user, accessToken, refreshToken };
}

export async function isSessionActive(sid: string): Promise<boolean> {
  const row = await dbFirst<RefreshTokenRow>(
    "SELECT id, user_id, expires_at FROM refresh_tokens WHERE id = ?",
    [sid]
  );
  return Boolean(row && Date.now() < Number(row.expires_at));
}

export async function refreshAdminToken(
  refreshToken: string
): Promise<{ user: AuthUser; accessToken: string } | null> {
  const secret = await getJwtSecret();
  const decoded = await verifyJwt<JwtRefreshTokenPayload>(refreshToken, secret);
  if (!decoded?.jti || !decoded.sub) return null;

  await ensureDatabaseReady();

  const tokenRecord = await dbFirst<RefreshTokenRow>(
    "SELECT id, user_id, expires_at FROM refresh_tokens WHERE id = ?",
    [decoded.jti]
  );
  if (!tokenRecord || Date.now() >= Number(tokenRecord.expires_at)) {
    if (tokenRecord) {
      await dbRun("DELETE FROM refresh_tokens WHERE id = ?", [decoded.jti]);
    }
    return null;
  }

  const userRow = await dbFirst<UserRow>(
    "SELECT id, username, password, name, role, created_at FROM users WHERE id = ?",
    [tokenRecord.user_id]
  );
  if (!userRow) {
    await dbRun("DELETE FROM refresh_tokens WHERE id = ?", [decoded.jti]);
    return null;
  }

  const user: AuthUser = {
    id: userRow.id,
    username: userRow.username,
    name: userRow.name || userRow.username,
    role: userRow.role,
    createdAt: Number(userRow.created_at)
  };

  const accessToken = await createAccessToken(user, secret, decoded.jti);
  return { user, accessToken };
}

export async function revokeRefreshToken(refreshToken: string): Promise<void> {
  const decoded = decodeJwt<JwtRefreshTokenPayload>(refreshToken);
  if (!decoded?.jti) return;
  await ensureDatabaseReady();
  await dbRun("DELETE FROM refresh_tokens WHERE id = ?", [decoded.jti]);
}
