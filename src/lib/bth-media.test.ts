import { afterEach, describe, expect, it, vi } from "vitest";
import { combineBthCaptureAudio, restoreBthCameraVideo, startBthCameraMedia, stopBthCaptureMedia } from "./bth-media";

class Track {
  enabled = true;
  constructor(public kind: string, public id: string) {}
  stop = vi.fn();
}
class Stream {
  constructor(private tracks: Track[] = []) {}
  getTracks() { return [...this.tracks]; }
  getAudioTracks() { return this.tracks.filter((track) => track.kind === "audio"); }
  getVideoTracks() { return this.tracks.filter((track) => track.kind === "video"); }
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

  it("keeps working screen audio instead of silence when AudioContext remains suspended", async () => {
    const screenAudio = new Track("audio", "tab");
    const micAudio = new Track("audio", "mic");
    const mixed = new Track("audio", "silent-mix");
    const close = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("MediaStream", Stream);
    const suspendedCtx = {
      state: "suspended",
      createMediaStreamDestination: () => ({ stream: new Stream([mixed]) }),
      createMediaStreamSource: () => ({ connect: vi.fn() }),
      resume: vi.fn().mockResolvedValue(undefined),
      close,
    } as unknown as AudioContext;
    const display = new Stream([new Track("video", "screen"), screenAudio]) as unknown as MediaStream;
    await combineBthCaptureAudio(display, new Stream([micAudio]) as unknown as MediaStream, suspendedCtx);
    expect(display.getAudioTracks()).toEqual([screenAudio]);
    expect(screenAudio.enabled).toBe(true);
    expect(screenAudio.stop).not.toHaveBeenCalled();
    expect(micAudio.stop).toHaveBeenCalledOnce();
    expect(close).toHaveBeenCalledOnce();
  });
});

describe("broadcast camera source", () => {
  function stubGetUserMedia(
    impl: (constraints: MediaStreamConstraints) => Promise<MediaStream>,
    devices: Array<{ kind: string; deviceId: string; label: string }> = [],
  ) {
    const getUserMedia = vi.fn(impl);
    const enumerateDevices = vi.fn(async () => devices);
    vi.stubGlobal("navigator", { mediaDevices: { getUserMedia, enumerateDevices } });
    return getUserMedia;
  }

  it("opens the rear camera and never the front one", async () => {
    const stream = new Stream([new Track("video", "rear")]) as unknown as MediaStream;
    const getUserMedia = stubGetUserMedia(async () => stream);
    const result = await startBthCameraMedia(false);
    expect(result).toBe(stream);
    expect(getUserMedia).toHaveBeenCalledWith({
      video: { facingMode: { exact: "environment" } },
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
      if (getUserMedia.mock.calls.length === 1) throw new DOMException("no exact rear", "OverconstrainedError");
      if (getUserMedia.mock.calls.length === 2) throw { name: "ConstraintNotSatisfiedError" };
      return stream;
    });
    const result = await startBthCameraMedia(false);
    expect(result).toBe(stream);
    expect(getUserMedia).toHaveBeenCalledTimes(3);
    const third = getUserMedia.mock.calls[2]?.[0] as MediaStreamConstraints;
    expect(third.video).toEqual({ facingMode: { ideal: "environment" } });
    for (const call of getUserMedia.mock.calls) {
      expect(JSON.stringify(call[0])).not.toContain('"user"');
    }
  });

  it("selects a labeled rear camera by deviceId when facingMode constraints fail", async () => {
    const stream = new Stream([new Track("video", "rear-id")]) as unknown as MediaStream;
    const getUserMedia = stubGetUserMedia(
      async () => {
        if (getUserMedia.mock.calls.length <= 2) throw new Error("facingMode unsupported");
        return stream;
      },
      [
        { kind: "videoinput", deviceId: "cam-front", label: "Front Camera" },
        { kind: "videoinput", deviceId: "cam-rear", label: "Back Triple Camera" },
      ],
    );
    const result = await startBthCameraMedia(false);
    expect(result).toBe(stream);
    expect(getUserMedia.mock.calls[2]?.[0]).toEqual({
      video: { deviceId: { exact: "cam-rear" } },
      audio: false,
    });
  });

  it("does not ask a second time when the owner denies camera permission", async () => {
    const getUserMedia = stubGetUserMedia(async () => {
      throw new DOMException("denied", "NotAllowedError");
    });
    await expect(startBthCameraMedia(false)).rejects.toThrow("denied");
    expect(getUserMedia).toHaveBeenCalledOnce();
  });
});

describe("rear camera recovery", () => {
  it("swaps a closed camera for a fresh rear one and keeps the microphone", async () => {
    const dead = new Track("video", "dead");
    const mic = new Track("audio", "mic");
    const live = new Stream([dead, mic]);
    const fresh = new Track("video", "fresh");
    const getUserMedia = vi.fn(async (_c: MediaStreamConstraints) => new Stream([fresh]) as unknown as MediaStream);
    vi.stubGlobal("navigator", { mediaDevices: { getUserMedia, enumerateDevices: vi.fn(async () => []) } });
    const track = await restoreBthCameraVideo(live as unknown as MediaStream);
    expect(track).toBe(fresh);
    expect(live.getTracks()).toEqual([mic, fresh]);
    expect(dead.stop).toHaveBeenCalled();
    expect(mic.stop).not.toHaveBeenCalled();
    expect(getUserMedia).toHaveBeenCalledWith({ video: { facingMode: { exact: "environment" } }, audio: false });
  });

  it("releases a frozen camera the phone still holds, then opens the rear camera again", async () => {
    const frozen = new Track("video", "frozen");
    const mic = new Track("audio", "mic");
    const live = new Stream([frozen, mic]);
    const fresh = new Track("video", "fresh");
    const getUserMedia = vi.fn(async (_c: MediaStreamConstraints) => {
      if (!frozen.stop.mock.calls.length) throw new DOMException("camera busy", "NotReadableError");
      return new Stream([fresh]) as unknown as MediaStream;
    });
    vi.stubGlobal("navigator", { mediaDevices: { getUserMedia, enumerateDevices: vi.fn(async () => []) } });
    const track = await restoreBthCameraVideo(live as unknown as MediaStream);
    expect(track).toBe(fresh);
    expect(live.getTracks()).toEqual([mic, fresh]);
    expect(mic.stop).not.toHaveBeenCalled();
  });
});
