export interface VideoCallRoomInfo {
  roomId: string;
  title: string;
  createdAt: string;
  participantCount: number;
  maxParticipants: number;
}

export type PeerConnectionStatus = "connecting" | "connected" | "reconnecting" | "failed";

export interface RemotePeer {
  peerId: string;
  displayName: string;
  muted: boolean;
  videoOff: boolean;
  screenSharing: boolean;
  stream: MediaStream | null;
  connectionState?: PeerConnectionStatus;
}

export interface ServerPeerMeta {
  peerId: string;
  displayName: string;
  muted: boolean;
  videoOff: boolean;
  screenSharing: boolean;
}

export type MeetPhase = "checking" | "not_found" | "prejoin" | "in_call" | "left";

export type IncomingSignalMessage =
  | {
      type: "room-joined";
      roomId: string;
      peerId: string;
      participants: ServerPeerMeta[];
    }
  | { type: "peer-joined"; peer: ServerPeerMeta }
  | { type: "peer-left"; peerId: string }
  | { type: "offer"; fromPeerId: string; payload: RTCSessionDescriptionInit }
  | { type: "answer"; fromPeerId: string; payload: RTCSessionDescriptionInit }
  | { type: "ice-candidate"; fromPeerId: string; payload: RTCIceCandidateInit }
  | {
      type: "media-state";
      peerId: string;
      muted: boolean;
      videoOff: boolean;
      screenSharing: boolean;
    }
  | { type: "room-full"; message: string }
  | { type: "pong" };
