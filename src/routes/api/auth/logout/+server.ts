import { json } from "@sveltejs/kit";

import { revokeRefreshToken } from "#lib/server/auth.ts";

import type { RequestHandler } from "./$types";

export const POST: RequestHandler = async ({ cookies }) => {
  const refreshToken = cookies.get("refresh_token");
  if (refreshToken) {
    await revokeRefreshToken(refreshToken).catch(() => {});
  }

  cookies.delete("access_token", { path: "/" });
  cookies.delete("refresh_token", { path: "/" });
  return json({ ok: true });
};
