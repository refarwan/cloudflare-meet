<script lang="ts">
  import Icon from "@iconify/svelte";

  import { getInitials } from "#lib/utils/initials.ts";

  import { applySpeakerSinkId } from "../utils/meet-media.ts";
  import { isPortraitViewport } from "../utils/video-quality.ts";
  import MeetAudioSpectrum from "./MeetAudioSpectrum.svelte";

  import type { PeerConnectionStatus } from "../types/meet.ts";

  interface Props {
    stream: MediaStream | null;
    displayName: string;
    isLocal?: boolean;
    muted?: boolean;
    videoOff?: boolean;
    speakerId?: string;
    connectionState?: PeerConnectionStatus;
    speaking?: boolean;
    fitContainer?: boolean;
    compact?: boolean;
  }

  let {
    stream,
    displayName,
    isLocal = false,
    muted = false,
    videoOff = false,
    speakerId = "",
    connectionState,
    speaking = false,
    fitContainer = false,
    compact = false
  }: Props = $props();

  let videoEl = $state<HTMLVideoElement | null>(null);
  let videoPortrait = $state(false);
  let videoRatio = $state<number | null>(null);
  let viewportPortrait = $state(isPortraitViewport());

  const showVideo = $derived(Boolean(stream && !videoOff));
  const label = $derived(isLocal ? `${displayName || "Anda"} (Anda)` : displayName || "Peserta");
  const shouldContain = $derived(
    fitContainer && (videoPortrait !== viewportPortrait || (isLocal && viewportPortrait))
  );

  function syncVideoOrientation() {
    if (!videoEl || !videoEl.videoWidth || !videoEl.videoHeight) return;
    videoPortrait = videoEl.videoHeight > videoEl.videoWidth;
    videoRatio = videoEl.videoWidth / videoEl.videoHeight;
  }

  $effect(() => {
    if (typeof window === "undefined") return;
    const syncViewport = () => {
      viewportPortrait = isPortraitViewport();
    };
    window.addEventListener("resize", syncViewport);
    window.addEventListener("orientationchange", syncViewport);
    return () => {
      window.removeEventListener("resize", syncViewport);
      window.removeEventListener("orientationchange", syncViewport);
    };
  });

  $effect(() => {
    if (!videoEl) return;
    if (videoEl.srcObject !== stream) {
      videoEl.srcObject = stream;
    }
  });

  $effect(() => {
    if (!videoEl || isLocal || !speakerId) return;
    void applySpeakerSinkId(videoEl, speakerId);
  });
</script>

<div
  data-has-video={showVideo}
  data-speaking={speaking}
  data-fit={fitContainer}
  data-compact={compact}
  data-portrait={videoPortrait}
  style:aspect-ratio={!fitContainer && showVideo && videoRatio ? String(videoRatio) : undefined}
  class="group relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-2xl border border-gray-200 bg-gray-100 transition-colors data-[compact=true]:rounded-xl data-[compact=true]:border-2 data-[compact=true]:border-white/90 data-[fit=true]:aspect-auto data-[fit=true]:h-full data-[fit=true]:min-h-0 data-[has-video=true]:bg-gray-900 data-[compact=false]:data-[fit=false]:data-[portrait=true]:mx-auto data-[compact=false]:data-[fit=false]:data-[portrait=true]:max-h-[55dvh] data-[compact=false]:data-[fit=false]:data-[portrait=true]:w-auto data-[speaking=true]:border-theme-500 data-[speaking=true]:ring-2 data-[speaking=true]:ring-theme-500/35"
>
  <video
    bind:this={videoEl}
    autoplay
    playsinline
    muted={isLocal}
    onloadedmetadata={syncVideoOrientation}
    onresize={syncVideoOrientation}
    data-hidden={!showVideo}
    data-mirror={isLocal}
    data-contain={shouldContain}
    class="h-full w-full object-cover group-data-[fit=true]:absolute group-data-[fit=true]:inset-0 data-[contain=true]:object-contain data-[hidden=true]:hidden data-[mirror=true]:-scale-x-100"
  ></video>

  {#if !showVideo}
    <div
      class="flex flex-col items-center gap-3 px-4 text-center group-data-[compact=true]:gap-1.5 group-data-[compact=true]:px-2"
    >
      <div
        class="flex h-20 w-20 items-center justify-center rounded-full border border-theme-200 bg-theme-50 text-2xl font-bold text-theme-700 group-data-[compact=true]:h-11 group-data-[compact=true]:w-11 group-data-[compact=true]:text-sm"
      >
        {getInitials(displayName || "P")}
      </div>
      {#if !compact}
        <MeetAudioSpectrum {stream} {muted} />
      {/if}
    </div>
  {/if}

  {#if !isLocal && connectionState && connectionState !== "connected"}
    <div
      data-failed={connectionState === "failed"}
      class="absolute top-3 right-3 flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50/95 px-3 py-1 text-xs font-medium text-amber-700 data-[failed=true]:border-red-200 data-[failed=true]:bg-red-50/95 data-[failed=true]:text-red-600"
    >
      {#if connectionState === "failed"}
        <Icon icon="lucide:wifi-off" width="13" />
        <span>Koneksi terputus</span>
      {:else if connectionState === "reconnecting"}
        <Icon icon="lucide:loader-2" width="13" class="animate-spin" />
        <span>Menghubungkan ulang...</span>
      {:else}
        <Icon icon="lucide:loader-2" width="13" class="animate-spin" />
        <span>Menghubungkan...</span>
      {/if}
    </div>
  {/if}

  <div
    class="absolute bottom-3 left-3 flex items-center gap-2 rounded-full border border-gray-200 bg-white/90 px-3 py-1 text-xs font-medium text-gray-800 backdrop-blur-xs group-data-[compact=true]:bottom-1.5 group-data-[compact=true]:left-1.5 group-data-[compact=true]:gap-1.5 group-data-[compact=true]:px-2 group-data-[compact=true]:py-0.5 group-data-[compact=true]:text-[11px]"
  >
    {#if speaking && !muted}
      <span class="h-2 w-2 rounded-full bg-theme-500"></span>
    {/if}
    <span class="max-w-44 truncate group-data-[compact=true]:max-w-24">{label}</span>
    {#if muted}
      <Icon icon="lucide:mic-off" width="14" class="text-red-500" />
    {/if}
  </div>
</div>
