<script lang="ts">
  import MeetVideoTile from "./MeetVideoTile.svelte";

  import type { RemotePeer } from "../types/meet.ts";

  interface Props {
    cameraStream: MediaStream | null;
    displayName: string;
    muted: boolean;
    videoOff: boolean;
    speakerId: string;
    remotePeers: RemotePeer[];
    speakingIds: Set<string>;
    showLocal?: boolean;
    excludePeerId?: string | null;
  }

  let {
    cameraStream,
    displayName,
    muted,
    videoOff,
    speakerId,
    remotePeers,
    speakingIds,
    showLocal = true,
    excludePeerId = null
  }: Props = $props();
</script>

<aside
  class="flex h-28 shrink-0 gap-2.5 overflow-x-auto lg:h-full lg:w-64 lg:flex-col lg:overflow-x-hidden lg:overflow-y-auto"
>
  {#if showLocal}
    <div class="h-full w-44 shrink-0 lg:h-auto lg:w-full">
      <MeetVideoTile
        stream={cameraStream}
        displayName={displayName || "Anda"}
        isLocal={true}
        {muted}
        {videoOff}
        speaking={speakingIds.has("local")}
      />
    </div>
  {/if}

  {#each remotePeers as peer (peer.peerId)}
    {#if !excludePeerId || peer.peerId !== excludePeerId}
      <div class="h-full w-44 shrink-0 lg:h-auto lg:w-full">
        <MeetVideoTile
          stream={peer.stream}
          displayName={peer.displayName}
          muted={peer.muted}
          videoOff={peer.videoOff}
          connectionState={peer.connectionState}
          speaking={speakingIds.has(peer.peerId)}
          {speakerId}
        />
      </div>
    {/if}
  {/each}
</aside>
