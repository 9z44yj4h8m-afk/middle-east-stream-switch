import { describe, expect, it, vi } from "vitest";
import { replaceShareScreen, requestShareScreen } from "./share-media";
describe("host screen sharing", () => {
  it("requests only a screen, not a microphone or camera", async () => {
    const request = vi.fn().mockResolvedValue({});
    await requestShareScreen(request);
    expect(request).toHaveBeenCalledExactlyOnceWith({ video: true, audio: false });
  });
  it("does not retry when screen permission is declined", async () => {
    const request = vi.fn().mockRejectedValue(new DOMException("denied", "NotAllowedError"));
    await expect(requestShareScreen(request)).rejects.toThrow("لم تسمح");
    expect(request).toHaveBeenCalledTimes(1);
  });
  it("explains unsupported screen capture rather than requesting a camera", async () => {
    await expect(requestShareScreen(undefined)).rejects.toThrow("لا يدعم مشاركة الشاشة");
  });
  it("stops the new capture when replacing the screen fails", async () => {
    const track = { stop: vi.fn() };
    const stream = { getVideoTracks: () => [track], getTracks: () => [track] } as unknown as MediaStream;
    const sender = { replaceTrack: vi.fn().mockRejectedValue(new Error("failed")) };
    await expect(replaceShareScreen(sender, stream)).rejects.toThrow("failed");
    expect(track.stop).toHaveBeenCalledOnce();
  });
});
