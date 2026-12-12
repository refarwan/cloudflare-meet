export interface PeerMeta {
  peerId: string;
  displayName: string;
  muted: boolean;
  videoOff: boolean;
  screenSharing: boolean;
}

export interface StoredSignal {
  id: number;
  type: "offer" | "answer" | "ice-candidate";
  fromPeerId: string;
  payload: unknown;
}

export interface ParticipantRow {
  peer_id: string;
  display_name: string;
  muted: number;
  video_off: number;
  screen_sharing: number;
}

export interface SignalRow {
  id: number;
  from_peer_id: string;
  type: "offer" | "answer" | "ice-candidate";
  payload: string;
}

export function sanitizeDisplayName(raw?: string): string {
  const cleaned = (raw ?? "").trim().slice(0, 40);
  return cleaned || "Peserta";
}

export function toPeerMeta(row: ParticipantRow): PeerMeta {
  return {
    peerId: row.peer_id,
    displayName: row.display_name,
    muted: Boolean(row.muted),
    videoOff: Boolean(row.video_off),
    screenSharing: Boolean(row.screen_sharing)
  };
}
