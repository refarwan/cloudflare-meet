import { json } from "@sveltejs/kit";

import { deleteMeetRoom, getMeetRoom, normalizeRoomId } from "#lib/server/meet-room-store.ts";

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
  return json({ data: room });
};

export const DELETE: RequestHandler = async ({ params, locals }) => {
  if (!locals.user || locals.user.role !== "admin") {
    return json({ message: "Hanya admin yang dapat menghapus room meet." }, { status: 403 });
  }
  const roomId = normalizeRoomId(params.roomId);
  await deleteMeetRoom(roomId);
  return json({ ok: true });
};
