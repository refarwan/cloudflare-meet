import type { IncomingSignalMessage, ServerPeerMeta } from "../types/meet.ts";

export function syncKnownParticipants(
  knownPeers: Map<string, ServerPeerMeta>,
  participants: ServerPeerMeta[],
  onMessage: (msg: IncomingSignalMessage) => void
): void {
  const seen = new Set<string>();
  for (const peer of participants) {
    seen.add(peer.peerId);
    const prev = knownPeers.get(peer.peerId);
    if (!prev) {
      knownPeers.set(peer.peerId, peer);
      onMessage({ type: "peer-joined", peer });
    } else if (
      prev.muted !== peer.muted ||
      prev.videoOff !== peer.videoOff ||
      prev.screenSharing !== peer.screenSharing
    ) {
      knownPeers.set(peer.peerId, peer);
      onMessage({
        type: "media-state",
        peerId: peer.peerId,
        muted: peer.muted,
        videoOff: peer.videoOff,
        screenSharing: peer.screenSharing
      });
    }
  }
  for (const existingId of [...knownPeers.keys()]) {
    if (!seen.has(existingId)) {
      knownPeers.delete(existingId);
      onMessage({ type: "peer-left", peerId: existingId });
    }
  }
}
