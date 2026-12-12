<script lang="ts">
  interface Props {
    stream: MediaStream | null;
    muted?: boolean;
  }

  let { stream, muted = false }: Props = $props();

  const BAR_COUNT = 9;
  const MIN_HEIGHT = 18;

  let levels = $state<number[]>(Array.from({ length: BAR_COUNT }, () => MIN_HEIGHT));

  $effect(() => {
    const activeStream = stream;
    const isMuted = muted;

    if (typeof window === "undefined" || !activeStream || isMuted) {
      levels = Array.from({ length: BAR_COUNT }, () => MIN_HEIGHT);
      return;
    }

    const audioTracks = activeStream.getAudioTracks();
    if (audioTracks.length === 0) {
      levels = Array.from({ length: BAR_COUNT }, () => MIN_HEIGHT);
      return;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const audioCtx = new AudioCtx();
    const analyser = audioCtx.createAnalyser();
    analyser.fftSize = 64;
    analyser.smoothingTimeConstant = 0.72;

    const source = audioCtx.createMediaStreamSource(new MediaStream(audioTracks));
    source.connect(analyser);

    const dataArray = new Uint8Array(analyser.frequencyBinCount);
    let rafId = 0;

    const tick = () => {
      analyser.getByteFrequencyData(dataArray);
      const next: number[] = [];
      for (let i = 0; i < BAR_COUNT; i++) {
        const binIndex = Math.min(dataArray.length - 1, i + 1);
        const raw = dataArray[binIndex] ?? 0;
        const pct = Math.max(MIN_HEIGHT, Math.min(100, Math.round((raw / 220) * 100)));
        next.push(pct);
      }
      levels = next;
      rafId = requestAnimationFrame(tick);
    };

    void audioCtx.resume().catch(() => {});
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      source.disconnect();
      analyser.disconnect();
      void audioCtx.close().catch(() => {});
    };
  });
</script>

<div
  class="flex h-8 items-center justify-center gap-1"
  aria-label={muted ? "Mikrofon mati" : "Gelombang suara"}
>
  {#each levels as level, idx (idx)}
    <span
      data-muted={muted}
      style="height: {level}%"
      class="w-1 rounded-full bg-theme-500 transition-[height] duration-75 data-[muted=true]:bg-gray-300"
    ></span>
  {/each}
</div>
