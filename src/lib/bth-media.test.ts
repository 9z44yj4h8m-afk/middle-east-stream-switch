import { afterEach, describe, expect, it, vi } from "vitest";
import { combineBthCaptureAudio, startBthCameraMedia, stopBthCaptureMedia } from "./bth-media";

class Track {
  constructor(public kind: string, public id: string) {}
  stop = vi.fn();
}
class Stream {
  constructor(private tracks: Track[] = []) {}
  getTracks() { return [...this.tracks]; }
  getAudioTracks() { return this.tracks.filter((track) => track.kind === "audio"); }
  addTrack(track: Track) { this.tracks.push(track); }
  removeTrack(track: Track) { this.tracks = this.tracks.filter((item) => item !== track); }
}
afterEach(() => vi.unstubAllGlobals());

describe("shared-screen audience audio", () => {
  it("sends shared-screen sound and microphone through a single mixed audio track and releases both", async () => {
    const screenAudio = new Track("audio", "tab");
    const micAudio = new Track("audio", "mic");
    const screenVideo = new Track("video", "screen");
    const mixed = new Track("audio", "mix");
    const connect = vi.fn();
    const close = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("MediaStream", Stream);
    vi.stubGlobal("AudioContext", class {
      createMediaStreamDestination() { return { stream: new Stream([mixed]) }; }
      createMediaStreamSource() { return { connect }; }
      resume = vi.fn().mockResolvedValue(undefined);
      close = close;
    });
    const display = new Stream([screenVideo, screenAudio]) as unknown as MediaStream;
    await combineBthCaptureAudio(display, new Stream([micAudio]) as unknown as MediaStream);
    expect(connect).toHaveBeenCalledTimes(2);
    expect(display.getAudioTracks()).toEqual([mixed]);
    expect(display.getTracks()).toEqual([screenVideo, mixed]);
    stopBthCaptureMedia(display);
    expect(screenAudio.stop).toHaveBeenCalledOnce();
    expect(micAudio.stop).toHaveBeenCalledOnce();
    expect(mixed.stop).toHaveBeenCalledOnce();
    expect(close).toHaveBeenCalledOnce();
  });

  it("preserves shared audio without opening a microphone when it is disabled", async () => {
    const tab = new Track("audio", "tab");
    const display = new Stream([tab]) as unknown as MediaStream;
    await combineBthCaptureAudio(display, null);
    expect(display.getAudioTracks()).toEqual([tab]);
    expect(tab.stop).not.toHaveBeenCalled();
  });

  it("adds microphone audio when the browser provides no shared-screen audio", async () => {
    const mic = new Track("audio", "mic");
    const display = new Stream([new Track("video", "screen")]) as unknown as MediaStream;
    await combineBthCaptureAudio(display, new Stream([mic]) as unknown as MediaStream);
    expect(display.getAudioTracks()).toEqual([mic]);
  });
});

describe("broadcast camera source", () => {
  const REAR_SIZE = { width: { ideal: 1280 }, height: { ideal: 720 } };

  function stubGetUserMedia(impl: (constraints: MediaStreamConstraints) => Promise<MediaStream>) {
    const getUserMedia = vi.fn(impl);
    vi.stubGlobal("navigator", { mediaDevices: { getUserMedia } });
    return getUserMedia;
  }

  it("opens the rear camera and never the front one", async () => {
    const stream = new Stream([new Track("video", "rear")]) as unknown as MediaStream;
    const getUserMedia = stubGetUserMedia(async () => stream);
    const result = await startBthCameraMedia(false);
    expect(result).toBe(stream);
    expect(getUserMedia).toHaveBeenCalledWith({
      video: { facingMode: { exact: "environment" }, ...REAR_SIZE },
      audio: false,
    });
  });

  it("keeps the microphone on when the owner enabled it", async () => {
    const stream = new Stream([new Track("video", "rear")]) as unknown as MediaStream;
    const getUserMedia = stubGetUserMedia(async () => stream);
    await startBthCameraMedia(true);
    const constraints = getUserMedia.mock.calls[0]?.[0] as MediaStreamConstraints;
    expect(constraints.audio).not.toBe(false);
  });

  it("falls back to the device's only camera when it has no rear one", async () => {
    const stream = new Stream([new Track("video", "webcam")]) as unknown as MediaStream;
    const getUserMedia = stubGetUserMedia(async () => {
      if (getUserMedia.mock.calls.length === 1) throw new DOMException("no rear camera", "OverconstrainedError");
      return stream;
    });
    const result = await startBthCameraMedia(false);
    expect(result).toBe(stream);
    expect(getUserMedia).toHaveBeenCalledTimes(2);
    const second = getUserMedia.mock.calls[1]?.[0] as MediaStreamConstraints;
    expect(second.video).toEqual({ facingMode: { ideal: "environment" }, ...REAR_SIZE });
  });

  it("does not ask a second time when the owner denies camera permission", async () => {
    const getUserMedia = stubGetUserMedia(async () => {
      throw new DOMException("denied", "NotAllowedError");
    });
    await expect(startBthCameraMedia(false)).rejects.toThrow("denied");
    expect(getUserMedia).toHaveBeenCalledOnce();
  });
});