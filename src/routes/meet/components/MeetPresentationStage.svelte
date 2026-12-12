<script lang="ts">
  import Icon from "@iconify/svelte";

  import { applySpeakerSinkId } from "../utils/meet-media.ts";

  interface Props {
    stream: MediaStream;
    presenterName: string;
    isLocal: boolean;
    speakerId?: string;
    onStopPresenting?: () => void;
  }

  let { stream, presenterName, isLocal, speakerId = "", onStopPresenting }: Props = $props();

  let videoEl = $state<HTMLVideoElement | null>(null);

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
  class="flex h-full min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white"
>
  <div
    class="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-gray-200 bg-white px-4 py-2.5"
  >
    <div class="flex items-center gap-2 text-xs font-semibold text-gray-800">
      <Icon icon="lucide:monitor-up" width="16" class="text-theme-600" />
      <span>
        {#if isLocal}
          Anda sedang mempresentasikan layar
        {:else}
          {presenterName} sedang mempresentasikan layar
        {/if}
      </span>
    </div>

    {#if isLocal && onStopPresenting}
      <button
        type="button"
        onclick={onStopPresenting}
        class="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-red-600 px-3 text-xs font-semibold text-white transition hover:bg-red-700"
      >
        <Icon icon="lucide:monitor-off" width="14" />
        <span>Hentikan Presentasi</span>
      </button>
    {/if}
  </div>

  <div class="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-gray-900">
    <video
      bind:this={videoEl}
      autoplay
      playsinline
      muted={isLocal}
      class="h-full w-full object-contain"
    ></video>
  </div>
</div>
