import { createRef, useState } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BthPlayer, type BthPlayerHandle } from "./bth-player";

vi.mock("./bth-logo", () => ({ BthLogoOverlay: () => null }));

const pipEnabledDescriptor = Object.getOwnPropertyDescriptor(document, "pictureInPictureEnabled");
const pipRequestDescriptor = Object.getOwnPropertyDescriptor(HTMLVideoElement.prototype, "requestPictureInPicture");
afterEach(() => {
  cleanup(); vi.restoreAllMocks();
  if (pipEnabledDescriptor) Object.defineProperty(document, "pictureInPictureEnabled", pipEnabledDescriptor);
  else Reflect.deleteProperty(document, "pictureInPictureEnabled");
  if (pipRequestDescriptor) Object.defineProperty(HTMLVideoElement.prototype, "requestPictureInPicture", pipRequestDescriptor);
  else Reflect.deleteProperty(HTMLVideoElement.prototype, "requestPictureInPicture");
});

function mockFloatingPlayback(request: ReturnType<typeof vi.fn>) {
  Object.defineProperty(document, "pictureInPictureEnabled", { configurable: true, value: true });
  Object.defineProperty(HTMLVideoElement.prototype, "requestPictureInPicture", { configurable: true, value: request });
}

const media = { getTracks: () => [], getAudioTracks: () => [], getVideoTracks: () => [] } as unknown as MediaStream;

function AudiencePlayer({ local = false, minimized = false, screenSharing = false, initialMuted = true }: { local?: boolean; minimized?: boolean; screenSharing?: boolean; initialMuted?: boolean }) {
  const [muted, setMuted] = useState(initialMuted);
  return <BthPlayer stream={null} mediaStream={media} screenSharing={screenSharing} mediaLabel="الشاشة" isLocalPreview={local} isAudienceLive muted={muted} onToggleMute={() => setMuted((value) => !value)} onMutedChange={setMuted} minimized={minimized} onMinimizedChange={() => {}} refreshKey={0} onRefresh={() => {}} onStateChange={() => {}} />;
}

function LocalPreview({ label }: { label: string }) {
  return <BthPlayer stream={null} mediaStream={media} screenSharing={false} mediaLabel={label} isLocalPreview isAudienceLive={false} muted onToggleMute={() => {}} minimized={false} onMinimizedChange={() => {}} refreshKey={0} onRefresh={() => {}} onStateChange={() => {}} />;
}

function MinimizePlayer() {
  const [minimized, setMinimized] = useState(false);
  return <BthPlayer stream={null} mediaStream={media} muted onToggleMute={() => {}} minimized={minimized} onMinimizedChange={setMinimized} refreshKey={0} onRefresh={() => {}} onStateChange={() => {}} />;
}

describe("broadcast minimization", () => {
  it("changes to restore after a successful floating-window request and restores when it closes", async () => {
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
    const request = vi.fn().mockResolvedValue({});
    mockFloatingPlayback(request);
    render(<MinimizePlayer />);
    fireEvent.click(screen.getByRole("button", { name: "تصغير الشاشة" }));
    await waitFor(() => expect(request).toHaveBeenCalledTimes(1));
    expect(screen.getByRole("button", { name: "تكبير الشاشة" })).toBeTruthy();
    const video = screen.getByLabelText("بث البث المباشر");
    fireEvent(video, new Event("leavepictureinpicture"));
    expect(screen.getByRole("button", { name: "تصغير الشاشة" })).toBeTruthy();
  });

  it("keeps in-page minimize and restore available if the browser rejects floating playback", async () => {
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
    const request = vi.fn().mockRejectedValue(new Error("unsupported"));
    mockFloatingPlayback(request);
    render(<MinimizePlayer />);
    fireEvent.click(screen.getByRole("button", { name: "تصغير الشاشة" }));
    await waitFor(() => expect(request).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByRole("button", { name: "تكبير الشاشة" }));
    expect(screen.getByRole("button", { name: "تصغير الشاشة" })).toBeTruthy();
    expect(request).toHaveBeenCalledTimes(1);
  });
});

describe("floating window when the owner starts broadcasting", () => {
  function Owner({ handle }: { handle: React.RefObject<BthPlayerHandle | null> }) {
    return <BthPlayer ref={handle} stream={null} mediaStream={media} mediaLabel="الشاشة" isLocalPreview isAudienceLive muted onToggleMute={() => {}} minimized={false} onMinimizedChange={() => {}} refreshKey={0} onRefresh={() => {}} onStateChange={() => {}} />;
  }

  it("opens the floating window and reports success", async () => {
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
    const request = vi.fn().mockResolvedValue({});
    mockFloatingPlayback(request);
    const handle = createRef<BthPlayerHandle>();
    render(<Owner handle={handle} />);
    await expect(handle.current?.openFloating()).resolves.toBe(true);
    expect(request).toHaveBeenCalledTimes(1);
  });

  it("reports failure when the browser refuses or has no floating window", async () => {
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
    const handle = createRef<BthPlayerHandle>();
    const { unmount } = render(<Owner handle={handle} />);
    await expect(handle.current?.openFloating()).resolves.toBe(false);
    unmount();
    mockFloatingPlayback(vi.fn().mockRejectedValue(new Error("denied")));
    render(<Owner handle={handle} />);
    await expect(handle.current?.openFloating()).resolves.toBe(false);
  });
});

