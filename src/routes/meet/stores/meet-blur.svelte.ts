import { createBackgroundBlurProcessor } from "../utils/background-blur.ts";

import type { BackgroundBlurProcessor } from "../utils/background-blur.ts";

export class MeetBlurState {
  enabled = $state(false);
  loading = $state(false);
  blurredStream = $state<MediaStream | null>(null);
  private processor = $state<BackgroundBlurProcessor | null>(null);

  get videoTrack(): MediaStreamTrack | null {
    return this.enabled && this.processor ? this.processor.videoTrack : null;
  }

  syncAudioTracks(cameraStream: MediaStream | null): void {
    if (!this.enabled || !this.processor || !cameraStream) return;
    this.blurredStream = new MediaStream([
      this.processor.videoTrack,
      ...cameraStream.getAudioTracks()
    ]);
  }

  async enable(
    videoTrack: MediaStreamTrack,
    cameraStream: MediaStream | null
  ): Promise<MediaStreamTrack | null> {
    this.stop();
    this.loading = true;
    try {
      const proc = await createBackgroundBlurProcessor(videoTrack);
      this.processor = proc;
      this.blurredStream = new MediaStream([
        proc.videoTrack,
        ...(cameraStream?.getAudioTracks() ?? [])
      ]);
      this.enabled = true;
      return proc.videoTrack;
    } catch (err) {
      console.error("[Meet] Gagal mengaktifkan blur background:", err);
      this.enabled = false;
      return null;
    } finally {
      this.loading = false;
    }
  }

  stop(): void {
    this.processor?.stop();
    this.processor = null;
    this.blurredStream = null;
    this.enabled = false;
  }
}
