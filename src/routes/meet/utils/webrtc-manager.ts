import { DEFAULT_ICE_SERVERS } from "./meet-api.ts";
import {
  applySenderVideoBitrate,
  DEFAULT_VIDEO_MAX_BITRATE,
  replacePeerTrack
} from "./video-quality.ts";

import type { PeerConnectionStatus } from "../types/meet.ts";

const MAX_ICE_RESTARTS = 4;

export interface WebRtcCallbacks {
  sendSignal: (
    toPeerId: string,
    type: "offer" | "answer" | "ice-candidate",
    payload: unknown
  ) => void;
  onRemoteStream: (peerId: string, stream: MediaStream) => void;
  onConnectionStateChange: (peerId: string, state: PeerConnectionStatus) => void;
}

export class WebRtcManager {
  private peers = new Map<string, RTCPeerConnection>();
  private pendingIce = new Map<string, RTCIceCandidateInit[]>();
  private restartCounts = new Map<string, number>();
  private restartTimers = new Map<string, ReturnType<typeof setTimeout>>();
  private localStream: MediaStream | null = null;
  private iceServers: RTCIceServer[];
  private selfPeerId = "";
  private videoMaxBitrate = DEFAULT_VIDEO_MAX_BITRATE;
  private callbacks: WebRtcCallbacks;

  constructor(callbacks: WebRtcCallbacks, iceServers: RTCIceServer[] = DEFAULT_ICE_SERVERS) {
    this.callbacks = callbacks;
    this.iceServers = iceServers.length > 0 ? iceServers : DEFAULT_ICE_SERVERS;
  }

  setSelfPeerId(peerId: string): void {
    this.selfPeerId = peerId;
  }

  setLocalStream(stream: MediaStream | null): void {
    this.localStream = stream;
  }

  setVideoMaxBitrate(maxBitrate: number): void {
    this.videoMaxBitrate = maxBitrate;
    for (const pc of this.peers.values()) void applySenderVideoBitrate(pc, maxBitrate);
  }

  private isPolite(peerId: string): boolean {
    return this.selfPeerId < peerId;
  }

  private scheduleIceRestart(peerId: string, pc: RTCPeerConnection): void {
    const attempts = this.restartCounts.get(peerId) ?? 0;
    if (attempts >= MAX_ICE_RESTARTS) {
      this.callbacks.onConnectionStateChange(peerId, "failed");
      return;
    }

    this.callbacks.onConnectionStateChange(peerId, "reconnecting");
    if (this.restartTimers.has(peerId)) return;

    // Stagger timer agar kedua peer tidak mengirim offer ICE restart bersamaan (anti-glare)
    const delay = (this.isPolite(peerId) ? 2500 : 1000) + attempts * 1000;
    const timer = setTimeout(() => {
      this.restartTimers.delete(peerId);
      if (this.peers.get(peerId) !== pc) return;
      if (pc.connectionState === "connected" || pc.connectionState === "closed") return;
      if (pc.signalingState !== "stable") return;

      this.restartCounts.set(peerId, attempts + 1);
      void this.createOffer(peerId, true).catch(() => {
        this.callbacks.onConnectionStateChange(peerId, "failed");
      });
    }, delay);

    this.restartTimers.set(peerId, timer);
  }

  private clearRestartTimer(peerId: string): void {
    clearTimeout(this.restartTimers.get(peerId));
    this.restartTimers.delete(peerId);
  }

