<script lang="ts">
  import { onMount } from "svelte";
  import Icon from "@iconify/svelte";

  import { goto } from "$app/navigation";
  import { resolve } from "$app/paths";

  import Textfield from "#lib/components/Textfield.svelte";
  import WhiteButton from "#lib/components/WhiteButton.svelte";

  import MeetCreateForm from "./components/MeetCreateForm.svelte";
  import { ID_ID as t } from "./i18n/id-ID.ts";
  import {
    createVideoCallRoom,
    extractRoomIdInput,
    fetchVideoCallRoom,
    generateRandomRoomCode,
    getMeetErrorMessage
  } from "./utils/meet-api.ts";

  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();

  const MIN_PARTICIPANTS = 2;
  const MAX_PARTICIPANTS = 6;
  const CUSTOM_CODE_REGEX = /^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])?$/;

  let roomInput = $state("");
  let roomTitleInput = $state("");
  let customRoomIdInput = $state("");
  let maxParticipantsInput = $state("2");
  let creating = $state(false);
  let joining = $state(false);
  let errorMessage = $state<string | null>(null);

  onMount(() => {
    if (data.isAdmin && !customRoomIdInput) {
      customRoomIdInput = generateRandomRoomCode();
    }
  });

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
      errorMessage = getMeetErrorMessage(err, t.createRoomError);
    } finally {
      creating = false;
    }
  }

  async function handleJoinRoom(e: Event) {
    e.preventDefault();
    const roomId = extractRoomIdInput(roomInput);
    if (!roomId) {
      errorMessage = t.emptyRoomInputError;
      return;
    }

    joining = true;
    errorMessage = null;
    try {
      const room = await fetchVideoCallRoom(roomId);
      if (!room) {
        errorMessage = t.roomNotFoundError;
        return;
      }
      await goto(resolve("/meet/[roomId]", { roomId: room.roomId }));
    } catch {
      errorMessage = t.checkRoomError;
    } finally {
      joining = false;
    }
  }
</script>

<svelte:head>
  <title>{t.pageTitle} · {t.brandFallback}</title>
</svelte:head>

<main class="flex min-h-screen w-full items-center justify-center bg-gray-50/80 p-4 sm:p-6 lg:p-8">
  <div class="w-full max-w-lg rounded-3xl border border-gray-200/80 bg-white p-6 sm:p-10">
    <div class="mb-5 flex justify-center">
      <div class="flex h-11 w-11 items-center justify-center rounded-xl bg-theme-600 text-white">
        <Icon icon="lucide:video" width="22" />
      </div>
    </div>

    <div class="text-center">
      <h1 class="text-xl font-bold text-gray-900">{t.heading}</h1>
      <p class="mt-1.5 text-sm text-gray-500">{t.subtitle}</p>
    </div>

    {#if errorMessage}
      <div
        class="mt-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-600"
      >
        <Icon icon="lucide:alert-circle" width="16" class="mt-0.5 shrink-0" />
        <span>{errorMessage}</span>
      </div>
    {/if}

    {#if data.isAdmin}
      <MeetCreateForm
        roomTitle={roomTitleInput}
        customRoomId={customRoomIdInput}
        maxParticipants={maxParticipantsInput}
        {creating}
        disabled={joining}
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

      <div class="my-6 flex items-center gap-3">
        <div class="h-px flex-1 bg-gray-200"></div>
        <span class="text-xs font-medium text-gray-400">{t.orJoinRoom}</span>
        <div class="h-px flex-1 bg-gray-200"></div>
      </div>
    {/if}

    <form
      onsubmit={handleJoinRoom}
      data-is-admin={data.isAdmin}
      class="flex flex-col gap-2.5 data-[is-admin=false]:mt-6 sm:flex-row"
    >
      <Textfield bind:value={roomInput} placeholder={t.joinPlaceholder} class="flex-1" />
      <WhiteButton type="submit" loading={joining} disabled={creating} class="h-12 rounded-xl px-5">
        <Icon icon="lucide:log-in" width="16" />
        <span>{t.joinButton}</span>
      </WhiteButton>
    </form>

    <div class="mt-6 flex items-center justify-center gap-4 text-xs font-medium text-gray-500">
      {#if data.isAdmin}
        <a
          href={resolve("/dashboard")}
          class="inline-flex items-center gap-1.5 transition hover:text-gray-900"
        >
          <Icon icon="lucide:layout-dashboard" width="14" />
          <span>Dashboard Admin</span>
        </a>
      {:else}
        <a
          href={resolve("/login")}
          class="inline-flex items-center gap-1.5 transition hover:text-gray-900"
        >
          <Icon icon="lucide:shield-check" width="14" />
          <span>Login Admin untuk Buat Room</span>
        </a>
      {/if}
    </div>
  </div>
</main>
