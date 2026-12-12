<script lang="ts">
  import Icon from "@iconify/svelte";

  interface Props {
    muted: boolean;
    videoOff: boolean;
    screenSharing: boolean;
    canScreenShare: boolean;
    blurEnabled: boolean;
    blurLoading: boolean;
    isFullscreen: boolean;
    onToggleMute: () => void;
    onToggleVideo: () => void;
    onToggleScreenShare: () => void;
    onToggleBlur: () => void;
    onToggleFullscreen: () => void;
    onOpenSettings: () => void;
    onLeave: () => void;
  }

  let {
    muted,
    videoOff,
    screenSharing,
    canScreenShare,
    blurEnabled,
    blurLoading,
    isFullscreen,
    onToggleMute,
    onToggleVideo,
    onToggleScreenShare,
    onToggleBlur,
    onToggleFullscreen,
    onOpenSettings,
    onLeave
  }: Props = $props();
</script>

<footer
  class="flex shrink-0 items-center justify-center gap-3 border-t border-gray-200 bg-white px-4 py-3.5"
>
  <button
    type="button"
    onclick={onToggleMute}
    title={muted ? "Aktifkan Mikrofon" : "Matikan Mikrofon"}
    data-off={muted}
    class="flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border border-gray-200 bg-gray-100 text-gray-700 transition hover:bg-gray-200 data-[off=true]:border-red-600 data-[off=true]:bg-red-600 data-[off=true]:text-white data-[off=true]:hover:bg-red-700"
  >
    {#if muted}
      <Icon icon="lucide:mic-off" width="20" />
    {:else}
      <Icon icon="lucide:mic" width="20" />
    {/if}
  </button>

  <button
    type="button"
    onclick={onToggleVideo}
    title={videoOff ? "Aktifkan Kamera" : "Matikan Kamera"}
    data-off={videoOff}
    class="flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border border-gray-200 bg-gray-100 text-gray-700 transition hover:bg-gray-200 data-[off=true]:border-red-600 data-[off=true]:bg-red-600 data-[off=true]:text-white data-[off=true]:hover:bg-red-700"
  >
    {#if videoOff}
      <Icon icon="lucide:video-off" width="20" />
    {:else}
      <Icon icon="lucide:video" width="20" />
    {/if}
  </button>

  {#if canScreenShare}
    <button
      type="button"
      onclick={onToggleScreenShare}
      title={screenSharing ? "Hentikan Presentasi" : "Presentasikan Layar"}
      data-active={screenSharing}
      class="flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border border-gray-200 bg-gray-100 text-gray-700 transition hover:bg-gray-200 data-[active=true]:border-theme-600 data-[active=true]:bg-theme-600 data-[active=true]:text-white data-[active=true]:hover:bg-theme-700"
    >
      {#if screenSharing}
        <Icon icon="lucide:monitor-off" width="20" />
      {:else}
        <Icon icon="lucide:monitor-up" width="20" />
      {/if}
    </button>
  {/if}

  <button
    type="button"
    onclick={onToggleBlur}
    disabled={blurLoading || videoOff}
    title={blurEnabled ? "Matikan Blur Background" : "Aktifkan Blur Background"}
    data-active={blurEnabled}
    class="flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border border-gray-200 bg-gray-100 text-gray-700 transition hover:bg-gray-200 disabled:cursor-not-allowed disabled:opacity-50 data-[active=true]:border-theme-600 data-[active=true]:bg-theme-600 data-[active=true]:text-white data-[active=true]:hover:bg-theme-700"
  >
    {#if blurLoading}
      <Icon icon="lucide:loader-2" width="20" class="animate-spin" />
    {:else}
      <Icon icon="lucide:sparkles" width="20" />
    {/if}
  </button>

  <button
    type="button"
    onclick={onToggleFullscreen}
    title={isFullscreen ? "Keluar Layar Penuh" : "Layar Penuh"}
    data-active={isFullscreen}
    class="flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border border-gray-200 bg-gray-100 text-gray-700 transition hover:bg-gray-200 data-[active=true]:border-theme-600 data-[active=true]:bg-theme-600 data-[active=true]:text-white data-[active=true]:hover:bg-theme-700"
  >
    {#if isFullscreen}
      <Icon icon="lucide:minimize-2" width="20" />
    {:else}
      <Icon icon="lucide:maximize-2" width="20" />
    {/if}
  </button>

  <button
    type="button"
    onclick={onOpenSettings}
    title="Pengaturan Perangkat"
    class="flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border border-gray-200 bg-gray-100 text-gray-700 transition hover:bg-gray-200"
  >
    <Icon icon="lucide:sliders-horizontal" width="20" />
  </button>

  <button
    type="button"
    onclick={onLeave}
    title="Keluar dari Room"
    class="inline-flex h-12 cursor-pointer items-center gap-2 rounded-full bg-red-600 px-5 text-sm font-semibold text-white transition hover:bg-red-700"
  >
    <Icon icon="lucide:phone-off" width="18" />
    <span class="hidden sm:inline">Keluar</span>
  </button>
</footer>
