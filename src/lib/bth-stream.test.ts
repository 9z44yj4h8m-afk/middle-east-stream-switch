import { describe, expect, it } from "vitest";
import {
  countBthPresenceViewers,
  formatBthViewerCount,
  getBthEmbedCode,
  getBthEmbedUrl,
  getBthSavedLink,
  getBthOperationalStatus,
  getBthShareUrl,
  hasBthPresenceHost,
  normalizeBthPublicBroadcast,
  parseBthStream,
} from "./bth-stream";

describe("parseBthStream", () => {
  it("parses YouTube watch, short, and live links using youtube.com/embed", () => {
    const res = parseBthStream("https://www.youtube.com/watch?v=dQw4w9WgXcQ", "almoghani.net", true);
    expect(res.ok).toBe(true);
    if (res.ok && res.stream.kind === "embed") {
      expect(res.stream.provider).toBe("youtube");
      expect(res.stream.embedUrl).toContain("https://www.youtube.com/embed/dQw4w9WgXcQ");
      expect(res.stream.embedUrl).toContain("mute=1");
      expect(res.stream.embedUrl).not.toContain("nocookie");
    }

    const liveRes = parseBthStream("https://youtube.com/live/dQw4w9WgXcQ", "almoghani.net", false);
    expect(liveRes.ok).toBe(true);
    if (liveRes.ok && liveRes.stream.kind === "embed") {
      expect(liveRes.stream.embedUrl).toContain("mute=0");
    }
  });

  it("parses Kick, Twitch, and X status links", () => {
    const kick = parseBthStream("https://kick.com/almoghani", "almoghani.net", true);
    expect(kick.ok).toBe(true);
    if (kick.ok && kick.stream.kind === "embed") {
      expect(kick.stream.embedUrl).toBe("https://player.kick.com/almoghani?autoplay=true&muted=true");
    }

    const twitch = parseBthStream("https://www.twitch.tv/almoghani", "almoghani.net", false);
    expect(twitch.ok).toBe(true);
    if (twitch.ok && twitch.stream.kind === "embed") {
      expect(twitch.stream.embedUrl).toBe("https://player.twitch.tv/?channel=almoghani&parent=almoghani.net&muted=false");
    }

    const tweet = parseBthStream("https://x.com/Op430/status/1234567890123456789", "almoghani.net");
    expect(tweet.ok).toBe(true);
    if (tweet.ok && tweet.stream.kind === "embed") {
      expect(tweet.stream.provider).toBe("x");
      expect(tweet.stream.embedUrl).toContain("1234567890123456789");
    }
  });

  it("parses Facebook, Vimeo and Dailymotion links and rejects their non-video pages", () => {
    const fb = parseBthStream("https://www.facebook.com/almoghani/videos/1234567890123", "almoghani.net", true);
    expect(fb.ok && fb.stream.kind === "embed" ? fb.stream.embedUrl : "").toBe(
      "https://www.facebook.com/plugins/video.php?href=https%3A%2F%2Fwww.facebook.com%2Falmoghani%2Fvideos%2F1234567890123&show_text=false&autoplay=true&mute=1",
    );
    const vimeo = parseBthStream("https://vimeo.com/123456789", "almoghani.net", false);
    expect(vimeo.ok && vimeo.stream.kind === "embed" ? vimeo.stream.embedUrl : "").toBe("https://player.vimeo.com/video/123456789?autoplay=1&muted=0&playsinline=1");
    const daily = parseBthStream("https://www.dailymotion.com/video/x8abc12", "almoghani.net", true);
    expect(daily.ok && daily.stream.kind === "embed" ? daily.stream.embedUrl : "").toBe("https://www.dailymotion.com/embed/video/x8abc12?autoplay=1&mute=1");

    expect(parseBthStream("https://www.facebook.com/almoghani", "almoghani.net").ok).toBe(false);
    expect(parseBthStream("https://vimeo.com/about", "almoghani.net").ok).toBe(false);
    expect(parseBthStream("http://www.dailymotion.com/video/x8abc12", "almoghani.net").ok).toBe(false);
  });

  it("keeps the owner's last link after the broadcast stops", () => {
    const stopped = normalizeBthPublicBroadcast({ active: false, updatedAt: "2026-12-31T00:00:00Z", lastSourceUrl: "https://kick.com/almoghani" });
    expect(getBthSavedLink(stopped)).toBe("https://kick.com/almoghani");
    const unsafe = normalizeBthPublicBroadcast({ active: false, updatedAt: "", lastSourceUrl: "javascript:alert(1)" });
    expect(getBthSavedLink(unsafe)).toBe("");
    const live = normalizeBthPublicBroadcast({ active: true, mode: "link", sourceUrl: "https://kick.com/almoghani", startedAt: "" });
    expect(getBthSavedLink(live)).toBe("https://kick.com/almoghani");
  });

  it("supports secure direct HLS streams and rejects unsafe or invalid links", () => {
    const hls = parseBthStream("https://example.com/live/stream.m3u8", "almoghani.net");
    expect(hls.ok).toBe(true);
    if (hls.ok && hls.stream.kind === "video") {
      expect(hls.stream.provider).toBe("direct");
      expect(hls.stream.streamUrl).toBe("https://example.com/live/stream.m3u8");
    }

    expect(parseBthStream("", "almoghani.net").ok).toBe(false);
    expect(parseBthStream("rtmp://live.example.com/app", "almoghani.net").ok).toBe(false);
    expect(parseBthStream("http://insecure.example.com/live.m3u8", "almoghani.net").ok).toBe(false);
    expect(parseBthStream("not-a-url", "almoghani.net").ok).toBe(false);
    expect(parseBthStream("https://example.com/page", "almoghani.net").ok).toBe(false);
  });

  it("normalizes valid public broadcast payloads and rejects unsafe ones", () => {
    const linkState = normalizeBthPublicBroadcast({
      active: true,
      mode: "link",
      sourceUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      label: "YouTube",
      startedAt: "2026-11-27T12:00:00Z",
    });
    expect(linkState).toMatchObject({ active: true, mode: "link", label: "YouTube" });

    const rtcState = normalizeBthPublicBroadcast({
      active: true,
      mode: "webrtc",
      sessionId: "bth_session_12345",
      source: "screen",
      startedAt: "2026-11-27T12:00:00Z",
    });
    expect(rtcState).toMatchObject({ active: true, mode: "webrtc", source: "screen", sessionId: "bth_session_12345" });

    expect(normalizeBthPublicBroadcast({ active: true, mode: "link", sourceUrl: "javascript:alert(1)" })).toBeNull();
    expect(normalizeBthPublicBroadcast({ active: true, mode: "webrtc", sessionId: "bad id!" })).toBeNull();
    expect(normalizeBthPublicBroadcast({ active: false, updatedAt: "2026-11-27T12:00:00Z" })).toEqual({
      active: false,
      updatedAt: "2026-11-27T12:00:00Z",
    });
  });

  it("builds canonical share URLs for friends", () => {
    expect(getBthShareUrl("https://www.almoghani.net", "www.almoghani.net")).toBe("https://almoghani.net/bth");
    expect(getBthShareUrl("https://almoghani.net", "almoghani.net")).toBe("https://almoghani.net/bth");
    expect(getBthShareUrl("http://localhost:8080/", "localhost")).toBe("http://localhost:8080/bth");
    expect(getBthShareUrl()).toBe("https://almoghani.net/bth");
  });

  it("builds canonical embed URLs and safe iframe embed code", () => {
    expect(getBthEmbedUrl("https://www.almoghani.net", "www.almoghani.net")).toBe("https://almoghani.net/bth-embed");
    expect(getBthEmbedUrl("https://almoghani.net", "almoghani.net")).toBe("https://almoghani.net/bth-embed");
    expect(getBthEmbedUrl("http://localhost:8080/", "localhost")).toBe("http://localhost:8080/bth-embed");
    expect(getBthEmbedUrl()).toBe("https://almoghani.net/bth-embed");

    const code = getBthEmbedCode("https://almoghani.net/bth-embed");
    expect(code).toContain('<iframe src="https://almoghani.net/bth-embed"');
    expect(code).toContain('allow="autoplay; fullscreen; picture-in-picture; encrypted-media"');
    expect(code).toContain("allowfullscreen");

    const fallback = getBthEmbedCode("javascript:alert(1)");
    expect(fallback).toContain('src="https://almoghani.net/bth-embed"');
  });

  it("counts only connected viewers from realtime presence and formats Arabic labels", () => {
    const state = {
      host1: [{ role: "host" }],
      viewer1: [{ role: "viewer" }, { role: "viewer" }],
      viewer2: [{ role: "viewer" }],
      idle1: [{ role: "idle" }],
    };
    expect(countBthPresenceViewers(state)).toBe(2);
    expect(countBthPresenceViewers({})).toBe(0);
    expect(hasBthPresenceHost(state)).toBe(true);
    expect(hasBthPresenceHost({ viewer1: [{ role: "viewer" }] })).toBe(false);
    expect(formatBthViewerCount(0)).toBe("0 مشاهد");
    expect(formatBthViewerCount(1)).toBe("1 مشاهد");
    expect(formatBthViewerCount(2)).toBe("2 مشاهدين");
    expect(formatBthViewerCount(5)).toBe("5 مشاهدين");
    expect(formatBthViewerCount(12)).toBe("12 مشاهد");
  });

  it("reports real dashboard states from the saved broadcast and connected host", () => {
    const waiting = normalizeBthPublicBroadcast({ active: true, mode: "webrtc", sessionId: "bth_session_12345", source: "screen" });
    expect(getBthOperationalStatus(null, false)).toBe("offline");
    expect(getBthOperationalStatus(waiting, false)).toBe("waiting");
    expect(getBthOperationalStatus(waiting, true)).toBe("live");
    const linked = normalizeBthPublicBroadcast({ active: true, mode: "link", sourceUrl: "https://youtu.be/dQw4w9WgXcQ" });
    expect(getBthOperationalStatus(linked, false)).toBe("link");
  });
});