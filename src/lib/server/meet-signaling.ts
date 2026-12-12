import { dbFirst, dbQuery, dbRun } from "./d1-client";
import { ensureDatabaseReady } from "./init-db";
import {
  cleanupExpiredMeetData,
  deleteMeetRoom,
  getMeetRoom,
  MeetRoomError,
  normalizeRoomId,
  touchMeetRoom
} from "./meet-room-store";
import { sanitizeDisplayName, toPeerMeta } from "./meet-signaling-types";

import type { ParticipantRow, PeerMeta, SignalRow, StoredSignal } from "./meet-signaling-types";

export async function listRoomParticipants(roomId: string): Promise<PeerMeta[]> {
  const res = await dbQuery<ParticipantRow>(
    `SELECT peer_id, display_name, muted, video_off, screen_sharing
     FROM meet_participants WHERE room_id = ? ORDER BY joined_at ASC`,
    [normalizeRoomId(roomId)]
  );
  return res.results.map(toPeerMeta);
}

export async function joinMeetSignaling(
  rawRoomId: string,
  displayName?: string
): Promise<{ roomId: string; peerId: string; participants: PeerMeta[]; lastSignalId: number }> {
  await ensureDatabaseReady();
  const roomId = normalizeRoomId(rawRoomId);
  const room = await getMeetRoom(roomId);
  if (!room) {
    throw new MeetRoomError(404, "Room video call tidak ditemukan atau sudah berakhir.");
  }

  const existing = await listRoomParticipants(roomId);
  if (existing.length >= room.maxParticipants) {
    throw new MeetRoomError(409, `Room sudah penuh (maksimal ${room.maxParticipants} peserta).`);
  }

  const peerId = crypto.randomUUID();
  const now = Date.now();
  await dbRun(
    `INSERT INTO meet_participants (peer_id, room_id, display_name, muted, video_off, screen_sharing, joined_at, last_seen_at)
     VALUES (?, ?, ?, 0, 0, 0, ?, ?)`,
    [peerId, roomId, sanitizeDisplayName(displayName), now, now]
  );
  await touchMeetRoom(roomId);

  const lastRow = await dbFirst<{ max_id: number | null }>(
    "SELECT MAX(id) AS max_id FROM meet_signals WHERE room_id = ?",
    [roomId]
  );

  return {
    roomId,
    peerId,
    participants: existing,
    lastSignalId: Number(lastRow?.max_id ?? 0)
  };
}

export async function pollMeetSignaling(
  rawRoomId: string,
  peerId: string,
  afterId: number
): Promise<{ participants: PeerMeta[]; signals: StoredSignal[]; lastSignalId: number }> {
  await ensureDatabaseReady();
  await cleanupExpiredMeetData();
  const roomId = normalizeRoomId(rawRoomId);

  const self = await dbFirst<{ peer_id: string }>(
    "SELECT peer_id FROM meet_participants WHERE room_id = ? AND peer_id = ?",
    [roomId, peerId]
  );
  if (!self) {
    throw new MeetRoomError(404, "Sesi peserta tidak ditemukan atau room telah berakhir.");
  }

  await dbRun("UPDATE meet_participants SET last_seen_at = ? WHERE peer_id = ?", [
    Date.now(),
    peerId
  ]);
  await touchMeetRoom(roomId);

  const [participantsRes, signalsRes] = await Promise.all([
    listRoomParticipants(roomId),
    dbQuery<SignalRow>(
      `SELECT id, from_peer_id, type, payload FROM meet_signals
       WHERE room_id = ? AND to_peer_id = ? AND id > ? ORDER BY id ASC`,
      [roomId, peerId, afterId]
    )
  ]);

  let lastSignalId = afterId;
  const signals: StoredSignal[] = signalsRes.results.map((row) => {
    if (row.id > lastSignalId) lastSignalId = row.id;
    let payload: unknown;
    try {
      payload = JSON.parse(row.payload);
    } catch {
      payload = null;
    }
    return { id: Number(row.id), type: row.type, fromPeerId: row.from_peer_id, payload };
  });

  return {
    participants: participantsRes.filter((p) => p.peerId !== peerId),
    signals,
    lastSignalId
  };
}

export async function sendMeetSignal(
  rawRoomId: string,
  fromPeerId: string,
  toPeerId: string,
  type: "offer" | "answer" | "ice-candidate",
  payload: unknown
): Promise<void> {
  await ensureDatabaseReady();
  await dbRun(
    `INSERT INTO meet_signals (room_id, from_peer_id, to_peer_id, type, payload, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      normalizeRoomId(rawRoomId),
      fromPeerId,
      toPeerId,
      type,
      JSON.stringify(payload ?? null),
      Date.now()
    ]
  );
}

export async function updateMeetMediaState(
  rawRoomId: string,
  peerId: string,
  state: { muted?: boolean; videoOff?: boolean; screenSharing?: boolean }
): Promise<void> {
  await ensureDatabaseReady();
  const roomId = normalizeRoomId(rawRoomId);
  const existing = await dbFirst<ParticipantRow>(
    "SELECT peer_id, display_name, muted, video_off, screen_sharing FROM meet_participants WHERE room_id = ? AND peer_id = ?",
    [roomId, peerId]
  );
  if (!existing) return;

  await dbRun(
    `UPDATE meet_participants
     SET muted = ?, video_off = ?, screen_sharing = ?, last_seen_at = ?
     WHERE room_id = ? AND peer_id = ?`,
    [
      typeof state.muted === "boolean" ? (state.muted ? 1 : 0) : existing.muted,
      typeof state.videoOff === "boolean" ? (state.videoOff ? 1 : 0) : existing.video_off,
      typeof state.screenSharing === "boolean"
        ? state.screenSharing
          ? 1
          : 0
        : existing.screen_sharing,
      Date.now(),
      roomId,
      peerId
    ]
  );
}

export async function leaveMeetSignaling(rawRoomId: string, peerId: string): Promise<void> {
  await ensureDatabaseReady();
  const roomId = normalizeRoomId(rawRoomId);
  await dbRun("DELETE FROM meet_participants WHERE room_id = ? AND peer_id = ?", [roomId, peerId]);
  await dbRun(
    "DELETE FROM meet_signals WHERE room_id = ? AND (from_peer_id = ? OR to_peer_id = ?)",
    [roomId, peerId, peerId]
  );

  const remaining = await dbFirst<{ total: number }>(
    "SELECT COUNT(*) AS total FROM meet_participants WHERE room_id = ?",
    [roomId]
  );
  if (Number(remaining?.total ?? 0) === 0) {
    await deleteMeetRoom(roomId);
  }
}
