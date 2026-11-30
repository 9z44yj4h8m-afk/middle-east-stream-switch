import { afterEach, describe, expect, it, vi } from "vitest";
import { combineBthCaptureAudio, stopBthCaptureMedia } from "./bth-media";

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