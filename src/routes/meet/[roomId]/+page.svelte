<script lang="ts">
  import { onDestroy } from "svelte";
  import Icon from "@iconify/svelte";

  import { goto } from "$app/navigation";
  import { resolve } from "$app/paths";
  import { page } from "$app/state";

  import MeetDeviceSettings from "../components/MeetDeviceSettings.svelte";
  import MeetInCallView from "../components/MeetInCallView.svelte";
  import MeetPreJoin from "../components/MeetPreJoin.svelte";
  import MeetStatusCard from "../components/MeetStatusCard.svelte";
  import { ID_ID as t } from "../i18n/id-ID.ts";
  import { createMeetRoomController } from "../stores/meet-room.svelte.ts";
  import { createVideoCallRoom, saveMeetName } from "../utils/meet-api.ts";
  import { isPortraitViewport } from "../utils/video-quality.ts";

  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();

  const roomId = $derived(page.params.roomId ?? "");
  const meet = createMeetRoomController(() => roomId);

  let creatingNew = $state(false);
  let showDeviceSettings = $state(false);

  $effect(() => {
    if (roomId) {
      void meet.checkAndPrepare();
    }
  });

  $effect(() => {
    if (typeof navigator === "undefined" || !navigator.mediaDevices) return;
    const onChange = () => void meet.devices.refreshDevices();
    navigator.mediaDevices.addEventListener("devicechange", onChange);
    return () => navigator.mediaDevices.removeEventListener("devicechange", onChange);
  });

  $effect(() => {
    if (typeof window === "undefined") return;
    let lastPortrait = isPortraitViewport();
    let timer: ReturnType<typeof setTimeout> | null = null;
    const onRotate = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        const nextPortrait = isPortraitViewport();
        if (nextPortrait === lastPortrait) return;
        lastPortrait = nextPortrait;
        if (meet.phase === "prejoin" || meet.phase === "in_call") {
          void meet.devices.reacquireCamera(1 + meet.remotePeers.length);
        }
      }, 300);
    };
    window.addEventListener("resize", onRotate);
    window.addEventListener("orientationchange", onRotate);
    return () => {
      if (timer) clearTimeout(timer);
      window.removeEventListener("resize", onRotate);
      window.removeEventListener("orientationchange", onRotate);
    };
  });

  onDestroy(() => {
    meet.destroy();
  });

  async function handleStartNewRoom() {
    if (!data.isAdmin) return;
    creatingNew = true;
    try {
      const room = await createVideoCallRoom({
        title: meet.roomTitle,
        maxParticipants: meet.maxParticipants
      });
      await goto(resolve("/meet/[roomId]", { roomId: room.roomId }));
    } finally {
      creatingNew = false;
    }
  }
</script>

<svelte:head>
  <title>{meet.roomTitle || t.pageTitle} · {roomId} · {t.brandFallback}</title>
</svelte:head>

<div
  data-in-call={meet.phase === "in_call"}
  class="flex min-h-screen flex-col bg-gray-50/80 text-gray-900 data-[in-call=true]:h-dvh data-[in-call=true]:min-h-0 data-[in-call=true]:overflow-hidden"
>
  {#if meet.phase === "checking"}
    <div class="flex flex-1 flex-col items-center justify-center gap-3 px-4 text-center">
      <Icon icon="lucide:loader-2" width="32" class="animate-spin text-theme-600" />
      <p class="text-sm text-gray-500">{t.checkingRoom}</p>
    </div>
  {:else if meet.phase === "not_found"}
    <MeetStatusCard
      variant="not_found"
      title={t.roomNotFoundTitle}
      description={meet.errorMessage || t.roomNotFoundDescription}
      canCreateRoom={data.isAdmin}
      {creatingNew}
      backLabel={t.backToMeetPage}
      onStartNewRoom={handleStartNewRoom}
    />
  {:else if meet.phase === "prejoin"}
    <MeetPreJoin
      {roomId}
      roomTitle={meet.roomTitle}
      participantCount={meet.initialParticipantCount}
      maxParticipants={meet.maxParticipants}
      displayName={meet.displayName}
      localStream={meet.devices.cameraPreviewStream}
      muted={meet.devices.muted}
      videoOff={meet.devices.videoOff}
      blurEnabled={meet.devices.blurEnabled}
      blurLoading={meet.devices.blurLoading}
      mediaWarning={meet.devices.mediaWarning}
      errorMessage={meet.errorMessage}
      onNameChange={(val) => {
        meet.displayName = val;
        saveMeetName(val);
      }}
      onToggleMute={meet.devices.toggleMute}
      onToggleVideo={meet.devices.toggleVideo}
      onToggleBlur={meet.devices.toggleBlur}
      onOpenSettings={() => {
        showDeviceSettings = true;
      }}
      onJoin={meet.joinRoom}
    />
  {:else if meet.phase === "in_call"}
    <MeetInCallView
      {roomId}
      {meet}
      onOpenSettings={() => {
        showDeviceSettings = true;
      }}
    />
  {:else}
    <MeetStatusCard
      variant="left"
      title={t.leftRoomTitle}
      description={t.leftRoomDescription}
      canCreateRoom={data.isAdmin}
      {creatingNew}
      backLabel={t.backLabel}
      onStartNewRoom={handleStartNewRoom}
    />
  {/if}

  <MeetDeviceSettings
    open={showDeviceSettings}
    audioInputs={meet.devices.audioInputs}
    videoInputs={meet.devices.videoInputs}
    audioOutputs={meet.devices.audioOutputs}
    selectedMicId={meet.devices.selectedMicId}
    selectedCameraId={meet.devices.selectedCameraId}
    selectedSpeakerId={meet.devices.selectedSpeakerId}
    speakerSupported={meet.devices.speakerSupported}
    onSelectMic={meet.devices.selectMic}
    onSelectCamera={meet.devices.selectCamera}
    onSelectSpeaker={meet.devices.selectSpeaker}
    onClose={() => {
      showDeviceSettings = false;
    }}
  />
</div>
