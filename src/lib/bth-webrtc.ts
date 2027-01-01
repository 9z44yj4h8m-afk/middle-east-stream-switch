import type { RealtimeChannel } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { countBthPresenceViewers, hasBthPresenceHost, type BthPresenceRole } from "./bth-stream";
import { addBthIceCandidate, flushBthIceCandidates } from "./bth-ice";

export const BTH_SIGNAL_CHANNEL = "almoghani-bth-live-signal";
export const BTH_NOTIFY_CHANNEL = "almoghani-bth-public-notify";
export const BTH_PRESENCE_CHANNEL = "almoghani-bth-live-presence";
const MAX_PEERS = 12;
// A phone switching networks or leaving the screen drops out for a moment; wait before giving a viewer up.
const PEER_GRACE_MS = 15000;
const VIEWER_GRACE_MS = 6000;
const FIRST_JOIN_TRIES = 5;
const REJOIN_TRIES = 36;
const ICE_SERVERS: RTCIceServer[] = [
  { urls: "stun:stun.l.google.com:19302" },
  { urls: "stun:stun1.l.google.com:19302" },
];

type SignalPayload = {
  sessionId?: string;
  viewerId?: string;
  sdp?: RTCSessionDescriptionInit;
  candidate?: RTCIceCandidateInit;
};

export function startBthBroadcaster(
  stream: MediaStream,
  sessionId: string,
  onPeerCountChange?: (count: number) => void,
): { stop: () => void; replaceVideoTrack: (track: MediaStreamTrack) => void; announce: () => void } {
  const peers = new Map<string, RTCPeerConnection>();
  const dropTimers = new Map<string, ReturnType<typeof setTimeout>>();
  const pendingIce = new Map<string, RTCIceCandidateInit[]>();
  let closed = false;
  const emitCount = () => onPeerCountChange?.(peers.size);

  const dropPeer = (viewerId: string) => {
    const pc = peers.get(viewerId);
    if (!pc) return;
    peers.delete(viewerId);
    pendingIce.delete(viewerId);
    const timer = dropTimers.get(viewerId);
    if (timer) clearTimeout(timer);
    dropTimers.delete(viewerId);
    try {
      pc.close();
    } catch {
      /* ignore */
    }
    emitCount();
  };

  const channel: RealtimeChannel = supabase
    .channel(BTH_SIGNAL_CHANNEL, { config: { broadcast: { self: false } } })
    .on("broadcast", { event: "viewer-join" }, async ({ payload }) => {
      if (closed) return;
      const data = (payload ?? {}) as SignalPayload;
      if (data.sessionId !== sessionId || !data.viewerId) return;
      const viewerId = data.viewerId;
      if (peers.has(viewerId)) dropPeer(viewerId);
      if (peers.size >= MAX_PEERS) return;

      const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
      peers.set(viewerId, pc);
      pendingIce.set(viewerId, []);
      emitCount();

      for (const track of stream.getTracks()) {
        pc.addTrack(track, stream);
      }

      pc.onicecandidate = (ev) => {
        if (closed || !ev.candidate) return;
        void channel.send({
          type: "broadcast",
          event: "host-ice",
          payload: { sessionId, viewerId, candidate: ev.candidate.toJSON() },
        });
      };
      pc.onconnectionstatechange = () => {
        if (peers.get(viewerId) !== pc) return;
        const state = pc.connectionState;
        if (state === "failed" || state === "closed") { dropPeer(viewerId); return; }
        const pending = dropTimers.get(viewerId);
        if (state !== "disconnected") {
          if (pending) clearTimeout(pending);
          dropTimers.delete(viewerId);
          return;
        }
        if (pending) return;
        dropTimers.set(viewerId, setTimeout(() => {
          dropTimers.delete(viewerId);
          if (peers.get(viewerId) === pc && pc.connectionState !== "connected") dropPeer(viewerId);
        }, PEER_GRACE_MS));
      };

      try {
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        if (closed) return;
        await channel.send({
          type: "broadcast",
          event: "host-offer",
          payload: { sessionId, viewerId, sdp: offer },
        });
      } catch {
        dropPeer(viewerId);
      }
    })
    .on("broadcast", { event: "viewer-answer" }, async ({ payload }) => {
      if (closed) return;
      const data = (payload ?? {}) as SignalPayload;
      if (data.sessionId !== sessionId || !data.viewerId || !data.sdp) return;
      const pc = peers.get(data.viewerId);
      if (!pc) return;
      try {
        await pc.setRemoteDescription(new RTCSessionDescription(data.sdp));
        await flushBthIceCandidates(pc, pendingIce.get(data.viewerId) ?? []);
      } catch {
        dropPeer(data.viewerId);
      }
    })
    .on("broadcast", { event: "viewer-ice" }, async ({ payload }) => {
      if (closed) return;
      const data = (payload ?? {}) as SignalPayload;
      if (data.sessionId !== sessionId || !data.viewerId || !data.candidate) return;
      const pc = peers.get(data.viewerId);
      if (!pc) return;
      await addBthIceCandidate(pc, data.candidate, pendingIce.get(data.viewerId) ?? []);
    })
    .subscribe((status) => {
      if (status === "SUBSCRIBED" && !closed) {
        void notifyBthPublicRefresh();
        announce();
      }
    });

  // Tells viewers who lost the picture that the host is reachable again, so they reconnect by themselves.
  function announce() {
    if (closed) return;
    void channel.send({ type: "broadcast", event: "host-online", payload: { sessionId } });
  }

  return {
    announce,
    // Current viewers keep their connection; only the picture source changes.
    replaceVideoTrack: (track) => {
      for (const pc of peers.values()) {
        const sender = pc.getSenders().find((item) => item.track?.kind === "video") ?? pc.getSenders().find((item) => !item.track);
        if (sender) void sender.replaceTrack(track).catch(() => {});
      }
    },
    stop: () => {
      if (closed) return;
      closed = true;
      for (const viewerId of Array.from(peers.keys())) dropPeer(viewerId);
      void channel.send({ type: "broadcast", event: "host-ended", payload: { sessionId } });
      void notifyBthPublicRefresh();
      void supabase.removeChannel(channel);
    },
  };
}

