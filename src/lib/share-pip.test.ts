import { describe, expect, it, vi } from "vitest";
import { closeSharePip, openSharePip } from "./share-pip";

describe("screen sharing picture in picture", () => {
  it("opens the displayed video without changing its stream", async () => {
    const stream = {};
    const requestPictureInPicture = vi.fn().mockResolvedValue({});
    const video = { videoWidth: 1280, srcObject: stream, requestPictureInPicture } as unknown as HTMLVideoElement;
    expect(await openSharePip(video, { pictureInPictureEnabled: true } as Document)).toBe(true);
    expect(requestPictureInPicture).toHaveBeenCalledOnce();
    expect(video.srcObject).toBe(stream);
  });
  it("returns the in-page fallback when unsupported or refused", async () => {
    expect(await openSharePip(null, {} as Document)).toBe(false);
    const video = { videoWidth: 1280, requestPictureInPicture: vi.fn().mockRejectedValue(new Error("denied")) } as unknown as HTMLVideoElement;
    expect(await openSharePip(video, { pictureInPictureEnabled: true } as Document)).toBe(false);
    expect(await openSharePip(video, {} as Document)).toBe(false);
  });
  it("uses the Safari presentation mode when available", async () => {
    const webkitSetPresentationMode = vi.fn();
    const video = { videoWidth: 1280, webkitSupportsPresentationMode: () => true, webkitSetPresentationMode } as unknown as HTMLVideoElement;
    expect(await openSharePip(video, {} as Document)).toBe(true);
    expect(webkitSetPresentationMode).toHaveBeenCalledWith("picture-in-picture");
  });
  it("closes only this page's floating video", async () => {
    const video = {} as HTMLVideoElement;
    const exitPictureInPicture = vi.fn().mockResolvedValue(undefined);
    await closeSharePip(video, { pictureInPictureElement: video, exitPictureInPicture } as unknown as Document);
    expect(exitPictureInPicture).toHaveBeenCalledOnce();
    exitPictureInPicture.mockClear();
    await closeSharePip(video, { pictureInPictureElement: {}, exitPictureInPicture } as unknown as Document);
    expect(exitPictureInPicture).not.toHaveBeenCalled();
  });
});