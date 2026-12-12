import type { VideoCallRoomInfo } from "../types/meet.ts";

export class MeetApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function parseJsonError(res: Response, fallback: string): Promise<string> {
  try {
    const data = (await res.json()) as { message?: string };
    if (typeof data?.message === "string" && data.message.trim()) return data.message;
  } catch {
    // Abaikan jika bukan JSON
  }
  return fallback;
}

export async function createVideoCallRoom(options?: {
  roomId?: string;
  title?: string;
  maxParticipants?: number;
}): Promise<VideoCallRoomInfo> {
  const res = await fetch("/api/meet/rooms", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      roomId: options?.roomId?.trim() || undefined,
      title: options?.title?.trim() || undefined,
      maxParticipants: options?.maxParticipants ?? 2
    })
  });
  if (!res.ok) {
    throw new MeetApiError(res.status, await parseJsonError(res, "Gagal membuat room video call."));
  }
  const body = (await res.json()) as { data: VideoCallRoomInfo };
  return body.data;
}

export async function deleteVideoCallRoom(roomId: string): Promise<void> {
  const res = await fetch(`/api/meet/rooms/${encodeURIComponent(roomId)}`, {
    method: "DELETE"
  });
  if (!res.ok) {
    throw new MeetApiError(res.status, await parseJsonError(res, "Gagal menghapus room."));
  }
}

export function getMeetErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof MeetApiError && err.message.trim()) return err.message;
  if (err instanceof Error && err.message.trim()) return err.message;
  return fallback;
}

export async function fetchVideoCallRoom(roomId: string): Promise<VideoCallRoomInfo | null> {
  const res = await fetch(`/api/meet/rooms/${encodeURIComponent(roomId)}`);
  if (res.status === 404) return null;
  if (!res.ok) {
    throw new MeetApiError(
      res.status,
      await parseJsonError(res, "Gagal memeriksa room video call.")
    );
  }
  const body = (await res.json()) as { data: VideoCallRoomInfo };
  return body.data;
}

export const DEFAULT_ICE_SERVERS: RTCIceServer[] = [
  { urls: "stun:stun.l.google.com:19302" },
  { urls: "stun:stun1.l.google.com:19302" }
];

export async function fetchIceServers(roomId: string): Promise<RTCIceServer[]> {
  try {
    const res = await fetch(`/api/meet/rooms/${encodeURIComponent(roomId)}/ice-servers`);
    if (!res.ok) return DEFAULT_ICE_SERVERS;
    const body = (await res.json()) as { data?: { iceServers?: RTCIceServer[] } };
    const list = body.data?.iceServers;
    return Array.isArray(list) && list.length > 0 ? list : DEFAULT_ICE_SERVERS;
  } catch {
    return DEFAULT_ICE_SERVERS;
  }
}

export function extractRoomIdInput(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";

  try {
    const parsed = new URL(trimmed);
    const segments = parsed.pathname.split("/").filter(Boolean);
    const meetIdx = segments.lastIndexOf("meet");
    if (meetIdx !== -1 && segments[meetIdx + 1]) {
      return segments[meetIdx + 1].toLowerCase();
    }
    return (segments[segments.length - 1] ?? "").toLowerCase();
  } catch {
    return trimmed.replace(/^\/+|\/+$/g, "").toLowerCase();
  }
}

const ROOM_CODE_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

function randomCodeSegment(length: number): string {
  const bytes = new Uint8Array(length);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  let out = "";
  for (let i = 0; i < length; i++) {
    out += ROOM_CODE_ALPHABET[bytes[i] % ROOM_CODE_ALPHABET.length];
  }
  return out;
}

export function generateRandomRoomCode(): string {
  return `${randomCodeSegment(3)}-${randomCodeSegment(4)}-${randomCodeSegment(3)}`;
}

const MEET_NAME_STORAGE_KEY = "online-meet:display-name";

export function loadSavedMeetName(): string {
  if (typeof localStorage === "undefined") return "";
  try {
    return (localStorage.getItem(MEET_NAME_STORAGE_KEY) ?? "").slice(0, 40);
  } catch {
    return "";
  }
}

export function saveMeetName(name: string): void {
  if (typeof localStorage === "undefined") return;
  try {
    const cleaned = name.slice(0, 40);
    if (cleaned.trim()) localStorage.setItem(MEET_NAME_STORAGE_KEY, cleaned);
    else localStorage.removeItem(MEET_NAME_STORAGE_KEY);
  } catch {
    // Abaikan jika localStorage diblokir
  }
}
