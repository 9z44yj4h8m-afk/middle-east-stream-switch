// One audio track carries both the shared tab/system and the optional microphone.
const audioCleanup = new WeakMap<MediaStream, () => void>();

async function resumeAudioContext(context: AudioContext): Promise<boolean> {
  const state = (context as { state?: AudioContextState }).state;
  if (state === "running") return true;
  try {
    await Promise.race([
      context.resume(),
      new Promise<void>((resolve) => setTimeout(resolve, 600)),
    ]);
  } catch {
    return false;
  }
  const nextState = (context as { state?: AudioContextState }).state;
  return nextState === undefined || nextState === "running";
}

export async function combineBthCaptureAudio(
  display: MediaStream,
  microphone: MediaStream | null,
  precreatedContext?: AudioContext | null,
): Promise<MediaStream> {
  const inputs = [display, microphone].filter((input): input is MediaStream => Boolean(input?.getAudioTracks().length));
  if (inputs.length < 2) {
    if (precreatedContext) void precreatedContext.close().catch(() => {});
    microphone?.getAudioTracks().forEach((track) => {
      track.enabled = true;
      display.addTrack(track);
    });
    display.getAudioTracks().forEach((track) => { track.enabled = true; });
    return display;
  }
  const context = precreatedContext ?? new AudioContext();
  const destination = context.createMediaStreamDestination();
  const originals = inputs.flatMap((input) => input.getAudioTracks());
  try {
    for (const input of inputs) {
      context.createMediaStreamSource(new MediaStream(input.getAudioTracks())).connect(destination);
    }
    const running = await resumeAudioContext(context);
    if (!running) {
      microphone?.getAudioTracks().forEach((track) => track.stop());
      display.getAudioTracks().forEach((track) => { track.enabled = true; });
      void context.close().catch(() => {});
      return display;
    }
    display.getAudioTracks().forEach((track) => display.removeTrack(track));
    destination.stream.getAudioTracks().forEach((track) => {
      track.enabled = true;
      display.addTrack(track);
    });
    audioCleanup.set(display, () => {
      originals.forEach((track) => track.stop());
      void context.close().catch(() => {});
    });
    return display;
  } catch (error) {
    originals.forEach((track) => track.stop());
    void context.close().catch(() => {});
    throw error;
  }
}

export function stopBthCaptureMedia(media: MediaStream | null): void {
  if (!media) return;
  audioCleanup.get(media)?.();
  audioCleanup.delete(media);
  media.getTracks().forEach((track) => track.stop());
}

function errorName(error: unknown): string {
  if (error && typeof error === "object" && "name" in error && typeof (error as { name: unknown }).name === "string") {
    return (error as { name: string }).name;
  }
  return "";
}

function isPermissionError(error: unknown): boolean {
  const name = errorName(error);
  return name === "NotAllowedError" || name === "PermissionDeniedError" || name === "SecurityError";
}

async function findRearCameraDeviceId(): Promise<string | null> {
  if (typeof navigator === "undefined" || !navigator.mediaDevices?.enumerateDevices) return null;
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    const cameras = devices.filter((d) => d.kind === "videoinput" && d.deviceId);
    const rear = cameras.find((d) => /back|rear|environment|خلف/i.test(d.label));
    return rear?.deviceId ?? null;
  } catch {
    return null;
  }
}

// Broadcast video always comes from the device's rear camera; the front camera is never requested.
export async function startBthCameraMedia(micEnabled: boolean): Promise<MediaStream> {
  if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
    throw new Error("الوصول للكاميرا غير متاح في هذا المتصفح.");
  }
  const audio = micEnabled ? { echoCancellation: true, noiseSuppression: true } : false;
  const attempts: MediaStreamConstraints[] = [
    { video: { facingMode: { exact: "environment" } }, audio },
    { video: { facingMode: "environment" }, audio },
  ];
  let lastError: unknown;
  for (const constraints of attempts) {
    try {
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      stream.getAudioTracks().forEach((track) => { track.enabled = true; });
      return stream;
    } catch (error) {
      if (isPermissionError(error)) throw error;
      lastError = error;
    }
  }
  const rearDeviceId = await findRearCameraDeviceId();
  const fallbacks: MediaStreamConstraints[] = [
    ...(rearDeviceId ? [{ video: { deviceId: { exact: rearDeviceId } }, audio: micEnabled ? true : false }] : []),
    { video: { facingMode: { ideal: "environment" } }, audio: micEnabled ? true : false },
    { video: true, audio: micEnabled ? true : false },
  ];
  for (const constraints of fallbacks) {
    try {
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      stream.getAudioTracks().forEach((track) => { track.enabled = true; });
      return stream;
    } catch (error) {
      if (isPermissionError(error)) throw error;
      lastError = error;
    }
  }
  throw lastError instanceof Error ? lastError : new Error("تعذر تشغيل الكاميرا الخلفية على هذا الجهاز.");
}

/** Reopens the rear camera after the phone closed it, keeping the same stream so viewers and the preview carry on. */
export async function restoreBthCameraVideo(media: MediaStream): Promise<MediaStreamTrack> {
  let fresh: MediaStream;
  try {
    fresh = await startBthCameraMedia(false);
  } catch {
    // Some phones refuse to open the camera again while the frozen one still holds it.
    media.getVideoTracks().forEach((old) => old.stop());
    fresh = await startBthCameraMedia(false);
  }
  const next = fresh.getVideoTracks()[0];
  if (!next) { fresh.getTracks().forEach((track) => track.stop()); throw new Error("تعذر إعادة تشغيل الكاميرا الخلفية."); }
  for (const old of media.getVideoTracks()) { media.removeTrack(old); old.stop(); }
  media.addTrack(next);
  return next;
}
