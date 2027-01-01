import { useSyncExternalStore } from "react";
import type { BthPresenceRole, BthPublicBroadcast, BthStream } from "./bth-stream";
import { startBthBroadcaster, startBthPresence, type BthPresenceHandle } from "./bth-webrtc";
import { restoreBthCameraVideo, stopBthCaptureMedia } from "./bth-media";

export type BthSessionSnapshot = {
  stream: BthStream | null;
  localMedia: MediaStream | null;
  captureSource: "screen" | "camera";
  micEnabled: boolean;
  audienceLive: boolean;
  publicState: BthPublicBroadcast | null;
  peerCount: number;
  presenceViewers: number;
  hostOnline: boolean;
  minimized: boolean;
};

const initialSnapshot: BthSessionSnapshot = {
  stream: null,
  localMedia: null,
  captureSource: "screen",
  micEnabled: true,
  audienceLive: false,
  publicState: null,
  peerCount: 0,
  presenceViewers: 0,
  hostOnline: false,
  minimized: false,
};

let snapshot: BthSessionSnapshot = initialSnapshot;
let broadcaster: { stop: () => void; replaceVideoTrack: (track: MediaStreamTrack) => void; announce: () => void } | null = null;
let presence: BthPresenceHandle | null = null;
let pageMounted = false;
let monitorMounted = false;
let wakeLock: { release: () => Promise<void> } | null = null;
let unloadBound = false;
let visibilityBound = false;

const listeners = new Set<() => void>();

function emit(next: Partial<BthSessionSnapshot>) {
  snapshot = { ...snapshot, ...next };
  syncBackgroundGuards();
  for (const fn of listeners) fn();
}

function handleBeforeUnload(ev: BeforeUnloadEvent) {
  if (snapshot.audienceLive && snapshot.localMedia) {
    ev.preventDefault();
    ev.returnValue = "";
  }
}

async function requestWakeLock() {
  if (typeof navigator === "undefined" || wakeLock) return;
  const nav = navigator as Navigator & { wakeLock?: { request: (type: "screen") => Promise<{ release: () => Promise<void> }> } };
  if (!nav.wakeLock?.request) return;
  try {
    wakeLock = await nav.wakeLock.request("screen");
  } catch {
    /* ignore unsupported/background errors */
  }
}

function releaseWakeLock() {
  if (!wakeLock) return;
  const current = wakeLock;
  wakeLock = null;
  void current.release().catch(() => {});
}

function handleVisibilityChange() {
  if (typeof document === "undefined") return;
  if (document.visibilityState === "visible" && (snapshot.audienceLive || snapshot.localMedia)) {
    void requestWakeLock();
    // Viewers who lost the picture while this phone was away reconnect on this call.
    broadcaster?.announce();
  }
}

function resolvePresenceRole(): BthPresenceRole {
  if (snapshot.audienceLive) return "host";
  if (pageMounted && snapshot.publicState?.active) return "viewer";
  return "idle";
}

function syncPresence() {
  const shouldStayConnected = pageMounted || monitorMounted || snapshot.audienceLive || Boolean(snapshot.localMedia);
  if (!shouldStayConnected) {
    if (presence) {
      presence.stop();
      presence = null;
    }
    return;
  }
  const role = resolvePresenceRole();
  if (!presence) {
    presence = startBthPresence(role, (count) => {
      if (snapshot.presenceViewers !== count) {
        snapshot = { ...snapshot, presenceViewers: count };
        for (const fn of listeners) fn();
      }
    }, (hostOnline) => {
      if (snapshot.hostOnline !== hostOnline) {
        snapshot = { ...snapshot, hostOnline };
        for (const fn of listeners) fn();
      }
    });
  } else {
    presence.setRole(role);
  }
}

function syncBackgroundGuards() {
  if (typeof window === "undefined") return;
  const needsGuard = Boolean(snapshot.localMedia && snapshot.audienceLive);
  if (needsGuard && !unloadBound) {
    window.addEventListener("beforeunload", handleBeforeUnload);
    unloadBound = true;
  } else if (!needsGuard && unloadBound) {
    window.removeEventListener("beforeunload", handleBeforeUnload);
    unloadBound = false;
  }

  const needsWake = Boolean(snapshot.localMedia || snapshot.audienceLive);
  if (needsWake) {
    void requestWakeLock();
    if (!visibilityBound && typeof document !== "undefined") {
      document.addEventListener("visibilitychange", handleVisibilityChange);
      visibilityBound = true;
    }
  } else {
    releaseWakeLock();
    if (visibilityBound && typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      visibilityBound = false;
    }
  }
  syncPresence();
}

export function getBthSession(): BthSessionSnapshot {
  return snapshot;
}

