import { listActiveMeetRooms } from "#lib/server/meet-room-store.ts";
import { getTurnSettings } from "#lib/server/settings.ts";

import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals }) => {
  const [rooms, turn] = await Promise.all([listActiveMeetRooms(), getTurnSettings()]);
  return {
    user: locals.user,
    rooms,
    turnSettings: {
      tokenId: turn.tokenId,
      hasApiToken: Boolean(turn.apiToken)
    }
  };
};
