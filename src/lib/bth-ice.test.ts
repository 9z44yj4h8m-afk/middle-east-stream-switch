import { describe, expect, it, vi } from "vitest";
import { addBthIceCandidate, flushBthIceCandidates } from "./bth-ice";

describe("broadcast connection signaling", () => {
  it("keeps early connection candidates until the remote description is ready", async () => {
    const candidate = { candidate: "candidate:screen-audio", sdpMid: "0" };
    const pending: RTCIceCandidateInit[] = [];
    const addIceCandidate = vi.fn().mockResolvedValue(undefined);
    const peer = { remoteDescription: null as RTCSessionDescription | null, addIceCandidate };
    await addBthIceCandidate(null, candidate, pending);
    await flushBthIceCandidates(peer as unknown as RTCPeerConnection, pending);
    expect(pending).toEqual([candidate]);
    expect(addIceCandidate).not.toHaveBeenCalled();
    peer.remoteDescription = { type: "offer", sdp: "test" } as RTCSessionDescription;
    await flushBthIceCandidates(peer as unknown as RTCPeerConnection, pending);
    expect(addIceCandidate).toHaveBeenCalledWith(candidate);
    expect(pending).toEqual([]);
  });
});