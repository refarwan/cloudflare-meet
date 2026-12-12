import { json } from "@sveltejs/kit";

import { loginAdmin } from "#lib/server/auth.ts";

import type { RequestHandler } from "./$types";

export const POST: RequestHandler = async ({ request, cookies, url }) => {
  const body = (await request.json().catch(() => ({}))) as {
    username?: string;
    password?: string;
  };
  const username = body.username?.trim() ?? "";
  const password = body.password ?? "";

  if (!username || !password) {
    return json({ message: "Username dan password wajib diisi." }, { status: 400 });
  }

  const result = await loginAdmin(username, password);
  if (!result) {
    return json({ message: "Username atau password salah." }, { status: 401 });
  }

  const isSecure = url.protocol === "https:";
  cookies.set("access_token", result.accessToken, {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: isSecure,
    maxAge: 15 * 60
  });
  cookies.set("refresh_token", result.refreshToken, {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: isSecure,
    maxAge: 60 * 60 * 24 * 30
  });

  return json({ data: { user: result.user } });
};
