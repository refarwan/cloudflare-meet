<script lang="ts">
  import Icon from "@iconify/svelte";

  import { resolve } from "$app/paths";

  import FilledButton from "#lib/components/FilledButton.svelte";
  import Textfield from "#lib/components/Textfield.svelte";
  import WhiteButton from "#lib/components/WhiteButton.svelte";

  import MeetPreJoinControls from "./MeetPreJoinControls.svelte";
  import MeetVideoTile from "./MeetVideoTile.svelte";

  interface Props {
    roomId: string;
    roomTitle: string;
    participantCount: number;
    maxParticipants: number;
    displayName: string;
    localStream: MediaStream | null;
    muted: boolean;
    videoOff: boolean;
    blurEnabled: boolean;
    blurLoading: boolean;
    mediaWarning: string | null;
    errorMessage: string | null;
    onNameChange: (value: string) => void;
    onToggleMute: () => void;
    onToggleVideo: () => void;
    onToggleBlur: () => void;
    onOpenSettings: () => void;
    onJoin: () => void;
  }

  let {
    roomId,
    roomTitle,
    participantCount,
    maxParticipants,
    displayName,
    localStream,
    muted,
    videoOff,
    blurEnabled,
    blurLoading,
    mediaWarning,
    errorMessage,
    onNameChange,
    onToggleMute,
    onToggleVideo,
    onToggleBlur,
    onOpenSettings,
    onJoin
  }: Props = $props();

  let copied = $state(false);

  async function copyInviteLink() {
    if (typeof window === "undefined") return;
    try {
      await navigator.clipboard.writeText(window.location.href);
      copied = true;
      setTimeout(() => {
        copied = false;
      }, 2000);
    } catch {
      // Abaikan jika clipboard diblokir
    }
  }
</script>

<div class="mx-auto flex min-h-screen w-full max-w-5xl flex-col justify-center px-4 py-8 sm:px-6">
  <div class="mb-6 flex items-center justify-between">
    <a
      href={resolve("/meet")}
      class="inline-flex items-center gap-2 text-sm font-medium text-gray-600 transition hover:text-gray-900"
    >
      <Icon icon="lucide:arrow-left" width="16" />
      <span>Kembali</span>
    </a>

    <WhiteButton onclick={copyInviteLink} class="h-9 px-3 text-xs">
      {#if copied}
        <Icon icon="lucide:check" width="14" class="text-theme-600" />
        <span>Link Disalin</span>
      {:else}
        <Icon icon="lucide:link" width="14" />
        <span>{roomId}</span>
      {/if}
    </WhiteButton>
  </div>

  <div class="grid gap-6 lg:grid-cols-12 lg:items-center">
    <div class="space-y-4 lg:col-span-7">
      <MeetVideoTile
        stream={localStream}
        displayName={displayName || "Anda"}
        isLocal={true}
        {muted}
        {videoOff}
      />

      <MeetPreJoinControls
        {muted}
        {videoOff}
        {blurEnabled}
        {blurLoading}
        {onToggleMute}
        {onToggleVideo}
        {onToggleBlur}
        {onOpenSettings}
      />
    </div>

    <div class="rounded-3xl border border-gray-200/80 bg-white p-6 sm:p-8 lg:col-span-5">
      <h1 class="text-xl font-bold text-gray-900">{roomTitle || "Siap Bergabung?"}</h1>
      <p class="mt-1.5 text-sm text-gray-500">
        {#if participantCount >= maxParticipants}
          Room sudah penuh (maksimal {maxParticipants} peserta).
        {:else if participantCount > 0}
          Saat ini ada {participantCount} dari {maxParticipants} peserta di dalam room.
        {:else}
          Anda adalah peserta pertama (kuota {maxParticipants} peserta).
        {/if}
      </p>

      {#if mediaWarning}
        <div
          class="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-700"
        >
          <Icon icon="lucide:alert-triangle" width="16" class="mt-0.5 shrink-0" />
          <span>{mediaWarning}</span>
        </div>
      {/if}

      {#if errorMessage}
        <div
          class="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-600"
        >
          <Icon icon="lucide:alert-circle" width="16" class="mt-0.5 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      {/if}

      <div class="mt-5">
        <Textfield
          id="meet-display-name"
          label="Nama Tampilan"
          value={displayName}
          placeholder="Masukkan nama Anda (opsional)"
          oninput={(e) => onNameChange((e.currentTarget as HTMLInputElement).value.slice(0, 40))}
          onkeydown={(e) => {
            if (e.key === "Enter" && participantCount < maxParticipants) onJoin();
          }}
        />
      </div>

      <FilledButton onclick={onJoin} disabled={participantCount >= maxParticipants} class="mt-5">
        <Icon icon="lucide:video" width="18" />
        <span>
          {participantCount >= maxParticipants ? "Room Sudah Penuh" : "Gabung Room Sekarang"}
        </span>
      </FilledButton>

      <p class="mt-4 text-center text-xs text-gray-400">
        Room bersifat sementara dan otomatis dihapus saat semua peserta keluar.
      </p>
    </div>
  </div>
</div>
