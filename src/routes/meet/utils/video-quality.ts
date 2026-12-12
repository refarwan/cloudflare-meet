export interface VideoQualityProfile {
  width: number;
  height: number;
  frameRate: number;
  maxFrameRate: number;
  maxBitrate: number;
}

export const DEFAULT_VIDEO_MAX_BITRATE = 1_500_000;
export const SCREEN_SHARE_MAX_BITRATE = 1_500_000;

export function isPortraitViewport(): boolean {
  if (typeof window === "undefined") return false;
  if (typeof window.matchMedia === "function") {
    return window.matchMedia("(orientation: portrait)").matches;
  }
  return window.innerHeight > window.innerWidth;
}

export function getVideoQualityProfile(participantCount: number): VideoQualityProfile {
  if (participantCount <= 2) {
    return {
      width: 1280,
      height: 720,
      frameRate: 24,
      maxFrameRate: 30,
      maxBitrate: 1_500_000
    };
  }
  if (participantCount <= 4) {
    return {
      width: 854,
      height: 480,
      frameRate: 24,
      maxFrameRate: 24,
      maxBitrate: 800_000
    };
  }
  return {
    width: 640,
    height: 360,
    frameRate: 20,
    maxFrameRate: 20,
    maxBitrate: 450_000
  };
}

export function buildVideoConstraints(
  deviceId?: string,
  participantCount = 2
): MediaTrackConstraints {
  const profile = getVideoQualityProfile(participantCount);
  const constraints: MediaTrackConstraints = {
    width: { ideal: profile.width },
    height: { ideal: profile.height },
    frameRate: { ideal: profile.frameRate, max: profile.maxFrameRate }
  };
  if (deviceId) {
    constraints.deviceId = { exact: deviceId };
  } else {
    constraints.facingMode = "user";
  }
  return constraints;
}

export async function applyTrackVideoQuality(
  track: MediaStreamTrack | null,
  participantCount: number
): Promise<void> {
  if (!track || track.kind !== "video" || track.readyState !== "live") return;
  const profile = getVideoQualityProfile(participantCount);
  await track
    .applyConstraints({
      width: { ideal: profile.width },
      height: { ideal: profile.height },
      frameRate: { ideal: profile.frameRate, max: profile.maxFrameRate }
    })
    .catch(() => {});
}

export async function applySenderVideoBitrate(
  pc: RTCPeerConnection,
  maxBitrate: number
): Promise<void> {
  const sender = pc.getSenders().find((s) => s.track?.kind === "video");
  if (!sender) return;
  try {
    const params = sender.getParameters();
    if (!params.encodings || params.encodings.length === 0) {
      params.encodings = [{}];
    }
    params.encodings[0].maxBitrate = maxBitrate;
    await sender.setParameters(params);
  } catch {
    // Abaikan jika browser menolak perubahan bitrate
  }
}

export async function replacePeerTrack(
  pc: RTCPeerConnection,
  kind: "audio" | "video",
  newTrack: MediaStreamTrack | null,
  videoMaxBitrate: number
): Promise<void> {
  const sender = pc.getSenders().find((s) => s.track?.kind === kind);
  if (!sender) return;
  await sender.replaceTrack(newTrack).catch(() => {});
  if (kind === "video") await applySenderVideoBitrate(pc, videoMaxBitrate);
}
