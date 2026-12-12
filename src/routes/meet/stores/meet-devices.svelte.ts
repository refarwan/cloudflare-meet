import {
  acquireLocalMedia,
  acquireScreenShare,
  acquireSingleTrack,
  enumerateMediaDevices,
  setTrackKindEnabled,
  stopMediaStream,
  supportsSpeakerSelection,
  swapStreamTrack
} from "../utils/meet-media.ts";
import { MeetBlurState } from "./meet-blur.svelte.ts";

import type { MediaDeviceOption } from "../utils/meet-media.ts";

export interface MeetDeviceCallbacks {
  onTrackReplaced: (kind: "audio" | "video", track: MediaStreamTrack | null) => Promise<void>;
  onMediaStateChange: (muted: boolean, videoOff: boolean, screenSharing: boolean) => void;
}

export class MeetDeviceController {
  muted = $state(false);
  videoOff = $state(false);
  screenSharing = $state(false);
  mediaWarning = $state<string | null>(null);

  audioInputs = $state<MediaDeviceOption[]>([]);
  videoInputs = $state<MediaDeviceOption[]>([]);
  audioOutputs = $state<MediaDeviceOption[]>([]);
  selectedMicId = $state("");
  selectedCameraId = $state("");
  selectedSpeakerId = $state("");
  speakerSupported = $state(false);

  private blur = new MeetBlurState();
  cameraStream = $state<MediaStream | null>(null);
  private screenStream = $state<MediaStream | null>(null);
  private callbacks: MeetDeviceCallbacks;

  constructor(callbacks: MeetDeviceCallbacks) {
    this.callbacks = callbacks;
    this.speakerSupported = supportsSpeakerSelection();
  }

  get blurEnabled() {
    return this.blur.enabled;
  }
  get blurLoading() {
    return this.blur.loading;
  }
  get cameraPreviewStream() {
    return this.blur.enabled && this.blur.blurredStream
      ? this.blur.blurredStream
      : this.cameraStream;
  }
  get activeScreenStream() {
    return this.screenSharing ? this.screenStream : null;
  }
  get localStream() {
    return this.screenSharing && this.screenStream ? this.screenStream : this.cameraPreviewStream;
  }
  private emitState() {
    this.callbacks.onMediaStateChange(this.muted, this.videoOff, this.screenSharing);
  }
  private activeCameraVideoTrack() {
    return this.blur.videoTrack ?? this.cameraStream?.getVideoTracks()[0] ?? null;
  }

  refreshDevices = async (): Promise<void> => {
    const lists = await enumerateMediaDevices();
    this.audioInputs = lists.audioInputs;
    this.videoInputs = lists.videoInputs;
    this.audioOutputs = lists.audioOutputs;

    const audioId = this.cameraStream?.getAudioTracks()[0]?.getSettings().deviceId ?? "";
    const videoId = this.cameraStream?.getVideoTracks()[0]?.getSettings().deviceId ?? "";
    if (!this.selectedMicId) this.selectedMicId = audioId || lists.audioInputs[0]?.deviceId || "";
    if (!this.selectedCameraId)
      this.selectedCameraId = videoId || lists.videoInputs[0]?.deviceId || "";
    if (!this.selectedSpeakerId && lists.audioOutputs[0]?.deviceId) {
      this.selectedSpeakerId = lists.audioOutputs[0].deviceId;
    }
  };

  init = async (): Promise<void> => {
    const media = await acquireLocalMedia({
      audioDeviceId: this.selectedMicId || undefined,
      videoDeviceId: this.selectedCameraId || undefined
    });
    this.cameraStream = media.stream;
    this.muted = media.muted;
    this.videoOff = media.videoOff;
    this.mediaWarning = media.warning;
    await this.refreshDevices();
  };

  toggleMute = (): void => {
    if (!this.cameraStream) return;
    this.muted = !this.muted;
    setTrackKindEnabled(this.cameraStream, "audio", !this.muted);
    this.emitState();
  };

