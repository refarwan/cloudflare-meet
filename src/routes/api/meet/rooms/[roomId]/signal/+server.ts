import { json } from "@sveltejs/kit";

import { MeetRoomError } from "#lib/server/meet-room-store.ts";
import {
  joinMeetSignaling,
  leaveMeetSignaling,
  pollMeetSignaling,
  sendMeetSignal,
  updateMeetMediaState
} from "#lib/server/meet-signaling.ts";

import type { RequestHandler } from "./$types";

interface SignalRequestBody {
  action?: "join" | "poll" | "signal" | "media-state" | "leave";
  displayName?: string;
  peerId?: string;
  toPeerId?: string;
  type?: "offer" | "answer" | "ice-candidate";
  payload?: unknown;
  afterId?: number;
  muted?: boolean;
  videoOff?: boolean;
  screenSharing?: boolean;
}

export const POST: RequestHandler = async ({ params, request }) => {
  const rawBody = await request.text().catch(() => "");
  let body: SignalRequestBody;
  try {
    body = JSON.parse(rawBody) as SignalRequestBody;
  } catch {
    return json({ message: "Payload JSON tidak valid." }, { status: 400 });
  }

  try {
    if (body.action === "join") {
      const result = await joinMeetSignaling(params.roomId, body.displayName);
      return json({ data: result });
    }

    if (body.action === "poll" && body.peerId) {
      const afterId = Number.isFinite(body.afterId) ? Number(body.afterId) : 0;
      const result = await pollMeetSignaling(params.roomId, body.peerId, afterId);
      return json({ data: result });
    }

    if (
      body.action === "signal" &&
      body.peerId &&
      body.toPeerId &&
      (body.type === "offer" || body.type === "answer" || body.type === "ice-candidate")
    ) {
      await sendMeetSignal(params.roomId, body.peerId, body.toPeerId, body.type, body.payload);
      return json({ ok: true });
    }

    if (body.action === "media-state" && body.peerId) {
      await updateMeetMediaState(params.roomId, body.peerId, {
        muted: body.muted,
        videoOff: body.videoOff,
        screenSharing: body.screenSharing
      });
      return json({ ok: true });
    }

    if (body.action === "leave" && body.peerId) {
      await leaveMeetSignaling(params.roomId, body.peerId);
      return json({ ok: true });
    }

    return json({ message: "Aksi signaling tidak valid." }, { status: 400 });
  } catch (err) {
    if (err instanceof MeetRoomError) {
      return json({ message: err.message }, { status: err.status });
    }
    console.error("[Meet] Signaling error:", err);
    return json({ message: "Gagal memproses sinyal room." }, { status: 500 });
  }
};
