<script lang="ts">
  import Icon from "@iconify/svelte";

  interface Props {
    muted: boolean;
    videoOff: boolean;
    blurEnabled: boolean;
    blurLoading: boolean;
    onToggleMute: () => void;
    onToggleVideo: () => void;
    onToggleBlur: () => void;
    onOpenSettings: () => void;
  }

  let {
    muted,
    videoOff,
    blurEnabled,
    blurLoading,
    onToggleMute,
    onToggleVideo,
    onToggleBlur,
    onOpenSettings
  }: Props = $props();
</script>

<div class="flex flex-wrap items-center justify-center gap-2.5">
  <button
    type="button"
    onclick={onToggleMute}
    data-off={muted}
    class="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-gray-200 bg-white px-3.5 text-xs font-semibold text-gray-700 transition hover:bg-gray-100 data-[off=true]:border-red-600 data-[off=true]:bg-red-600 data-[off=true]:text-white data-[off=true]:hover:bg-red-700"
  >
    {#if muted}
      <Icon icon="lucide:mic-off" width="16" />
      <span>Mikrofon Mati</span>
    {:else}
      <Icon icon="lucide:mic" width="16" />
      <span>Mikrofon</span>
    {/if}
  </button>

  <button
    type="button"
    onclick={onToggleVideo}
    data-off={videoOff}
    class="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-gray-200 bg-white px-3.5 text-xs font-semibold text-gray-700 transition hover:bg-gray-100 data-[off=true]:border-red-600 data-[off=true]:bg-red-600 data-[off=true]:text-white data-[off=true]:hover:bg-red-700"
  >
    {#if videoOff}
      <Icon icon="lucide:video-off" width="16" />
      <span>Kamera Mati</span>
    {:else}
      <Icon icon="lucide:video" width="16" />
      <span>Kamera</span>
    {/if}
  </button>

  <button
    type="button"
    onclick={onToggleBlur}
    disabled={blurLoading || videoOff}
    data-active={blurEnabled}
    class="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-gray-200 bg-white px-3.5 text-xs font-semibold text-gray-700 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50 data-[active=true]:border-theme-600 data-[active=true]:bg-theme-600 data-[active=true]:text-white data-[active=true]:hover:bg-theme-700"
  >
    {#if blurLoading}
      <Icon icon="lucide:loader-2" width="16" class="animate-spin" />
    {:else}
      <Icon icon="lucide:sparkles" width="16" />
    {/if}
    <span>Blur BG</span>
  </button>

  <button
    type="button"
    onclick={onOpenSettings}
    class="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-gray-200 bg-white px-3.5 text-xs font-semibold text-gray-700 transition hover:bg-gray-100"
  >
    <Icon icon="lucide:sliders-horizontal" width="16" />
    <span>Perangkat</span>
  </button>
</div>
