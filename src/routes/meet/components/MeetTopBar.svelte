<script lang="ts">
  import { onDestroy } from "svelte";
  import Icon from "@iconify/svelte";

  import WhiteButton from "#lib/components/WhiteButton.svelte";

  interface Props {
    roomId: string;
    roomTitle: string;
    totalParticipants: number;
    maxParticipants: number;
  }

  let { roomId, roomTitle, totalParticipants, maxParticipants }: Props = $props();

  let copied = $state(false);
  let elapsedSeconds = $state(0);

  const timer = setInterval(() => {
    elapsedSeconds += 1;
  }, 1000);

  onDestroy(() => {
    clearInterval(timer);
  });

  const formattedDuration = $derived.by(() => {
    const mins = Math.floor(elapsedSeconds / 60);
    const secs = elapsedSeconds % 60;
    const hrs = Math.floor(mins / 60);
    const pad = (n: number) => String(n).padStart(2, "0");
    if (hrs > 0) return `${pad(hrs)}:${pad(mins % 60)}:${pad(secs)}`;
    return `${pad(mins)}:${pad(secs)}`;
  });

  async function copyLink() {
    if (typeof window === "undefined") return;
    try {
      await navigator.clipboard.writeText(window.location.href);
      copied = true;
      setTimeout(() => {
        copied = false;
      }, 2000);
    } catch {
      // Abaikan
    }
  }
</script>

<header
  class="flex shrink-0 items-center justify-between border-b border-gray-200 bg-white px-4 py-3 sm:px-6"
>
  <div class="flex items-center gap-3">
    <div class="flex h-8 w-8 items-center justify-center rounded-lg bg-theme-50 text-theme-600">
      <Icon icon="lucide:video" width="18" />
    </div>

    <div class="min-w-0">
      <h1 class="truncate text-sm font-bold text-gray-900">{roomTitle || "Video Call"}</h1>
      <div class="flex items-center gap-2">
        <span class="font-mono text-xs text-gray-500">{roomId}</span>
        <span
          class="rounded-md border border-gray-200 bg-gray-100 px-1.5 py-0.5 font-mono text-[11px] text-gray-600"
        >
          {formattedDuration}
        </span>
      </div>
    </div>
  </div>

  <div class="flex items-center gap-2.5">
    <div
      class="inline-flex h-9 items-center gap-1.5 rounded-lg border border-gray-200 bg-gray-50 px-3 text-xs font-semibold text-gray-700"
    >
      <Icon icon="lucide:users" width="14" class="text-theme-600" />
      <span>{totalParticipants}/{maxParticipants}</span>
    </div>

    <WhiteButton onclick={copyLink} class="h-9 px-3 text-xs">
      {#if copied}
        <Icon icon="lucide:check" width="14" class="text-theme-600" />
        <span>Disalin</span>
      {:else}
        <Icon icon="lucide:copy" width="14" />
        <span class="hidden sm:inline">Salin Link</span>
      {/if}
    </WhiteButton>
  </div>
</header>
