import { useState } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BthPlayer } from "./bth-player";

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

const media = { getTracks: () => [], getAudioTracks: () => [] } as unknown as MediaStream;

function AudiencePlayer({ local = false }: { local?: boolean }) {
  const [muted, setMuted] = useState(true);
  return <BthPlayer stream={null} mediaStream={media} mediaLabel="الشاشة" isLocalPreview={local} isAudienceLive muted={muted} onToggleMute={() => setMuted((value) => !value)} minimized={false} onMinimizedChange={() => {}} refreshKey={0} onRefresh={() => {}} onStateChange={() => {}} />;
}

describe("broadcast sound controls", () => {
  it("unmutes and plays visitor audio directly after their click", async () => {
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
});