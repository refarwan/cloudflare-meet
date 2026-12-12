import { json } from "@sveltejs/kit";

import { createMeetRoom, listActiveMeetRooms, MeetRoomError } from "#lib/server/meet-room-store.ts";

import type { RequestHandler } from "./$types";

export const GET: RequestHandler = async ({ locals }) => {
  if (!locals.user || locals.user.role !== "admin") {
    return json({ message: "Hanya admin yang dapat melihat daftar room." }, { status: 401 });
  }
  const rooms = await listActiveMeetRooms();
  return json({ data: rooms });
};

export const POST: RequestHandler = async ({ request, locals }) => {
  if (!locals.user || locals.user.role !== "admin") {
    return json({ message: "Hanya admin yang dapat membuat room meet baru." }, { status: 403 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    roomId?: string;
    title?: string;
    maxParticipants?: number;
  };

  try {
    const room = await createMeetRoom({
      roomId: body.roomId,
      title: body.title,
      maxParticipants: body.maxParticipants,
      createdBy: locals.user.id
    });
    return json({ data: room }, { status: 201 });
  } catch (err) {
    if (err instanceof MeetRoomError) {
      return json({ message: err.message }, { status: err.status });
    }
    console.error("[Meet] Create room error:", err);
    return json({ message: "Gagal membuat room video call." }, { status: 500 });
  }
};
