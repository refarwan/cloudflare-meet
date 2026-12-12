<script lang="ts">
  import Icon from "@iconify/svelte";

  import { resolve } from "$app/paths";

  import WhiteButton from "#lib/components/WhiteButton.svelte";

  import type { VideoCallRoomInfo } from "../../meet/types/meet.ts";

  interface Props {
    rooms: VideoCallRoomInfo[];
    deletingId: string | null;
    onDelete: (roomId: string) => void;
    onRefresh: () => void;
    refreshing: boolean;
  }

  let { rooms, deletingId, onDelete, onRefresh, refreshing }: Props = $props();

  let copiedId = $state<string | null>(null);

  async function copyRoomLink(roomId: string) {
    if (typeof window === "undefined") return;
    const url = `${window.location.origin}/meet/${encodeURIComponent(roomId)}`;
    try {
      await navigator.clipboard.writeText(url);
      copiedId = roomId;
      setTimeout(() => {
        if (copiedId === roomId) copiedId = null;
      }, 2000);
    } catch {
      // Abaikan
    }
  }
</script>

<section class="rounded-3xl border border-gray-200/80 bg-white p-6 sm:p-8">
  <div class="mb-5 flex items-center justify-between gap-3">
    <div>
      <h2 class="text-base font-bold text-gray-900">Room Aktif</h2>
      <p class="text-xs text-gray-500">Daftar room yang saat ini tersedia di database D1.</p>
    </div>

    <WhiteButton onclick={onRefresh} loading={refreshing} class="h-9 px-3 text-xs">
      <Icon icon="lucide:refresh-cw" width="14" />
      <span>Segarkan</span>
    </WhiteButton>
  </div>

  {#if rooms.length === 0}
    <div
      class="flex flex-col items-center justify-center rounded-2xl border border-dashed border-gray-200 bg-gray-50/70 px-4 py-10 text-center"
    >
      <div class="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-gray-400">
        <Icon icon="lucide:video-off" width="22" />
      </div>
      <p class="mt-3 text-sm font-medium text-gray-700">Belum ada room aktif</p>
      <p class="mt-1 text-xs text-gray-500">Buat room baru menggunakan formulir di samping.</p>
    </div>
  {:else}
    <div class="space-y-3">
      {#each rooms as room (room.roomId)}
        <div
          class="flex flex-col justify-between gap-3 rounded-2xl border border-gray-200 bg-gray-50/60 p-4 sm:flex-row sm:items-center"
        >
          <div class="min-w-0">
            <h3 class="truncate text-sm font-semibold text-gray-900">{room.title}</h3>
            <div class="mt-1 flex flex-wrap items-center gap-2 text-xs text-gray-500">
              <span class="font-mono text-gray-700">{room.roomId}</span>
              <span class="inline-flex items-center gap-1">
                <Icon icon="lucide:users" width="13" class="text-theme-600" />
                {room.participantCount}/{room.maxParticipants}
              </span>
            </div>
          </div>

          <div class="flex shrink-0 items-center gap-2">
            <WhiteButton onclick={() => copyRoomLink(room.roomId)} class="h-9 px-3 text-xs">
              {#if copiedId === room.roomId}
                <Icon icon="lucide:check" width="14" class="text-theme-600" />
                <span>Disalin</span>
              {:else}
                <Icon icon="lucide:copy" width="14" />
                <span>Salin Link</span>
              {/if}
            </WhiteButton>

            <a
              href={resolve("/meet/[roomId]", { roomId: room.roomId })}
              class="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-theme-600 px-3 text-xs font-semibold text-white transition hover:bg-theme-700"
            >
              <Icon icon="lucide:video" width="14" />
              <span>Masuk</span>
            </a>

            <button
              type="button"
              onclick={() => onDelete(room.roomId)}
              disabled={deletingId === room.roomId}
              class="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-red-200 bg-red-50 text-red-600 transition hover:bg-red-100 disabled:opacity-50"
              aria-label="Hapus room"
            >
              <Icon icon="lucide:trash-2" width="14" />
            </button>
          </div>
        </div>
      {/each}
    </div>
  {/if}
</section>
