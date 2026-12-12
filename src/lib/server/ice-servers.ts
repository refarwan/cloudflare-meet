import { getTurnSettings } from "./settings";

export interface IceServerConfig {
  urls: string | string[];
  username?: string;
  credential?: string;
}

const FALLBACK_STUN_SERVERS: IceServerConfig[] = [
  { urls: "stun:stun.l.google.com:19302" },
  { urls: "stun:stun1.l.google.com:19302" }
];

const TURN_CREDENTIAL_TTL_SECONDS = 3600;

interface CloudflareTurnResponse {
  iceServers?: IceServerConfig | IceServerConfig[];
}

export async function getMeetIceServers(roomId: string): Promise<IceServerConfig[]> {
  const { tokenId, apiToken } = await getTurnSettings();

  if (!tokenId || !apiToken) {
    return FALLBACK_STUN_SERVERS;
  }

  try {
    const res = await fetch(
      `https://rtc.live.cloudflare.com/v1/turn/keys/${encodeURIComponent(tokenId)}/credentials/generate-ice-servers`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiToken}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          ttl: TURN_CREDENTIAL_TTL_SECONDS,
          customIdentifier: roomId
        })
      }
    );

    if (!res.ok) {
      console.error(`[Meet] Cloudflare TURN API error: ${res.status}`);
      return FALLBACK_STUN_SERVERS;
    }

    const data = (await res.json()) as CloudflareTurnResponse;
    const raw = data.iceServers;
    const servers = Array.isArray(raw) ? raw : raw ? [raw] : [];
    if (servers.length === 0) return FALLBACK_STUN_SERVERS;

    return [...servers, ...FALLBACK_STUN_SERVERS];
  } catch (error) {
    console.error("[Meet] Gagal mengambil Cloudflare TURN:", error);
    return FALLBACK_STUN_SERVERS;
  }
}
