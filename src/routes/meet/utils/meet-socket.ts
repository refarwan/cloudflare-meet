import { syncKnownParticipants } from "./meet-socket-sync.ts";

import type { IncomingSignalMessage, ServerPeerMeta } from "../types/meet.ts";

export interface SignalingSocketClient {
  send: (payload: Record<string, unknown>) => void;
  close: () => void;
}

export interface SignalingSocketCallbacks {
  onOpen: (isReconnect: boolean) => void;
  onMessage: (msg: IncomingSignalMessage) => void;
  onReconnecting: () => void;
  onFatalError: () => void;
}

const POLL_INTERVAL_MS = 1000;
const MAX_CONSECUTIVE_ERRORS = 8;

interface JoinResponse {
  data: { roomId: string; peerId: string; participants: ServerPeerMeta[]; lastSignalId: number };
}

interface PollResponse {
  data: {
    participants: ServerPeerMeta[];
    signals: Array<{
      id: number;
      type: "offer" | "answer" | "ice-candidate";
      fromPeerId: string;
      payload: unknown;
    }>;
    lastSignalId: number;
  };
}

export function openSignalingSocket(
  roomId: string,
  displayName: string,
  callbacks: SignalingSocketCallbacks
): SignalingSocketClient {
  const endpoint = `/api/meet/rooms/${encodeURIComponent(roomId)}/signal`;
  let peerId = "";
  let afterId = 0;
  let closed = false;
  let pollTimer: ReturnType<typeof setTimeout> | null = null;
  let errorCount = 0;
  const knownPeers = new Map<string, ServerPeerMeta>();

  const post = (body: Record<string, unknown>) =>
    fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });

  const scheduleNextPoll = () => {
    if (closed) return;
    pollTimer = setTimeout(() => void pollOnce(), POLL_INTERVAL_MS);
  };

  const pollOnce = async () => {
    if (closed || !peerId) return;
    try {
      const res = await post({ action: "poll", peerId, afterId });
      if (closed) return;
      if (res.status === 404) {
        closed = true;
        callbacks.onFatalError();
        return;
      }
      if (!res.ok) throw new Error(`Poll HTTP ${res.status}`);

      errorCount = 0;
      const body = (await res.json()) as PollResponse;
      afterId = body.data.lastSignalId;
      syncKnownParticipants(knownPeers, body.data.participants, callbacks.onMessage);
      for (const sig of body.data.signals) {
        callbacks.onMessage({
          type: sig.type,
          fromPeerId: sig.fromPeerId,
          payload: sig.payload
        } as IncomingSignalMessage);
      }
    } catch {
      if (closed) return;
      errorCount += 1;
      if (errorCount >= MAX_CONSECUTIVE_ERRORS) {
        closed = true;
        callbacks.onFatalError();
        return;
      }
      callbacks.onReconnecting();
    }
    scheduleNextPoll();
  };

  const join = async () => {
    try {
      const res = await post({ action: "join", displayName });
      if (closed) return;
      if (res.status === 409) {
        const data = (await res.json().catch(() => ({}))) as { message?: string };
        callbacks.onMessage({ type: "room-full", message: data.message || "Room sudah penuh." });
        return;
      }
      if (!res.ok) {
        closed = true;
        callbacks.onFatalError();
        return;
      }

      const body = (await res.json()) as JoinResponse;
      peerId = body.data.peerId;
      afterId = body.data.lastSignalId;
      knownPeers.clear();
      for (const p of body.data.participants) knownPeers.set(p.peerId, p);

      callbacks.onOpen(false);
      callbacks.onMessage({
        type: "room-joined",
        roomId: body.data.roomId,
        peerId,
        participants: body.data.participants
      });
      scheduleNextPoll();
    } catch {
      if (!closed) {
        closed = true;
        callbacks.onFatalError();
      }
    }
  };

  const handleBeforeUnload = () => {
    if (!peerId || typeof navigator === "undefined" || !navigator.sendBeacon) return;
    navigator.sendBeacon(
      endpoint,
      new Blob([JSON.stringify({ action: "leave", peerId })], { type: "application/json" })
    );
  };

  if (typeof window !== "undefined") window.addEventListener("beforeunload", handleBeforeUnload);
  void join();

  return {
    send: (payload: Record<string, unknown>) => {
      if (closed || !peerId) return;
      const type = String(payload.type ?? "");
      if (type === "offer" || type === "answer" || type === "ice-candidate") {
        void post({
          action: "signal",
          peerId,
          toPeerId: payload.toPeerId,
          type,
          payload: payload.payload
        }).catch(() => {});
      } else if (type === "media-state") {
        void post({
          action: "media-state",
          peerId,
          muted: payload.muted,
          videoOff: payload.videoOff,
          screenSharing: payload.screenSharing
        }).catch(() => {});
      }
    },
    close: () => {
      if (closed) return;
      closed = true;
      if (pollTimer) clearTimeout(pollTimer);
      if (typeof window !== "undefined") {
        window.removeEventListener("beforeunload", handleBeforeUnload);
      }
      if (peerId) void post({ action: "leave", peerId }).catch(() => {});
      peerId = "";
    }
  };
}
