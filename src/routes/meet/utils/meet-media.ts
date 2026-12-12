import { buildVideoConstraints } from "./video-quality.ts";

export interface LocalMediaResult {
  stream: MediaStream | null;
  muted: boolean;
  videoOff: boolean;
  warning: string | null;
}

export interface MediaDeviceOption {
  deviceId: string;
  label: string;
}

export interface MediaDeviceLists {
  audioInputs: MediaDeviceOption[];
  videoInputs: MediaDeviceOption[];
  audioOutputs: MediaDeviceOption[];
}

export async function acquireLocalMedia(options?: {
  audioDeviceId?: string;
  videoDeviceId?: string;
}): Promise<LocalMediaResult> {
  if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
    return {
      stream: null,
      muted: true,
      videoOff: true,
      warning: "Browser tidak mendukung akses kamera/mikrofon."
    };
  }

  const audioConstraint: boolean | MediaTrackConstraints = options?.audioDeviceId
    ? { deviceId: { exact: options.audioDeviceId } }
    : true;
  const videoConstraint = buildVideoConstraints(options?.videoDeviceId, 2);

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: videoConstraint,
      audio: audioConstraint
    });
    return { stream, muted: false, videoOff: false, warning: null };
  } catch {
    try {
      const audioOnly = await navigator.mediaDevices.getUserMedia({
        video: false,
        audio: audioConstraint
      });
      return {
        stream: audioOnly,
        muted: false,
        videoOff: true,
        warning: "Kamera tidak tersedia. Bergabung hanya dengan mikrofon."
      };
    } catch {
      return {
        stream: null,
        muted: true,
        videoOff: true,
        warning: "Izin kamera dan mikrofon ditolak. Anda tetap bisa melihat & mendengar."
      };
    }
  }
}

export async function acquireSingleTrack(
  kind: "audio" | "video",
  deviceId?: string,
  participantCount = 2
): Promise<MediaStreamTrack | null> {
  if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) return null;
  try {
    const constraints: MediaStreamConstraints =
      kind === "audio"
        ? { audio: deviceId ? { deviceId: { exact: deviceId } } : true, video: false }
        : { video: buildVideoConstraints(deviceId, participantCount), audio: false };
    const stream = await navigator.mediaDevices.getUserMedia(constraints);
    return kind === "audio"
      ? (stream.getAudioTracks()[0] ?? null)
      : (stream.getVideoTracks()[0] ?? null);
  } catch {
    return null;
  }
}

export async function enumerateMediaDevices(): Promise<MediaDeviceLists> {
  if (typeof navigator === "undefined" || !navigator.mediaDevices?.enumerateDevices) {
    return { audioInputs: [], videoInputs: [], audioOutputs: [] };
  }

  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    const audioInputs: MediaDeviceOption[] = [];
    const videoInputs: MediaDeviceOption[] = [];
    const audioOutputs: MediaDeviceOption[] = [];

    for (const device of devices) {
      if (!device.deviceId) continue;
      if (device.kind === "audioinput") {
        audioInputs.push({
          deviceId: device.deviceId,
          label: device.label || `Mikrofon ${audioInputs.length + 1}`
        });
      } else if (device.kind === "videoinput") {
        videoInputs.push({
          deviceId: device.deviceId,
          label: device.label || `Kamera ${videoInputs.length + 1}`
        });
      } else if (device.kind === "audiooutput") {
        audioOutputs.push({
          deviceId: device.deviceId,
          label: device.label || `Speaker ${audioOutputs.length + 1}`
        });
      }
    }

    return { audioInputs, videoInputs, audioOutputs };
  } catch {
    return { audioInputs: [], videoInputs: [], audioOutputs: [] };
  }
}

export function supportsSpeakerSelection(): boolean {
  if (typeof HTMLMediaElement === "undefined") return false;
  return "setSinkId" in HTMLMediaElement.prototype;
}

export function supportsScreenShare(): boolean {
  if (typeof navigator === "undefined") return false;
  return typeof navigator.mediaDevices?.getDisplayMedia === "function";
}

export async function applySpeakerSinkId(
  el: HTMLMediaElement | null,
  deviceId: string
): Promise<void> {
  if (!el || !deviceId || !supportsSpeakerSelection()) return;
  const sinkEl = el as HTMLMediaElement & { setSinkId?: (id: string) => Promise<void> };
  try {
    await sinkEl.setSinkId?.(deviceId);
  } catch {
    // Abaikan jika browser menolak penggantian output
  }
}

export function stopMediaStream(stream: MediaStream | null): void {
  if (!stream) return;
  for (const track of stream.getTracks()) {
    track.stop();
  }
}

export function setTrackKindEnabled(
  stream: MediaStream | null,
  kind: "audio" | "video",
  enabled: boolean
): void {
  if (!stream) return;
  const tracks = kind === "audio" ? stream.getAudioTracks() : stream.getVideoTracks();
  for (const track of tracks) {
    track.enabled = enabled;
  }
}

export function swapStreamTrack(
  stream: MediaStream | null,
  kind: "audio" | "video",
  nextTrack: MediaStreamTrack
): MediaStream {
  if (!stream) return new MediaStream([nextTrack]);
  const oldTracks = kind === "audio" ? stream.getAudioTracks() : stream.getVideoTracks();
  for (const old of oldTracks) {
    stream.removeTrack(old);
    old.stop();
  }
  stream.addTrack(nextTrack);
  return new MediaStream(stream.getTracks());
}

export async function acquireScreenShare(onEnded: () => void): Promise<MediaStream | null> {
  if (typeof navigator === "undefined" || !navigator.mediaDevices?.getDisplayMedia) return null;
  try {
    const display = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
    const screenTrack = display.getVideoTracks()[0];
    if (!screenTrack) {
      stopMediaStream(display);
      return null;
    }
    screenTrack.onended = onEnded;
    return display;
  } catch {
    return null;
  }
}