  toggleVideo = (): void => {
    if (!this.cameraStream) return;
    this.videoOff = !this.videoOff;
    setTrackKindEnabled(this.cameraStream, "video", !this.videoOff);
    this.emitState();
  };

  selectMic = async (deviceId: string): Promise<void> => {
    if (!deviceId || deviceId === this.selectedMicId) return;
    const nextTrack = await acquireSingleTrack("audio", deviceId);
    if (!nextTrack) return;

    nextTrack.enabled = !this.muted;
    this.cameraStream = swapStreamTrack(this.cameraStream, "audio", nextTrack);
    this.selectedMicId = deviceId;
    this.blur.syncAudioTracks(this.cameraStream);
    await this.callbacks.onTrackReplaced("audio", nextTrack);
  };

  private async applyCameraTrack(nextTrack: MediaStreamTrack): Promise<void> {
    nextTrack.enabled = !this.videoOff;
    this.cameraStream = swapStreamTrack(this.cameraStream, "video", nextTrack);
    let activeTrack: MediaStreamTrack = nextTrack;
    if (this.blur.enabled) {
      const blurred = await this.blur.enable(nextTrack, this.cameraStream);
      if (!blurred) this.mediaWarning = "Gagal mengaktifkan blur background.";
      activeTrack = blurred ?? nextTrack;
    }
    if (!this.screenSharing) await this.callbacks.onTrackReplaced("video", activeTrack);
  }

  selectCamera = async (deviceId: string): Promise<void> => {
    if (!deviceId || deviceId === this.selectedCameraId) return;
    const nextTrack = await acquireSingleTrack("video", deviceId);
    if (!nextTrack) return;
    this.selectedCameraId = deviceId;
    await this.applyCameraTrack(nextTrack);
  };

  reacquireCamera = async (participantCount = 2): Promise<void> => {
    if (!this.cameraStream || this.videoOff) return;
    const nextTrack = await acquireSingleTrack(
      "video",
      this.selectedCameraId || undefined,
      participantCount
    );
    if (nextTrack) await this.applyCameraTrack(nextTrack);
  };

  selectSpeaker = (deviceId: string): void => {
    this.selectedSpeakerId = deviceId;
  };

  toggleScreenShare = async (): Promise<void> => {
    if (this.screenSharing) {
      stopMediaStream(this.screenStream);
      this.screenStream = null;
      this.screenSharing = false;
      await this.callbacks.onTrackReplaced("video", this.activeCameraVideoTrack());
      this.emitState();
      return;
    }
    const display = await acquireScreenShare(() => {
      if (this.screenSharing) void this.toggleScreenShare();
    });
    const screenTrack = display?.getVideoTracks()[0];
    if (!display || !screenTrack) return;
    this.screenStream = display;
    this.screenSharing = true;
    await this.callbacks.onTrackReplaced("video", screenTrack);
    this.emitState();
  };

  toggleBlur = async (): Promise<void> => {
    const camTrack = this.cameraStream?.getVideoTracks()[0];
    if (this.blur.loading || !this.cameraStream || !camTrack) return;
    if (this.blur.enabled) {
      this.blur.stop();
      if (!this.screenSharing) await this.callbacks.onTrackReplaced("video", camTrack);
      return;
    }
    const blurred = await this.blur.enable(camTrack, this.cameraStream);
    if (!blurred) this.mediaWarning = "Gagal mengaktifkan blur background pada perangkat ini.";
    if (!this.screenSharing) await this.callbacks.onTrackReplaced("video", blurred ?? camTrack);
  };

  stopAll = (): void => {
    this.blur.stop();
    stopMediaStream(this.screenStream);
    this.screenStream = null;
    this.screenSharing = false;
    stopMediaStream(this.cameraStream);
    this.cameraStream = null;
  };
}
