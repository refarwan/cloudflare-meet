export interface AudioSourceInput {
  id: string;
  stream: MediaStream | null;
  muted: boolean;
}

interface TrackedAnalyser {
  id: string;
  stream: MediaStream;
  source: MediaStreamAudioSourceNode;
  analyser: AnalyserNode;
  data: Uint8Array<ArrayBuffer>;
}

const SPEECH_THRESHOLD = 14;
const SWITCH_HOLD_MS = 1800;
const POLL_INTERVAL_MS = 160;

export class ActiveSpeakerDetector {
  private audioCtx: AudioContext | null = null;
  private tracked = new Map<string, TrackedAnalyser>();
  private timer: ReturnType<typeof setInterval> | null = null;
  private currentSpeakerId: string | null = null;
  private lastSwitchAt = 0;
  private onUpdate: (activeSpeakerId: string | null, speakingIds: Set<string>) => void;

  constructor(onUpdate: (activeSpeakerId: string | null, speakingIds: Set<string>) => void) {
    this.onUpdate = onUpdate;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (this.audioCtx) return this.audioCtx;
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    this.audioCtx = new Ctx();
    return this.audioCtx;
  }

  updateSources(inputs: AudioSourceInput[]): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const validIds = new Set<string>();
    for (const item of inputs) {
      const hasAudio = Boolean(item.stream && !item.muted && item.stream.getAudioTracks().length);
      if (!hasAudio || !item.stream) continue;
      validIds.add(item.id);

      const existing = this.tracked.get(item.id);
      if (existing && existing.stream === item.stream) continue;
      if (existing) this.removeTracked(item.id);

      try {
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.65;
        const source = ctx.createMediaStreamSource(new MediaStream(item.stream.getAudioTracks()));
        source.connect(analyser);
        this.tracked.set(item.id, {
          id: item.id,
          stream: item.stream,
          source,
          analyser,
          data: new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount))
        });
      } catch {
        // Abaikan jika stream tidak bisa dianalisis
      }
    }

    for (const id of Array.from(this.tracked.keys())) {
      if (!validIds.has(id)) this.removeTracked(id);
    }

    if (this.tracked.size > 0 && !this.timer) {
      void ctx.resume().catch(() => {});
      this.timer = setInterval(() => this.poll(), POLL_INTERVAL_MS);
    } else if (this.tracked.size === 0 && this.timer) {
      clearInterval(this.timer);
      this.timer = null;
      this.onUpdate(this.currentSpeakerId, new Set());
    }
  }

  private poll(): void {
    let loudestId: string | null = null;
    let loudestLevel = SPEECH_THRESHOLD;
    const speakingIds = new Set<string>();

    for (const entry of this.tracked.values()) {
      entry.analyser.getByteFrequencyData(entry.data);
      let sum = 0;
      for (let i = 0; i < entry.data.length; i++) sum += entry.data[i];
      const avg = sum / entry.data.length;

      if (avg >= SPEECH_THRESHOLD) {
        speakingIds.add(entry.id);
        if (avg > loudestLevel) {
          loudestLevel = avg;
          loudestId = entry.id;
        }
      }
    }

    const now = Date.now();
    if (loudestId) {
      const canSwitch =
        !this.currentSpeakerId ||
        this.currentSpeakerId === loudestId ||
        now - this.lastSwitchAt >= SWITCH_HOLD_MS;
      if (canSwitch) {
        this.currentSpeakerId = loudestId;
        this.lastSwitchAt = now;
      }
    }

    this.onUpdate(this.currentSpeakerId, speakingIds);
  }

  private removeTracked(id: string): void {
    const entry = this.tracked.get(id);
    if (!entry) return;
    entry.source.disconnect();
    entry.analyser.disconnect();
    this.tracked.delete(id);
  }

  destroy(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    for (const id of Array.from(this.tracked.keys())) this.removeTracked(id);
    if (this.audioCtx) {
      void this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
  }
}