export function subscribeBthSession(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useBthSession(): BthSessionSnapshot {
  return useSyncExternalStore(subscribeBthSession, getBthSession, () => initialSnapshot);
}

export function setBthPageMounted(mounted: boolean) {
  pageMounted = mounted;
  syncPresence();
}

export function setBthMonitorMounted(mounted: boolean) {
  monitorMounted = mounted;
  syncPresence();
}

export function setBthCaptureSource(captureSource: "screen" | "camera") {
  emit({ captureSource });
}

export function setBthMicEnabled(micEnabled: boolean) {
  emit({ micEnabled });
}

export function setBthMinimized(minimized: boolean) {
  emit({ minimized });
}

export function setBthStream(stream: BthStream | null) {
  emit({ stream });
}

export function setBthPublicState(publicState: BthPublicBroadcast | null) {
  emit({ publicState });
}

export function setBthAudienceLive(audienceLive: boolean) {
  emit({ audienceLive });
}

function whenPageVisible(): Promise<void> {
  if (typeof document === "undefined" || document.visibilityState === "visible") return Promise.resolve();
  return new Promise((resolve) => {
    const check = () => {
      if (document.visibilityState !== "visible") return;
      document.removeEventListener("visibilitychange", check);
      resolve();
    };
    document.addEventListener("visibilitychange", check);
  });
}

// Phones close the rear camera when the page leaves the screen (floating picture, app switch).
// Reopen it as soon as the page is back instead of ending the whole broadcast.
function watchBthCamera(media: MediaStream, track: MediaStreamTrack, onLost: () => void) {
  let recovering = false;
  let timer: ReturnType<typeof setTimeout> | null = null;
  const current = () => snapshot.localMedia === media && media.getVideoTracks().includes(track);
  const cleanup = () => {
    if (timer) clearTimeout(timer);
    timer = null;
    track.removeEventListener("mute", schedule);
    if (typeof document !== "undefined") document.removeEventListener("visibilitychange", onVisible);
  };
  const recover = async () => {
    if (recovering || snapshot.localMedia !== media) return;
    recovering = true;
    cleanup();
    for (let attempt = 0; attempt < 8; attempt++) {
      await whenPageVisible();
      if (snapshot.localMedia !== media) return;
      try {
        const next = await restoreBthCameraVideo(media);
        if (snapshot.localMedia !== media) { next.stop(); return; }
        broadcaster?.replaceVideoTrack(next);
        watchBthCamera(media, next, onLost);
        emit({});
        return;
      } catch {
        await new Promise((resolve) => setTimeout(resolve, Math.min(1000 * (attempt + 1), 4000)));
      }
    }
    if (snapshot.localMedia === media) onLost();
  };
  // A camera still frozen a moment after the page is on screen will not wake by itself.
  function schedule() {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      if (!current()) { cleanup(); return; }
      if (typeof document !== "undefined" && document.visibilityState !== "visible") return;
      if (track.muted || track.readyState === "ended") void recover();
    }, 2500);
  }
  function onVisible() {
    if (!current()) { cleanup(); return; }
    if (document.visibilityState === "visible") schedule();
  }
  track.addEventListener("ended", () => void recover(), { once: true });
  track.addEventListener("mute", schedule);
  if (typeof document !== "undefined") document.addEventListener("visibilitychange", onVisible);
}

export function setBthLocalMedia(media: MediaStream | null, onTrackEnded?: () => void) {
  if (snapshot.localMedia && snapshot.localMedia !== media) {
    stopBthCaptureMedia(snapshot.localMedia);
  }
  if (media && onTrackEnded) {
    const primaryVideo = media.getVideoTracks()[0];
    if (primaryVideo) {
      if (snapshot.captureSource === "camera") watchBthCamera(media, primaryVideo, onTrackEnded);
      else primaryVideo.addEventListener("ended", onTrackEnded, { once: true });
    }
  }
  emit({ localMedia: media });
}

export function startBthSessionBroadcaster(media: MediaStream, sessionId: string) {
  broadcaster?.stop();
  broadcaster = startBthBroadcaster(media, sessionId, (peerCount) => {
    emit({ peerCount });
  });
}

export function stopBthSessionBroadcaster() {
  broadcaster?.stop();
  broadcaster = null;
  emit({ peerCount: 0, audienceLive: false });
}

export function stopBthSessionLocalMedia() {
  broadcaster?.stop();
  broadcaster = null;
  stopBthCaptureMedia(snapshot.localMedia);
  emit({ localMedia: null, peerCount: 0 });
}

export function getBthLiveViewerCount(s: BthSessionSnapshot): number {
  if (!s.audienceLive && !s.publicState?.active) return 0;
  return Math.max(s.presenceViewers, s.peerCount);
}