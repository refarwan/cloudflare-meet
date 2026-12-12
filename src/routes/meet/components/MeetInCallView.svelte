<script lang="ts">
  import { onDestroy } from "svelte";

  import { ActiveSpeakerDetector } from "../utils/active-speaker.ts";
  import { supportsScreenShare } from "../utils/meet-media.ts";
  import MeetControls from "./MeetControls.svelte";
  import MeetTopBar from "./MeetTopBar.svelte";
  import MeetVideoGrid from "./MeetVideoGrid.svelte";

  import type { MeetRoomController } from "../stores/meet-room.svelte.ts";

  interface Props {
    roomId: string;
    meet: MeetRoomController;
    onOpenSettings: () => void;
  }

  let { roomId, meet, onOpenSettings }: Props = $props();

  let isFullscreen = $state(false);
  let activeSpeakerId = $state<string | null>(null);
  let speakingIds = $state<Set<string>>(new Set());
  let callContainer = $state<HTMLDivElement | null>(null);
  const canScreenShare = supportsScreenShare();

  const speakerDetector = new ActiveSpeakerDetector((speakerId, activeSet) => {
    activeSpeakerId = speakerId;
    speakingIds = activeSet;
  });

  $effect(() => {
    speakerDetector.updateSources([
      { id: "local", stream: meet.devices.cameraPreviewStream, muted: meet.devices.muted },
      ...meet.remotePeers.map((p) => ({ id: p.peerId, stream: p.stream, muted: p.muted }))
    ]);
  });

  $effect(() => {
    if (typeof document === "undefined") return;
    const onFsChange = () => {
      isFullscreen = Boolean(document.fullscreenElement);
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  });

  onDestroy(() => {
    speakerDetector.destroy();
  });

  async function toggleFullscreen() {
    if (typeof document === "undefined" || !callContainer) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await callContainer.requestFullscreen();
      }
    } catch {
      // Abaikan jika browser menolak fullscreen
    }
  }
</script>

<div
  bind:this={callContainer}
  class="fixed inset-0 flex h-dvh w-screen flex-col overflow-hidden bg-gray-50/80 text-gray-900"
>
  <MeetTopBar
    {roomId}
    roomTitle={meet.roomTitle}
    totalParticipants={1 + meet.remotePeers.length}
    maxParticipants={meet.maxParticipants}
  />

  <MeetVideoGrid
    cameraStream={meet.devices.cameraPreviewStream}
    screenStream={meet.devices.activeScreenStream}
    displayName={meet.displayName}
    muted={meet.devices.muted}
    videoOff={meet.devices.videoOff}
    screenSharing={meet.devices.screenSharing}
    speakerId={meet.devices.selectedSpeakerId}
    remotePeers={meet.remotePeers}
    {activeSpeakerId}
    {speakingIds}
    onStopPresenting={meet.devices.toggleScreenShare}
  />

  <MeetControls
    muted={meet.devices.muted}
    videoOff={meet.devices.videoOff}
    screenSharing={meet.devices.screenSharing}
    {canScreenShare}
    blurEnabled={meet.devices.blurEnabled}
    blurLoading={meet.devices.blurLoading}
    {isFullscreen}
    onToggleMute={meet.devices.toggleMute}
    onToggleVideo={meet.devices.toggleVideo}
    onToggleScreenShare={meet.devices.toggleScreenShare}
    onToggleBlur={meet.devices.toggleBlur}
    onToggleFullscreen={toggleFullscreen}
    {onOpenSettings}
    onLeave={() => meet.leaveCall("left")}
  />
</div>
