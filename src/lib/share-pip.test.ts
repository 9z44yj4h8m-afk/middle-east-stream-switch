import { describe, expect, it, vi } from "vitest";
import { closeSharePip, openSharePip, shareMiniBox } from "./share-pip";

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
    const video = { videoWidth: 1280, webkitSupportsPresentationMode: () => true } as unknown as HTMLVideoElement & { webkitPresentationMode?: string };
    const webkitSetPresentationMode = vi.fn((mode: string) => { video.webkitPresentationMode = mode; });
    Object.assign(video, { webkitSetPresentationMode });
    expect(await openSharePip(video, {} as Document)).toBe(true);
    expect(webkitSetPresentationMode).toHaveBeenCalledWith("picture-in-picture");
  });
  it("falls back to the Safari mode when the standard call is refused", async () => {
    const video = { videoWidth: 1280, requestPictureInPicture: vi.fn().mockRejectedValue(new Error("denied")), webkitSupportsPresentationMode: () => true } as unknown as HTMLVideoElement & { webkitPresentationMode?: string };
    const webkitSetPresentationMode = vi.fn((mode: string) => { video.webkitPresentationMode = mode; });
    Object.assign(video, { webkitSetPresentationMode });
    expect(await openSharePip(video, { pictureInPictureEnabled: true } as Document)).toBe(true);
    expect(webkitSetPresentationMode).toHaveBeenCalledWith("picture-in-picture");
  });
  it("keeps the shared screen full size when a phone ignores the request", async () => {
    const webkitSetPresentationMode = vi.fn();
    const video = { videoWidth: 1280, webkitPresentationMode: "inline", webkitSupportsPresentationMode: () => true, webkitSetPresentationMode } as unknown as HTMLVideoElement;
    expect(await openSharePip(video, {} as Document)).toBe(false);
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

describe("in-page miniature placement", () => {
  const phone = { width: 440, height: 807 };
  it("starts in the bottom corner", () => {
    expect(shareMiniBox(null, 280, phone)).toEqual({ left: 14, top: 807 - 157.5 - 14, width: 280, height: 157.5 });
  });
  it("follows the drag but never leaves the screen", () => {
    expect(shareMiniBox({ x: 100, y: 200 }, 200, phone)).toMatchObject({ left: 100, top: 200 });
    expect(shareMiniBox({ x: -50, y: -50 }, 200, phone)).toMatchObject({ left: 14, top: 14 });
    expect(shareMiniBox({ x: 9999, y: 9999 }, 200, phone)).toMatchObject({ left: 440 - 200 - 14, top: 807 - 112.5 - 14 });
  });
  it("shrinks a size wider than the screen", () => {
    expect(shareMiniBox(null, 360, { width: 320, height: 600 }).width).toBe(292);
  });
});
