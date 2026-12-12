import { json } from "@sveltejs/kit";

import { getTurnSettings, saveTurnSettings } from "#lib/server/settings.ts";

import type { RequestHandler } from "./$types";

export const GET: RequestHandler = async ({ locals }) => {
  if (!locals.user || locals.user.role !== "admin") {
    return json({ message: "Hanya admin yang dapat mengakses pengaturan." }, { status: 403 });
  }

  const settings = await getTurnSettings();
  return json({
    data: {
      tokenId: settings.tokenId,
      hasApiToken: Boolean(settings.apiToken)
    }
  });
};

export const PUT: RequestHandler = async ({ request, locals }) => {
  if (!locals.user || locals.user.role !== "admin") {
    return json({ message: "Hanya admin yang dapat mengubah pengaturan." }, { status: 403 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    tokenId?: string;
    apiToken?: string;
    clearApiToken?: boolean;
  };

  const saved = await saveTurnSettings({
    tokenId: body.tokenId,
    apiToken: body.apiToken,
    clearApiToken: Boolean(body.clearApiToken)
  });

  return json({ data: saved });
};
