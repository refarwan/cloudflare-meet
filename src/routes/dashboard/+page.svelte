<script lang="ts">
  import { onMount } from "svelte";
  import Icon from "@iconify/svelte";

  import { goto } from "$app/navigation";
  import { resolve } from "$app/paths";

  import MeetCreateForm from "../meet/components/MeetCreateForm.svelte";
  import {
    createVideoCallRoom,
    deleteVideoCallRoom,
    generateRandomRoomCode,
    getMeetErrorMessage
  } from "../meet/utils/meet-api.ts";
  import AccountSettingsCard from "./components/AccountSettingsCard.svelte";
  import ActiveRoomList from "./components/ActiveRoomList.svelte";
  import DashboardHeader from "./components/DashboardHeader.svelte";
  import TurnSettingsCard from "./components/TurnSettingsCard.svelte";

  import type { VideoCallRoomInfo } from "../meet/types/meet.ts";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();

  const MIN_PARTICIPANTS = 2;
  const MAX_PARTICIPANTS = 6;
  const CUSTOM_CODE_REGEX = /^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])?$/;

  let currentUser = $derived<AuthUser | null>(data.user);
  let rooms = $derived<VideoCallRoomInfo[]>(data.rooms);
  let roomTitleInput = $state("");
  let customRoomIdInput = $state("");
  let maxParticipantsInput = $state("2");
  let creating = $state(false);
  let refreshing = $state(false);
  let deletingId = $state<string | null>(null);
  let loggingOut = $state(false);
  let errorMessage = $state<string | null>(null);

  onMount(() => {
    if (!customRoomIdInput) customRoomIdInput = generateRandomRoomCode();
  });

  async function refreshRooms() {
    refreshing = true;
    try {
      const res = await fetch("/api/meet/rooms");
      if (res.ok) {
        const body = (await res.json()) as { data: VideoCallRoomInfo[] };
        rooms = body.data;
      }
    } finally {
      refreshing = false;
    }
  }

  async function handleCreateRoom() {
    const parsedQuota = Number(maxParticipantsInput);
    if (
      !maxParticipantsInput ||
      !Number.isInteger(parsedQuota) ||
      parsedQuota < MIN_PARTICIPANTS ||
      parsedQuota > MAX_PARTICIPANTS
    ) {
      errorMessage = `Jumlah peserta harus antara ${MIN_PARTICIPANTS} sampai ${MAX_PARTICIPANTS} orang.`;
      return;
    }

    const cleanedCode = customRoomIdInput.replace(/^-+|-+$/g, "");
    if (cleanedCode && (cleanedCode.length < 3 || !CUSTOM_CODE_REGEX.test(cleanedCode))) {
      errorMessage = "Kode meet harus 3–40 karakter (huruf, angka, dan tanda hubung -).";
      return;
    }

    creating = true;
    errorMessage = null;
    try {
      const room = await createVideoCallRoom({
        roomId: cleanedCode || undefined,
        title: roomTitleInput,
        maxParticipants: parsedQuota
      });
      await goto(resolve("/meet/[roomId]", { roomId: room.roomId }));
    } catch (err) {
      errorMessage = getMeetErrorMessage(err, "Gagal membuat room video call.");
    } finally {
      creating = false;
    }
  }

  async function handleDeleteRoom(roomId: string) {
    deletingId = roomId;
    errorMessage = null;
    try {
      await deleteVideoCallRoom(roomId);
      rooms = rooms.filter((r) => r.roomId !== roomId);
    } catch (err) {
      errorMessage = getMeetErrorMessage(err, "Gagal menghapus room.");
    } finally {
      deletingId = null;
    }
  }

  async function handleLogout() {
    loggingOut = true;
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      await goto(resolve("/login"));
    } finally {
      loggingOut = false;
    }
  }
</script>

<svelte:head>
  <title>Dashboard Admin · Cloudflare Meet</title>
</svelte:head>

<div class="min-h-screen bg-gray-50/80">
  <DashboardHeader adminName={currentUser?.name ?? "Admin"} {loggingOut} onLogout={handleLogout} />

  <main class="mx-auto grid max-w-6xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-12">
    <section class="rounded-3xl border border-gray-200/80 bg-white p-6 sm:p-8 lg:col-span-5">
      <h2 class="text-base font-bold text-gray-900">Buat Room Baru</h2>
      <p class="mt-1 text-xs text-gray-500">
        Hanya admin yang dapat membuat room. Bagikan link room kepada peserta.
      </p>

      {#if errorMessage}
        <div
          class="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-600"
        >
          <Icon icon="lucide:alert-circle" width="16" class="mt-0.5 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      {/if}

      <MeetCreateForm
        roomTitle={roomTitleInput}
        customRoomId={customRoomIdInput}
        maxParticipants={maxParticipantsInput}
        {creating}
        disabled={false}
        onTitleChange={(val) => {
          roomTitleInput = val;
        }}
        onRoomIdChange={(val) => {
          customRoomIdInput = val;
        }}
        onRegenerateRoomId={() => {
          customRoomIdInput = generateRandomRoomCode();
        }}
        onMaxParticipantsChange={(val) => {
          maxParticipantsInput = val;
        }}
        onSubmit={handleCreateRoom}
      />
    </section>

    <div class="space-y-6 lg:col-span-7">
      <ActiveRoomList
        {rooms}
        {deletingId}
        {refreshing}
        onDelete={handleDeleteRoom}
        onRefresh={refreshRooms}
      />

      <TurnSettingsCard
        initialTokenId={data.turnSettings.tokenId}
        initialHasApiToken={data.turnSettings.hasApiToken}
      />

      <AccountSettingsCard
        initialUsername={currentUser?.username ?? "admin"}
        initialName={currentUser?.name ?? "Administrator"}
        onUpdated={(user) => {
          currentUser = user;
        }}
      />
    </div>
  </main>
</div>
