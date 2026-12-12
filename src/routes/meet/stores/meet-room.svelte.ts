import { fetchIceServers, fetchVideoCallRoom, loadSavedMeetName } from "../utils/meet-api.ts";
import { openSignalingSocket } from "../utils/meet-socket.ts";
import {
  applyTrackVideoQuality,
  getVideoQualityProfile,
  SCREEN_SHARE_MAX_BITRATE
} from "../utils/video-quality.ts";
import { WebRtcManager } from "../utils/webrtc-manager.ts";
import { MeetDeviceController } from "./meet-devices.svelte.ts";

import type { IncomingSignalMessage, MeetPhase, RemotePeer } from "../types/meet.ts";
import type { SignalingSocketClient } from "../utils/meet-socket.ts";

export class MeetRoomController {
  phase = $state<MeetPhase>("checking");
  displayName = $state(loadSavedMeetName());
  roomTitle = $state("Video Call");
  initialParticipantCount = $state(0);
  maxParticipants = $state(2);
  errorMessage = $state<string | null>(null);
  remotePeers = $state<RemotePeer[]>([]);

  readonly devices: MeetDeviceController;

  private socket: SignalingSocketClient | null = null;
  private rtc: WebRtcManager | null = null;
  private getRoomId: () => string;

  constructor(getRoomId: () => string) {
    this.getRoomId = getRoomId;
    this.devices = new MeetDeviceController({
      onTrackReplaced: async (kind, track) => {
        this.rtc?.setLocalStream(this.devices.localStream);
        await this.rtc?.replaceTrack(kind, track);
        if (kind === "video") this.syncAdaptiveQuality();
      },
      onMediaStateChange: (muted, videoOff, screenSharing) => {
        this.socket?.send({ type: "media-state", muted, videoOff, screenSharing });
      }
    });
  }

  checkAndPrepare = async (): Promise<void> => {
    this.phase = "checking";
    this.errorMessage = null;
    try {
      const room = await fetchVideoCallRoom(this.getRoomId());
      if (!room) {
        this.phase = "not_found";
        return;
      }
      this.roomTitle = room.title || "Video Call";
      this.initialParticipantCount = room.participantCount;
      this.maxParticipants = room.maxParticipants || 2;
      if (room.participantCount >= this.maxParticipants) {
        this.errorMessage = `Room sudah penuh (maksimal ${this.maxParticipants} peserta).`;
      }
      this.phase = "prejoin";
      await this.devices.init();
    } catch {
      this.errorMessage = "Gagal memeriksa room video call. Coba muat ulang halaman.";
      this.phase = "not_found";
    }
  };

  syncAdaptiveQuality = (): void => {
    const totalParticipants = 1 + this.remotePeers.length;
    const profile = getVideoQualityProfile(totalParticipants);
    const bitrate = this.devices.screenSharing ? SCREEN_SHARE_MAX_BITRATE : profile.maxBitrate;
    this.rtc?.setVideoMaxBitrate(bitrate);
    const camTrack = this.devices.cameraStream?.getVideoTracks()[0] ?? null;
    void applyTrackVideoQuality(camTrack, totalParticipants);
  };

  private handleSignalMessage(msg: IncomingSignalMessage): void {
    if (msg.type === "room-joined") {
      this.rtc?.closeAll();
      this.rtc?.setSelfPeerId(msg.peerId);
      this.remotePeers = msg.participants.map((p) => ({
        ...p,
        stream: null,
        connectionState: "connecting"
      }));
      this.socket?.send({
        type: "media-state",
        muted: this.devices.muted,
        videoOff: this.devices.videoOff,
        screenSharing: this.devices.screenSharing
      });
      for (const peer of msg.participants) void this.rtc?.createOffer(peer.peerId);
      this.syncAdaptiveQuality();
      return;
    }
    if (msg.type === "peer-joined") {
      if (!this.remotePeers.some((p) => p.peerId === msg.peer.peerId)) {
        this.remotePeers = [
          ...this.remotePeers,
          { ...msg.peer, stream: null, connectionState: "connecting" }
        ];
        this.syncAdaptiveQuality();
      }
      return;
    }
    if (msg.type === "peer-left") {
      this.rtc?.removePeer(msg.peerId);
      this.remotePeers = this.remotePeers.filter((p) => p.peerId !== msg.peerId);
      this.syncAdaptiveQuality();
      return;
    }
    if (msg.type === "media-state") {
      this.remotePeers = this.remotePeers.map((p) =>
        p.peerId === msg.peerId
          ? {
              ...p,
              muted: msg.muted,
              videoOff: msg.videoOff,
              screenSharing: msg.screenSharing
            }
          : p
      );
      return;
    }
    if (msg.type === "offer") void this.rtc?.handleOffer(msg.fromPeerId, msg.payload);
    if (msg.type === "answer") void this.rtc?.handleAnswer(msg.fromPeerId, msg.payload);
    if (msg.type === "ice-candidate")
      void this.rtc?.handleIceCandidate(msg.fromPeerId, msg.payload);
    if (msg.type === "room-full") {
      this.errorMessage = msg.message;
      this.leaveCall("prejoin");
    }
  }

  joinRoom = async (): Promise<void> => {
    this.errorMessage = null;
    const roomId = this.getRoomId();
    const iceServers = await fetchIceServers(roomId);

    this.rtc = new WebRtcManager(
      {
        sendSignal: (toPeerId, type, payload) => this.socket?.send({ type, toPeerId, payload }),
        onRemoteStream: (peerId, stream) => {
          this.remotePeers = this.remotePeers.map((p) =>
            p.peerId === peerId ? { ...p, stream, connectionState: "connected" } : p
          );
        },
        onConnectionStateChange: (peerId, connectionState) => {
          this.remotePeers = this.remotePeers.map((p) =>
            p.peerId === peerId ? { ...p, connectionState } : p
          );
        }
      },
      iceServers
    );
    this.rtc.setLocalStream(this.devices.localStream);

    this.socket = openSignalingSocket(roomId, this.displayName, {
      onOpen: () => {
        this.phase = "in_call";
      },
      onMessage: (msg) => this.handleSignalMessage(msg),
      onReconnecting: () => {
        this.remotePeers = this.remotePeers.map((p) => ({
          ...p,
          connectionState: "reconnecting"
        }));
      },
      onFatalError: () => {
        if (this.phase !== "in_call") {
          this.errorMessage = "Room tidak ditemukan atau sudah berakhir.";
          this.phase = "not_found";
        } else {
          this.remotePeers = this.remotePeers.map((p) => ({
            ...p,
            connectionState: "failed"
          }));
        }
      }
    });
  };

  leaveCall = (nextPhase: MeetPhase = "left"): void => {
    this.socket?.close();
    this.socket = null;
    this.rtc?.closeAll();
    this.rtc = null;
    this.remotePeers = [];
    if (nextPhase === "left") this.devices.stopAll();
    this.phase = nextPhase;
  };

  destroy = (): void => {
    this.leaveCall("left");
    this.devices.stopAll();
  };
}

export const createMeetRoomController = (getRoomId: () => string) =>
  new MeetRoomController(getRoomId);
