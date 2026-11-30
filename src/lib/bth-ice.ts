// Signaling can deliver ICE before the SDP is installed; retain it until ready.
export async function addBthIceCandidate(pc: RTCPeerConnection | null, candidate: RTCIceCandidateInit, pending: RTCIceCandidateInit[]): Promise<void> {
  if (!pc?.remoteDescription) {
    if (pending.length < 128) pending.push(candidate);
    return;
  }
  try { await pc.addIceCandidate(candidate); } catch { /* stale candidate */ }
}

export async function flushBthIceCandidates(pc: RTCPeerConnection, pending: RTCIceCandidateInit[]): Promise<void> {
  for (const candidate of pending.splice(0)) {
    await addBthIceCandidate(pc, candidate, pending);
  }
}