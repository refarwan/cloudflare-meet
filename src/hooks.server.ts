import { redirect } from "@sveltejs/kit";

import { isSessionActive, refreshAdminToken } from "./lib/server/auth";
import { ensureDatabaseReady } from "./lib/server/init-db";
import { verifyJwt } from "./lib/server/jwt";
import { setPlatformEnv } from "./lib/server/runtime-env";
import { getJwtSecret } from "./lib/server/settings";

import type { Handle, HandleServerError } from "@sveltejs/kit/hooks";
import type { JwtAccessTokenPayload } from "./lib/server/auth";

export const handle: Handle = async ({ event, resolve }) => {
  setPlatformEnv(event.platform?.env);
  const isSecure = event.url.protocol === "https:";
  const path = event.url.pathname;

  try {
    await ensureDatabaseReady();
  } catch (err) {
    console.warn("Database initialization skipped:", err);
  }

  const jwtSecret = await getJwtSecret();
  event.locals.user = null;
  event.locals.accessToken = null;

  const accessToken = event.cookies.get("access_token");
  if (accessToken) {
    const payload = await verifyJwt<JwtAccessTokenPayload>(accessToken, jwtSecret);
    if (payload?.sid) {
      const active = await isSessionActive(payload.sid).catch(() => false);
      if (active) {
        event.locals.accessToken = accessToken;
        event.locals.user = {
          id: payload.sub,
          username: payload.username,
          name: payload.name,
          role: payload.role,
          createdAt: payload.iat * 1000
        };
      } else {
        event.cookies.delete("access_token", { path: "/" });
        event.cookies.delete("refresh_token", { path: "/" });
      }
    }
  }

  if (!event.locals.user) {
    const refreshToken = event.cookies.get("refresh_token");
    if (refreshToken) {
      try {
        const refreshed = await refreshAdminToken(refreshToken);
        if (refreshed) {
          event.locals.accessToken = refreshed.accessToken;
          event.locals.user = refreshed.user;
          event.cookies.set("access_token", refreshed.accessToken, {
            path: "/",
            httpOnly: true,
            sameSite: "lax",
            secure: isSecure,
            maxAge: 15 * 60
          });
        } else {
          event.cookies.delete("access_token", { path: "/" });
          event.cookies.delete("refresh_token", { path: "/" });
        }
      } catch {
        event.cookies.delete("access_token", { path: "/" });
        event.cookies.delete("refresh_token", { path: "/" });
      }
    }
  }

  if (path.startsWith("/dashboard") && !event.locals.user) {
    const redirectPath = `${event.url.pathname}${event.url.search}`;
    throw redirect(302, `/login?redirect=${encodeURIComponent(redirectPath)}`);
  }

  if (path === "/login" && event.locals.user) {
    throw redirect(302, "/dashboard");
  }

  return resolve(event);
};

export const handleError: HandleServerError = async ({ error, event }) => {
  console.error("Unhandled error at", event.url.pathname, error);
  return {
    message: error instanceof Error ? error.message : "Terjadi kesalahan pada server."
  };
};
