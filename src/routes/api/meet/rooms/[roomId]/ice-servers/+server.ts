import { json } from "@sveltejs/kit";

import { getMeetIceServers } from "#lib/server/ice-servers.ts";
import { getMeetRoom, normalizeRoomId } from "#lib/server/meet-room-store.ts";

import type { RequestHandler } from "./$types";

export const GET: RequestHandler = async ({ params }) => {
  const roomId = normalizeRoomId(params.roomId);
  const room = await getMeetRoom(roomId);
  if (!room) {
    return json(
      { message: "Room video call tidak ditemukan atau sudah berakhir." },
      { status: 404 }
    );
  }
  const iceServers = await getMeetIceServers(room.roomId);
  return json({ data: { iceServers } });
};
