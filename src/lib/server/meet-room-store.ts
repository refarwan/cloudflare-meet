import { dbFirst, dbQuery, dbRun } from "./d1-client";
import { ensureDatabaseReady } from "./init-db";

export const INITIAL_ROOM_TTL_MS = 120 * 1000;
export const ACTIVE_ROOM_TTL_MS = 3600 * 1000;
export const STALE_PEER_TIMEOUT_MS = 15 * 1000;
export const DEFAULT_MAX_PARTICIPANTS = 2;
export const MIN_MAX_PARTICIPANTS = 2;
export const MAX_MAX_PARTICIPANTS = 6;
export const DEFAULT_ROOM_TITLE = "Video Call";

const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";
const CUSTOM_ROOM_ID_REGEX = /^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])?$/;

export interface MeetRoom {
  roomId: string;
  title: string;
  createdAt: string;
  participantCount: number;
  maxParticipants: number;
}

interface MeetRoomRow {
  room_id: string;
  title: string;
  max_participants: number;
  created_by: string | null;
  created_at: string;
  expires_at: number;
  participant_count?: number;
}

export class MeetRoomError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function randomSegment(length: number): string {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  let out = "";
  for (let i = 0; i < length; i++) {
    out += ALPHABET[bytes[i] % ALPHABET.length];
  }
  return out;
}

function generateRoomId(): string {
  return `${randomSegment(3)}-${randomSegment(4)}-${randomSegment(3)}`;
}

export function normalizeRoomId(raw: string): string {
  return raw.trim().toLowerCase();
}

export function parseCustomRoomId(raw?: unknown): string | null {
  if (typeof raw !== "string") return null;
  const cleaned = raw.trim().toLowerCase();
  if (!cleaned) return null;
  if (cleaned.length < 3 || !CUSTOM_ROOM_ID_REGEX.test(cleaned)) {
    throw new MeetRoomError(
      400,
      "Kode meet harus 3–40 karakter (huruf, angka, dan tanda hubung -)."
    );
  }
  return cleaned;
}

export function normalizeRoomTitle(raw?: unknown): string {
  if (typeof raw !== "string") return DEFAULT_ROOM_TITLE;
  const cleaned = raw.trim().slice(0, 80);
  return cleaned || DEFAULT_ROOM_TITLE;
}

export function normalizeMaxParticipants(raw?: unknown): number {
  const num = typeof raw === "number" ? raw : Number(raw);
  if (!Number.isFinite(num)) return DEFAULT_MAX_PARTICIPANTS;
  return Math.min(MAX_MAX_PARTICIPANTS, Math.max(MIN_MAX_PARTICIPANTS, Math.floor(num)));
}

export async function cleanupExpiredMeetData(): Promise<void> {
  const now = Date.now();
  await dbRun("DELETE FROM meet_participants WHERE last_seen_at < ?", [
    now - STALE_PEER_TIMEOUT_MS
  ]);
  await dbRun("DELETE FROM meet_signals WHERE created_at < ?", [now - 60 * 1000]);
  await dbRun("DELETE FROM meet_rooms WHERE expires_at < ?", [now]);
}

function mapRoomRow(row: MeetRoomRow, participantCount = 0): MeetRoom {
  return {
    roomId: row.room_id,
    title: normalizeRoomTitle(row.title),
    createdAt: row.created_at,
    participantCount,
    maxParticipants: normalizeMaxParticipants(row.max_participants)
  };
}

export async function createMeetRoom(options: {
  roomId?: string;
  title?: string;
  maxParticipants?: number;
  createdBy?: string | null;
}): Promise<MeetRoom> {
  await ensureDatabaseReady();
  await cleanupExpiredMeetData();

  const title = normalizeRoomTitle(options.title);
  const limit = normalizeMaxParticipants(options.maxParticipants);
  const customId = parseCustomRoomId(options.roomId);
  const createdAt = new Date().toISOString();
  const expiresAt = Date.now() + INITIAL_ROOM_TTL_MS;

  if (customId) {
    const existing = await dbFirst<{ room_id: string }>(
      "SELECT room_id FROM meet_rooms WHERE room_id = ?",
      [customId]
    );
    if (existing) {
      throw new MeetRoomError(409, "Kode meet sedang digunakan. Silakan gunakan kode lain.");
    }
    await dbRun(
      `INSERT INTO meet_rooms (room_id, title, max_participants, created_by, created_at, expires_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [customId, title, limit, options.createdBy ?? null, createdAt, expiresAt]
    );
    return { roomId: customId, title, createdAt, participantCount: 0, maxParticipants: limit };
  }

  for (let attempt = 0; attempt < 5; attempt++) {
    const roomId = generateRoomId();
    const existing = await dbFirst<{ room_id: string }>(
      "SELECT room_id FROM meet_rooms WHERE room_id = ?",
      [roomId]
    );
    if (existing) continue;

    await dbRun(
      `INSERT INTO meet_rooms (room_id, title, max_participants, created_by, created_at, expires_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [roomId, title, limit, options.createdBy ?? null, createdAt, expiresAt]
    );
    return { roomId, title, createdAt, participantCount: 0, maxParticipants: limit };
  }

  throw new MeetRoomError(500, "Gagal membuat ID room video call unik.");
}

export async function getMeetRoom(roomId: string): Promise<MeetRoom | null> {
  await ensureDatabaseReady();
  await cleanupExpiredMeetData();

  const normalized = normalizeRoomId(roomId);
  if (!normalized) return null;

  const row = await dbFirst<MeetRoomRow>(
    `SELECT r.room_id, r.title, r.max_participants, r.created_by, r.created_at, r.expires_at,
       (SELECT COUNT(*) FROM meet_participants p WHERE p.room_id = r.room_id) AS participant_count
     FROM meet_rooms r
     WHERE r.room_id = ?`,
    [normalized]
  );
  if (!row) return null;

  return mapRoomRow(row, Number(row.participant_count ?? 0));
}

export async function listActiveMeetRooms(): Promise<MeetRoom[]> {
  await ensureDatabaseReady();
  await cleanupExpiredMeetData();

  const res = await dbQuery<MeetRoomRow>(
    `SELECT r.room_id, r.title, r.max_participants, r.created_by, r.created_at, r.expires_at,
       (SELECT COUNT(*) FROM meet_participants p WHERE p.room_id = r.room_id) AS participant_count
     FROM meet_rooms r
     ORDER BY r.created_at DESC`
  );
  return res.results.map((row) => mapRoomRow(row, Number(row.participant_count ?? 0)));
}

export async function deleteMeetRoom(roomId: string): Promise<void> {
  await ensureDatabaseReady();
  const normalized = normalizeRoomId(roomId);
  await dbRun("DELETE FROM meet_signals WHERE room_id = ?", [normalized]);
  await dbRun("DELETE FROM meet_participants WHERE room_id = ?", [normalized]);
  await dbRun("DELETE FROM meet_rooms WHERE room_id = ?", [normalized]);
}

export async function touchMeetRoom(roomId: string): Promise<void> {
  const normalized = normalizeRoomId(roomId);
  await dbRun("UPDATE meet_rooms SET expires_at = ? WHERE room_id = ?", [
    Date.now() + ACTIVE_ROOM_TTL_MS,
    normalized
  ]);
}
