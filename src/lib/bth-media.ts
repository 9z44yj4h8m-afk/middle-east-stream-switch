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