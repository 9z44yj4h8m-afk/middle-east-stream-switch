// One audio track carries both the shared tab/system and the optional microphone.
const audioCleanup = new WeakMap<MediaStream, () => void>();

export async function combineBthCaptureAudio(display: MediaStream, microphone: MediaStream | null): Promise<MediaStream> {
  const inputs = [display, microphone].filter((input): input is MediaStream => Boolean(input?.getAudioTracks().length));
  if (inputs.length < 2) {
    microphone?.getAudioTracks().forEach((track) => display.addTrack(track));
    return display;
  }
  const context = new AudioContext();
  const destination = context.createMediaStreamDestination();
  const originals = inputs.flatMap((input) => input.getAudioTracks());
  try {
    for (const input of inputs) {
      context.createMediaStreamSource(new MediaStream(input.getAudioTracks())).connect(destination);
    }
    await context.resume();
    display.getAudioTracks().forEach((track) => display.removeTrack(track));
    destination.stream.getAudioTracks().forEach((track) => display.addTrack(track));
    audioCleanup.set(display, () => {
      originals.forEach((track) => track.stop());
      void context.close();
    });
    return display;
  } catch (error) {
    originals.forEach((track) => track.stop());
    void context.close();
    throw error;
  }
}

export function stopBthCaptureMedia(media: MediaStream | null): void {
  if (!media) return;
  audioCleanup.get(media)?.();
  audioCleanup.delete(media);
  media.getTracks().forEach((track) => track.stop());
}

const BTH_CAMERA_SIZE = { width: { ideal: 1280 }, height: { ideal: 720 } };

function rearCameraMissing(error: unknown): boolean {
  const name = error instanceof DOMException ? error.name : "";
  return name === "OverconstrainedError" || name === "NotFoundError";
}

// Broadcast video always comes from the device's rear camera; the front camera is never requested.
export async function startBthCameraMedia(micEnabled: boolean): Promise<MediaStream> {
  if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
    throw new Error("الوصول للكاميرا غير متاح في هذا المتصفح.");
  }
  const audio = micEnabled ? { echoCancellation: true, noiseSuppression: true } : false;
  try {
    return await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { exact: "environment" }, ...BTH_CAMERA_SIZE },
      audio,
    });
  } catch (error) {
    if (!rearCameraMissing(error)) throw error;
    return await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: "environment" }, ...BTH_CAMERA_SIZE },
      audio,
    });
  }
}