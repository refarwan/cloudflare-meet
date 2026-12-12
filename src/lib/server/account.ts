import { createAccessToken } from "./auth";
import { hashPassword, verifyPassword } from "./crypto";
import { dbFirst, dbRun } from "./d1-client";
import { ensureDatabaseReady } from "./init-db";
import { getJwtSecret } from "./settings";

interface UserRow {
  id: string;
  username: string;
  password: string;
  name: string;
  role: "admin";
  created_at: number;
}

export class AccountUpdateError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

const USERNAME_REGEX = /^[a-z0-9._-]{3,32}$/;

export async function updateAdminAccount(options: {
  userId: string;
  sessionId?: string;
  username?: string;
  name?: string;
  currentPassword: string;
  newPassword?: string;
}): Promise<{ user: AuthUser; accessToken: string }> {
  await ensureDatabaseReady();

  const row = await dbFirst<UserRow>(
    "SELECT id, username, password, name, role, created_at FROM users WHERE id = ?",
    [options.userId]
  );
  if (!row) {
    throw new AccountUpdateError(404, "Akun admin tidak ditemukan.");
  }

  const passwordValid = await verifyPassword(options.currentPassword, row.password);
  if (!passwordValid) {
    throw new AccountUpdateError(400, "Password saat ini salah.");
  }

  const nextUsername = (options.username ?? row.username).trim().toLowerCase();
  if (!USERNAME_REGEX.test(nextUsername)) {
    throw new AccountUpdateError(
      400,
      "Username harus 3–32 karakter (huruf kecil, angka, titik, garis bawah, atau tanda hubung)."
    );
  }

  if (nextUsername !== row.username.toLowerCase()) {
    const taken = await dbFirst<{ id: string }>(
      "SELECT id FROM users WHERE lower(username) = ? AND id != ?",
      [nextUsername, row.id]
    );
    if (taken) {
      throw new AccountUpdateError(409, "Username sudah digunakan.");
    }
  }

  const nextName = (options.name ?? row.name).trim().slice(0, 60) || nextUsername;
  let nextPasswordHash = row.password;
  if (options.newPassword && options.newPassword.length > 0) {
    if (options.newPassword.length < 6) {
      throw new AccountUpdateError(400, "Password baru minimal 6 karakter.");
    }
    nextPasswordHash = await hashPassword(options.newPassword);
  }

  await dbRun(
    "UPDATE users SET username = ?, name = ?, password = ?, updated_at = ? WHERE id = ?",
    [nextUsername, nextName, nextPasswordHash, Date.now(), row.id]
  );

  const user: AuthUser = {
    id: row.id,
    username: nextUsername,
    name: nextName,
    role: row.role,
    createdAt: Number(row.created_at)
  };

  const secret = await getJwtSecret();
  const accessToken = await createAccessToken(user, secret, options.sessionId);
  return { user, accessToken };
}