export function startBthViewer(
  sessionId: string,
  callbacks: {
    onStream: (stream: MediaStream) => void;
    onEnded: () => void;
    onError: (message: string) => void;
  },
): { stop: () => void } {
  const viewerId = `v-${Math.random().toString(36).slice(2, 10)}`;
  let closed = false;
  let pc: RTCPeerConnection | null = null;
  const pendingIce: RTCIceCandidateInit[] = [];
  let gotStream = false;
  let retryTimer: ReturnType<typeof setInterval> | null = null;
  let graceTimer: ReturnType<typeof setTimeout> | null = null;
  let subscribed = false;

  const stopJoinLoop = () => {
    if (retryTimer) clearInterval(retryTimer);
    retryTimer = null;
  };
  // Asks the host for the picture until it arrives; the last picture stays on screen meanwhile.
  const startJoinLoop = (maxTries: number) => {
    if (closed || !subscribed) return;
    stopJoinLoop();
    gotStream = false;
    const requestJoin = () => {
      void room.send({ type: "broadcast", event: "viewer-join", payload: { sessionId, viewerId } });
    };
    requestJoin();
    let tries = 0;
    retryTimer = setInterval(() => {
      tries += 1;
      if (closed || gotStream || tries >= maxTries) {
        stopJoinLoop();
        if (!closed && !gotStream) callbacks.onError("البث غير متصل حالياً أو انتهى من جهاز المذيع.");
        return;
      }
      requestJoin();
    }, 2500);
  };
  const connectionLost = () => {
    const state = pc?.connectionState;
    return !pc || state === "failed" || state === "disconnected" || state === "closed";
  };
  const onVisible = () => {
    if (closed || document.visibilityState !== "visible" || retryTimer) return;
    if (connectionLost()) startJoinLoop(REJOIN_TRIES);
  };
  if (typeof document !== "undefined") document.addEventListener("visibilitychange", onVisible);

  const cleanupPc = () => {
    if (!pc) return;
    try {
      pc.close();
    } catch {
      /* ignore */
    }
    pc = null;
    pendingIce.length = 0;
  };

  const room: RealtimeChannel = supabase
    .channel(BTH_SIGNAL_CHANNEL, { config: { broadcast: { self: false } } })
    .on("broadcast", { event: "host-offer" }, async ({ payload }) => {
      if (closed) return;
      const data = (payload ?? {}) as SignalPayload;
      if (data.sessionId !== sessionId || data.viewerId !== viewerId || !data.sdp) return;
      cleanupPc();
      const nextPc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
      pc = nextPc;
      const fallbackStream = new MediaStream();
      let activeStream: MediaStream | null = null;
      let delivered = false;

      nextPc.ontrack = (ev) => {
        if (closed) return;
        const incoming = ev.streams[0] ?? null;
        if (!activeStream) {
          activeStream = incoming ?? fallbackStream;
        }
        let manuallyAdded = false;
        if (incoming && incoming !== activeStream) {
          incoming.getTracks().forEach((t) => {
            if (!activeStream!.getTracks().some((x) => x.id === t.id)) {
              activeStream!.addTrack(t);
              manuallyAdded = true;
            }
          });
        }
        if (!activeStream.getTracks().some((x) => x.id === ev.track.id)) {
          activeStream.addTrack(ev.track);
          manuallyAdded = true;
        }
        if (ev.track.kind === "audio") {
          ev.track.enabled = true;
        }
        gotStream = true;
        stopJoinLoop();
        if (!delivered) {
          delivered = true;
          callbacks.onStream(activeStream);
        } else if (manuallyAdded && activeStream === fallbackStream) {
          callbacks.onStream(new MediaStream(activeStream.getTracks()));
        }
      };
      nextPc.onicecandidate = (ev) => {
        if (closed || !ev.candidate) return;
        void room.send({
          type: "broadcast",
          event: "viewer-ice",
          payload: { sessionId, viewerId, candidate: ev.candidate.toJSON() },
        });
      };
      nextPc.onconnectionstatechange = () => {
        if (closed || pc !== nextPc) return;
        const state = nextPc.connectionState;
        if (graceTimer) { clearTimeout(graceTimer); graceTimer = null; }
        if (state === "failed") {
          startJoinLoop(REJOIN_TRIES);
        } else if (state === "disconnected") {
          graceTimer = setTimeout(() => {
            graceTimer = null;
            if (!closed && pc === nextPc && nextPc.connectionState !== "connected") startJoinLoop(REJOIN_TRIES);
          }, VIEWER_GRACE_MS);
        }
      };

      try {
        await nextPc.setRemoteDescription(new RTCSessionDescription(data.sdp));
        await flushBthIceCandidates(nextPc, pendingIce);
        const answer = await nextPc.createAnswer();
        await nextPc.setLocalDescription(answer);
        if (closed) return;
        await room.send({
          type: "broadcast",
          event: "viewer-answer",
          payload: { sessionId, viewerId, sdp: answer },
        });
      } catch {
        callbacks.onError("تعذر فتح البث المباشر حالياً.");
      }
    })
    .on("broadcast", { event: "host-ice" }, async ({ payload }) => {
      if (closed) return;
      const data = (payload ?? {}) as SignalPayload;
      if (data.sessionId !== sessionId || data.viewerId !== viewerId || !data.candidate) return;
      await addBthIceCandidate(pc, data.candidate, pendingIce);
    })
    .on("broadcast", { event: "host-ended" }, ({ payload }) => {
      if (closed) return;
      const data = (payload ?? {}) as SignalPayload;
      if (data.sessionId === sessionId) {
        stopJoinLoop();
        cleanupPc();
        callbacks.onEnded();
      }
    })
    .on("broadcast", { event: "host-online" }, ({ payload }) => {
      if (closed) return;
      const data = (payload ?? {}) as SignalPayload;
      if (data.sessionId !== sessionId || retryTimer) return;
      if (connectionLost()) startJoinLoop(REJOIN_TRIES);
    })
    .subscribe((status) => {
      subscribed = status === "SUBSCRIBED";
      if (!subscribed || closed) return;
      if (!gotStream || connectionLost()) startJoinLoop(gotStream ? REJOIN_TRIES : FIRST_JOIN_TRIES);
    });

  return {
    stop: () => {
      if (closed) return;
      closed = true;
      stopJoinLoop();
      if (graceTimer) clearTimeout(graceTimer);
      if (typeof document !== "undefined") document.removeEventListener("visibilitychange", onVisible);
      cleanupPc();
      void supabase.removeChannel(room);
    },
  };
}

