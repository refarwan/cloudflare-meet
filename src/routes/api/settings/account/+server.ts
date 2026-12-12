import { json } from "@sveltejs/kit";

import { AccountUpdateError, updateAdminAccount } from "#lib/server/account.ts";
import { decodeJwt } from "#lib/server/jwt.ts";

import type { JwtAccessTokenPayload } from "#lib/server/auth.ts";
import type { RequestHandler } from "./$types";

export const PUT: RequestHandler = async ({ request, locals, cookies, url }) => {
  if (!locals.user || locals.user.role !== "admin") {
    return json({ message: "Hanya admin yang dapat mengubah akun." }, { status: 403 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    username?: string;
    name?: string;
    currentPassword?: string;
    newPassword?: string;
  };

  if (!body.currentPassword) {
    return json({ message: "Password saat ini wajib diisi." }, { status: 400 });
  }

  try {
    const decoded = locals.accessToken
      ? decodeJwt<JwtAccessTokenPayload>(locals.accessToken)
      : null;
    const result = await updateAdminAccount({
      userId: locals.user.id,
      sessionId: decoded?.sid,
      username: body.username,
      name: body.name,
      currentPassword: body.currentPassword,
      newPassword: body.newPassword
    });

    cookies.set("access_token", result.accessToken, {
      path: "/",
      httpOnly: true,
      sameSite: "lax",
      secure: url.protocol === "https:",
      maxAge: 15 * 60
    });

    return json({ data: { user: result.user } });
  } catch (err) {
    if (err instanceof AccountUpdateError) {
      return json({ message: err.message }, { status: err.status });
    }
    console.error("[Account] Update error:", err);
    return json({ message: "Gagal memperbarui akun admin." }, { status: 500 });
  }
};