describe("broadcast sound controls", () => {  it("unmutes and plays visitor audio directly after their click", async () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
    render(<AudiencePlayer />);
    const video = screen.getByLabelText("بث الشاشة");
    expect(video).toBeInstanceOf(HTMLVideoElement);
    if (!(video instanceof HTMLVideoElement)) throw new Error("Missing video");
    expect(video.muted).toBe(true);
    play.mockClear();
    fireEvent.click(screen.getByRole("button", { name: "تشغيل صوت البث" }));
    await waitFor(() => expect(video.muted).toBe(false));
    expect(video.volume).toBe(1);
    expect(play).toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "كتم الصوت" }));
    await waitFor(() => expect(video.muted).toBe(true));
  });

  it("keeps the broadcaster's local monitor muted to prevent feedback", () => {
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
    render(<AudiencePlayer local />);
    const video = screen.getByLabelText("بث الشاشة");
    if (!(video instanceof HTMLVideoElement)) throw new Error("Missing video");
    expect(video.muted).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "تشغيل الصوت" }));
    expect(video.muted).toBe(true);
  });

  it("matches the broadcast stage aspect ratio to the shared screen without stretching", async () => {    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
    const { container } = render(<AudiencePlayer screenSharing />);
    const video = screen.getByLabelText("بث الشاشة");
    const stage = container.querySelector(".bth-stage") as HTMLElement | null;
    expect(stage).not.toBeNull();
    Object.defineProperty(video, "videoWidth", { configurable: true, value: 1440 });
    Object.defineProperty(video, "videoHeight", { configurable: true, value: 900 });
    fireEvent(video, new Event("resize"));
    await waitFor(() => expect(stage?.style.aspectRatio).toBe("1.6"));
  });

  it("names the private preview after the rear camera when that is the source", () => {
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
    render(<LocalPreview label="الكاميرا الخلفية" />);
    expect(screen.getByText("معاينة الكاميرا الخلفية — خاص بك")).toBeTruthy();
  });

  it("keeps portrait broadcasts compact instead of stretching the stage to full viewport height", async () => {
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
    const { container } = render(<AudiencePlayer />);
    const video = screen.getByLabelText("بث الشاشة");
    const stage = container.querySelector(".bth-stage") as HTMLElement | null;
    Object.defineProperty(video, "videoWidth", { configurable: true, value: 720 });
    Object.defineProperty(video, "videoHeight", { configurable: true, value: 1280 });
    fireEvent(video, new Event("resize"));
    await waitFor(() => expect(Number(stage?.style.aspectRatio)).toBeCloseTo(4 / 3, 2));
  });

  it("does not detach the live video stream when switching from preview to audience live", () => {
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
    const { rerender } = render(
      <BthPlayer stream={null} mediaStream={media} mediaLabel="الكاميرا الخلفية" isLocalPreview isAudienceLive={false} muted onToggleMute={() => {}} minimized={false} onMinimizedChange={() => {}} refreshKey={0} onRefresh={() => {}} onStateChange={() => {}} />,
    );
    const video = screen.getByLabelText("بث الكاميرا الخلفية") as HTMLVideoElement;
    const srcSpy = vi.spyOn(video, "srcObject", "set");
    rerender(
      <BthPlayer stream={null} mediaStream={media} mediaLabel="الكاميرا الخلفية" isLocalPreview isAudienceLive muted onToggleMute={() => {}} minimized={false} onMinimizedChange={() => {}} refreshKey={0} onRefresh={() => {}} onStateChange={() => {}} />,
    );
    expect(srcSpy).not.toHaveBeenCalled();
  });

  it("falls back to muted autoplay with an unmute button when the browser blocks sound", async () => {
    const play = vi
      .spyOn(HTMLMediaElement.prototype, "play")
      .mockRejectedValueOnce(new DOMException("autoplay blocked", "NotAllowedError"))
      .mockResolvedValue(undefined);
    render(<AudiencePlayer initialMuted={false} />);
    const video = screen.getByLabelText("بث الشاشة") as HTMLVideoElement;
    await waitFor(() => expect(video.muted).toBe(true));
    expect(screen.getByRole("button", { name: "تشغيل صوت البث" })).toBeTruthy();
    expect(play).toHaveBeenCalledTimes(2);
  });

  it("syncs React state when the viewer unmutes via the native video controls", async () => {
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
    render(<AudiencePlayer initialMuted />);
    const video = screen.getByLabelText("بث الشاشة") as HTMLVideoElement;
    expect(screen.getByRole("button", { name: "تشغيل صوت البث" })).toBeTruthy();
    video.muted = false;
    video.volume = 1;
    fireEvent(video, new Event("volumechange"));
    await waitFor(() => expect(screen.queryByRole("button", { name: "تشغيل صوت البث" })).toBeNull());
  });
});