export async function notifyBthPublicRefresh(): Promise<void> {
  const ch = supabase.channel(BTH_NOTIFY_CHANNEL, { config: { broadcast: { self: false } } });
  await new Promise<void>((resolve) => {
    const timeout = setTimeout(() => {
      void supabase.removeChannel(ch);
      resolve();
    }, 1500);
    ch.subscribe((status) => {
      if (status === "SUBSCRIBED") {
        void ch.send({ type: "broadcast", event: "public-refresh", payload: {} }).finally(() => {
          clearTimeout(timeout);
          void supabase.removeChannel(ch);
          resolve();
        });
      }
    });
  });
}

export type BthPresenceHandle = {
  setRole: (role: BthPresenceRole) => void;
  stop: () => void;
};

export function startBthPresence(
  initialRole: BthPresenceRole,
  onViewerCountChange: (count: number) => void,
  onHostOnlineChange?: (online: boolean) => void,
): BthPresenceHandle {
  const clientId = `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  let closed = false;
  let subscribed = false;
  let currentRole: BthPresenceRole = initialRole;

  const ch: RealtimeChannel = supabase
    .channel(BTH_PRESENCE_CHANNEL, { config: { presence: { key: clientId } } })
    .on("presence", { event: "sync" }, () => {
      if (closed) return;
      const state = ch.presenceState();
      onViewerCountChange(countBthPresenceViewers(state));
      onHostOnlineChange?.(hasBthPresenceHost(state));
    })
    .subscribe((status) => {
      if (status !== "SUBSCRIBED" || closed) return;
      subscribed = true;
      void ch.track({ role: currentRole, joinedAt: Date.now() }).catch(() => {});
    });

  return {
    setRole: (role) => {
      if (closed || role === currentRole) return;
      currentRole = role;
      if (subscribed) {
        void ch.track({ role: currentRole, joinedAt: Date.now() }).catch(() => {});
      }
    },
    stop: () => {
      if (closed) return;
      closed = true;
      subscribed = false;
      void ch.untrack().catch(() => {});
      void supabase.removeChannel(ch);
    },
  };
}