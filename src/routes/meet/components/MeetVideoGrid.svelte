<script lang="ts">
  import MeetFilmstrip from "./MeetFilmstrip.svelte";
  import MeetPresentationStage from "./MeetPresentationStage.svelte";
  import MeetVideoTile from "./MeetVideoTile.svelte";

  import type { RemotePeer } from "../types/meet.ts";

  interface Props {
    cameraStream: MediaStream | null;
    screenStream: MediaStream | null;
    displayName: string;
    muted: boolean;
    videoOff: boolean;
    screenSharing: boolean;
    speakerId: string;
    remotePeers: RemotePeer[];
    activeSpeakerId: string | null;
    speakingIds: Set<string>;
    onStopPresenting: () => void;
  }

  let {
    cameraStream,
    screenStream,
    displayName,
    muted,
    videoOff,
    screenSharing,
    speakerId,
    remotePeers,
    activeSpeakerId,
    speakingIds,
    onStopPresenting
  }: Props = $props();

  const remotePresenter = $derived(
    remotePeers.find((p) => p.screenSharing && p.stream !== null) ?? null
  );
  const isPresenting = $derived(Boolean((screenSharing && screenStream) || remotePresenter));
  const soloRemote = $derived(remotePeers.length === 1 ? remotePeers[0] : null);

  const spotlightId = $derived.by(() => {
    if (activeSpeakerId === "local") return "local";
    if (activeSpeakerId && remotePeers.some((p) => p.peerId === activeSpeakerId)) {
      return activeSpeakerId;
    }
    return remotePeers[0]?.peerId ?? "local";
  });

  const spotlightRemote = $derived(
    spotlightId !== "local" ? (remotePeers.find((p) => p.peerId === spotlightId) ?? null) : null
  );
</script>

<main class="flex min-h-0 flex-1 overflow-hidden p-3 sm:p-4">
  {#if isPresenting}
    <div class="mx-auto flex h-full min-h-0 w-full max-w-7xl flex-col gap-3 lg:flex-row">
      {#if screenSharing && screenStream}
        <MeetPresentationStage
          stream={screenStream}
          presenterName={displayName || "Anda"}
          isLocal={true}
          {onStopPresenting}
        />
      {:else if remotePresenter && remotePresenter.stream}
        <MeetPresentationStage
          stream={remotePresenter.stream}
          presenterName={remotePresenter.displayName}
          isLocal={false}
          {speakerId}
        />
      {/if}

      <MeetFilmstrip
        {cameraStream}
        {displayName}
        {muted}
        {videoOff}
        {speakerId}
        {remotePeers}
        {speakingIds}
        showLocal={true}
        excludePeerId={remotePresenter?.peerId ?? null}
      />
    </div>
  {:else if soloRemote}
    <div class="relative mx-auto h-full min-h-0 w-full max-w-7xl overflow-hidden">
      <MeetVideoTile
        stream={soloRemote.stream}
        displayName={soloRemote.displayName}
        muted={soloRemote.muted}
        videoOff={soloRemote.videoOff}
        connectionState={soloRemote.connectionState}
        speaking={speakingIds.has(soloRemote.peerId)}
        {speakerId}
        fitContainer={true}
      />

      <div class="absolute right-3 bottom-3 z-10 w-28 sm:right-4 sm:bottom-4 sm:w-52 lg:w-60">
        <MeetVideoTile
          stream={cameraStream}
          displayName={displayName || "Anda"}
          isLocal={true}
          {muted}
          {videoOff}
          speaking={speakingIds.has("local")}
          compact={true}
        />
      </div>
    </div>
  {:else}
    <div class="mx-auto flex h-full min-h-0 w-full max-w-7xl flex-col gap-3 lg:flex-row">
      <div class="min-h-0 min-w-0 flex-1">
        {#if spotlightRemote}
          <MeetVideoTile
            stream={spotlightRemote.stream}
            displayName={spotlightRemote.displayName}
            muted={spotlightRemote.muted}
            videoOff={spotlightRemote.videoOff}
            connectionState={spotlightRemote.connectionState}
            speaking={speakingIds.has(spotlightRemote.peerId)}
            {speakerId}
            fitContainer={true}
          />
        {:else}
          <MeetVideoTile
            stream={cameraStream}
            displayName={displayName || "Anda"}
            isLocal={true}
            {muted}
            {videoOff}
            speaking={speakingIds.has("local")}
            fitContainer={true}
          />
        {/if}
      </div>

      {#if remotePeers.length > 0}
        <MeetFilmstrip
          {cameraStream}
          {displayName}
          {muted}
          {videoOff}
          {speakerId}
          {remotePeers}
          {speakingIds}
          showLocal={spotlightId !== "local"}
          excludePeerId={spotlightId !== "local" ? spotlightId : null}
        />
      {/if}
    </div>
  {/if}
</main>