  private getOrCreatePeer(peerId: string): RTCPeerConnection {
    const existing = this.peers.get(peerId);
    if (existing) return existing;

    const pc = new RTCPeerConnection({ iceServers: this.iceServers });
    if (this.localStream) {
      for (const track of this.localStream.getTracks()) pc.addTrack(track, this.localStream);
      void applySenderVideoBitrate(pc, this.videoMaxBitrate);
    }

    pc.onicecandidate = (evt) => {
      if (evt.candidate) this.callbacks.sendSignal(peerId, "ice-candidate", evt.candidate.toJSON());
    };

    const markConnected = () => {
      this.restartCounts.set(peerId, 0);
      this.clearRestartTimer(peerId);
      this.callbacks.onConnectionStateChange(peerId, "connected");
    };

    pc.ontrack = (evt) => {
      const stream = evt.streams[0];
      if (!stream) return;
      this.callbacks.onRemoteStream(peerId, stream);
      markConnected();
    };

    const handleState = (state: string) => {
      if (state === "connected" || state === "completed") markConnected();
      else if (state === "connecting") this.callbacks.onConnectionStateChange(peerId, "connecting");
      else if (state === "disconnected" || state === "failed") this.scheduleIceRestart(peerId, pc);
    };

    pc.oniceconnectionstatechange = () => handleState(pc.iceConnectionState);
    pc.onconnectionstatechange = () => handleState(pc.connectionState);

    this.peers.set(peerId, pc);
    return pc;
  }

  async createOffer(peerId: string, iceRestart = false): Promise<void> {
    const pc = this.getOrCreatePeer(peerId);
    if (pc.signalingState !== "stable") return;
    const offer = await pc.createOffer(iceRestart ? { iceRestart: true } : undefined);
    await pc.setLocalDescription(offer);
    this.callbacks.sendSignal(peerId, "offer", offer);
  }

  async handleOffer(peerId: string, offer: RTCSessionDescriptionInit): Promise<void> {
    const pc = this.getOrCreatePeer(peerId);
    if (pc.signalingState !== "stable") {
      if (!this.isPolite(peerId)) return;
      await pc.setLocalDescription({ type: "rollback" }).catch(() => {});
    }

    await pc.setRemoteDescription(new RTCSessionDescription(offer));
    await this.flushPendingIce(peerId, pc);

    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    this.callbacks.sendSignal(peerId, "answer", answer);
  }

  async handleAnswer(peerId: string, answer: RTCSessionDescriptionInit): Promise<void> {
    const pc = this.peers.get(peerId);
    if (!pc || pc.signalingState !== "have-local-offer") return;
    await pc.setRemoteDescription(new RTCSessionDescription(answer));
    await this.flushPendingIce(peerId, pc);
  }

  async handleIceCandidate(peerId: string, candidate: RTCIceCandidateInit): Promise<void> {
    const pc = this.peers.get(peerId);
    if (!pc || !pc.remoteDescription) {
      const queue = this.pendingIce.get(peerId) ?? [];
      queue.push(candidate);
      this.pendingIce.set(peerId, queue);
      return;
    }
    await pc.addIceCandidate(new RTCIceCandidate(candidate)).catch(() => {});
  }

  private async flushPendingIce(peerId: string, pc: RTCPeerConnection): Promise<void> {
    const queued = this.pendingIce.get(peerId);
    if (!queued?.length) return;
    this.pendingIce.delete(peerId);
    for (const c of queued) await pc.addIceCandidate(new RTCIceCandidate(c)).catch(() => {});
  }

  async replaceTrack(kind: "audio" | "video", newTrack: MediaStreamTrack | null): Promise<void> {
    await Promise.all(
      [...this.peers.values()].map((pc) =>
        replacePeerTrack(pc, kind, newTrack, this.videoMaxBitrate)
      )
    );
  }

  removePeer(peerId: string): void {
    this.clearRestartTimer(peerId);
    this.restartCounts.delete(peerId);
    this.peers.get(peerId)?.close();
    this.peers.delete(peerId);
    this.pendingIce.delete(peerId);
  }

  closeAll(): void {
    for (const timer of this.restartTimers.values()) clearTimeout(timer);
    this.restartTimers.clear();
    this.restartCounts.clear();
    for (const pc of this.peers.values()) pc.close();
    this.peers.clear();
    this.pendingIce.clear();
  }
}
