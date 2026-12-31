export type BthProviderId = "youtube" | "kick" | "twitch" | "x" | "facebook" | "vimeo" | "dailymotion" | "direct";

export type BthStream =
  | { kind: "embed"; provider: Exclude<BthProviderId, "direct">; label: string; embedUrl: string; sourceUrl: string; canJsMute: boolean }
  | { kind: "video"; provider: "direct"; label: string; streamUrl: string; sourceUrl: string };

export type BthParseResult =
  | { ok: true; stream: BthStream }
  | { ok: false; error: string };

export type BthProviderChip = {
  id: Exclude<BthProviderId, "direct">;
  name: string;
  placeholder: string;
  hint: string;
};

export const BTH_PROVIDERS: readonly BthProviderChip[] = [
  { id: "youtube", name: "YouTube", placeholder: "https://www.youtube.com/watch?v=...", hint: "رابط فيديو أو بث مباشر من يوتيوب" },
  { id: "kick", name: "Kick", placeholder: "https://kick.com/channel", hint: "رابط قناة بث مباشر على Kick" },
  { id: "twitch", name: "Twitch", placeholder: "https://www.twitch.tv/channel", hint: "رابط قناة بث مباشر على Twitch" },
  { id: "x", name: "X (تويتر)", placeholder: "https://x.com/username/status/...", hint: "رابط منشور فيديو أو بث من تويتر (X)" },
  { id: "facebook", name: "Facebook", placeholder: "https://www.facebook.com/page/videos/...", hint: "رابط فيديو أو بث مباشر عام من فيسبوك" },
  { id: "vimeo", name: "Vimeo", placeholder: "https://vimeo.com/123456789", hint: "رابط فيديو أو حدث مباشر من Vimeo" },
  { id: "dailymotion", name: "Dailymotion", placeholder: "https://www.dailymotion.com/video/...", hint: "رابط فيديو أو بث مباشر من Dailymotion" },
] as const;

export function extractYoutubeId(input: string): string | null {
  try {
    const url = new URL(input.trim());
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password || url.port) return null;
    const host = url.hostname.toLowerCase();
    const valid = (id: string | null) => (id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null);
    if (host === "youtu.be" || host === "www.youtu.be") {
      return valid(url.pathname.match(/^\/([A-Za-z0-9_-]{11})\/?$/)?.[1] ?? null);
    }
    if (!["youtube.com", "www.youtube.com", "m.youtube.com"].includes(host)) return null;
    if (url.pathname === "/watch") return valid(url.searchParams.get("v"));
    return valid(url.pathname.match(/^\/(?:live|embed|shorts)\/([A-Za-z0-9_-]{11})\/?$/)?.[1] ?? null);
  } catch {
    return null;
  }
}

export function extractTweetId(input: string): string | null {
  try {
    const url = new URL(input.trim());
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password || url.port) return null;
    const host = url.hostname.toLowerCase();
    if (!["x.com", "www.x.com", "twitter.com", "www.twitter.com", "mobile.twitter.com", "mobile.x.com"].includes(host)) return null;
    return url.pathname.match(/^\/[A-Za-z0-9_]{1,15}\/status\/(\d{5,25})\/?$/)?.[1] ?? null;
  } catch {
    return null;
  }
}

export function parseBthStream(rawInput: string, parentHost: string, muted = true): BthParseResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { ok: false, error: "أدخل رابط البث أولاً ثم اضغط تشغيل." };
  }
  if (/^(rtmp|rtsp|udp|javascript|data|file):/i.test(trimmed)) {
    return { ok: false, error: "صيغة الرابط غير مدعومة في المتصفح. استخدم رابط YouTube أو Kick أو Twitch أو X أو رابط HLS آمن (https)." };
  }

  const yt = extractYoutubeId(trimmed);
  if (yt) {
    const m = muted ? "1" : "0";
    return {
      ok: true,
      stream: {
        kind: "embed",
        provider: "youtube",
        label: "YouTube",
        embedUrl: `https://www.youtube.com/embed/${yt}?autoplay=1&mute=${m}&playsinline=1&rel=0&enablejsapi=1`,
        sourceUrl: trimmed,
        canJsMute: true,
      },
    };
  }

  const tweet = extractTweetId(trimmed);
  if (tweet) {
    return {
      ok: true,
      stream: {
        kind: "embed",
        provider: "x",
        label: "تويتر (X)",
        embedUrl: `https://platform.twitter.com/embed/Tweet.html?id=${tweet}&theme=dark&lang=ar`,
        sourceUrl: trimmed,
        canJsMute: false,
      },
    };
  }

  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return { ok: false, error: "الرابط غير صالح. تأكد من نسخه كاملاً بدءاً بـ https://" };
  }

  if (!["http:", "https:"].includes(url.protocol)) {
    return { ok: false, error: "يدعم المشغل روابط http و https فقط." };
  }

  const host = url.hostname.toLowerCase();
  const channelMatch = url.pathname.match(/^\/([A-Za-z0-9_-]{2,30})\/?$/)?.[1];

  if (["kick.com", "www.kick.com"].includes(host) && channelMatch) {
    return {
      ok: true,
      stream: {
        kind: "embed",
        provider: "kick",
        label: "Kick",
        embedUrl: `https://player.kick.com/${encodeURIComponent(channelMatch)}?autoplay=true&muted=${muted ? "true" : "false"}`,
        sourceUrl: trimmed,
        canJsMute: false,
      },
    };
  }

  if (["twitch.tv", "www.twitch.tv", "m.twitch.tv"].includes(host) && channelMatch) {
    const safeParent = parentHost || "almoghani.net";
    return {
      ok: true,
      stream: {
        kind: "embed",
        provider: "twitch",
        label: "Twitch",
        embedUrl: `https://player.twitch.tv/?channel=${encodeURIComponent(channelMatch)}&parent=${encodeURIComponent(safeParent)}&muted=${muted ? "true" : "false"}`,
        sourceUrl: trimmed,
        canJsMute: false,
      },
    };
  }

  const plainHttps = url.protocol === "https:" && !url.username && !url.password && !url.port;

  if (plainHttps && ["facebook.com", "www.facebook.com", "m.facebook.com", "web.facebook.com", "fb.watch"].includes(host)) {
    const isVideo = host === "fb.watch"
      ? /^\/[A-Za-z0-9_-]{4,40}\/?$/.test(url.pathname)
      : /^\/[^/]{1,80}\/videos\/(?:[^/]{1,120}\/)?\d{5,25}\/?$/.test(url.pathname) ||
        /^\/(?:reel|share\/v|share\/r)\/[A-Za-z0-9_-]{4,40}\/?$/.test(url.pathname) ||
        (/^\/watch(?:\/live)?\/?$/.test(url.pathname) && /^\d{5,25}$/.test(url.searchParams.get("v") ?? ""));
    if (isVideo) {
      return {
        ok: true,
        stream: {
          kind: "embed",
          provider: "facebook",
          label: "Facebook",
          embedUrl: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url.href)}&show_text=false&autoplay=true&mute=${muted ? "1" : "0"}`,
          sourceUrl: trimmed,
          canJsMute: false,
        },
      };
    }
  }

  if (plainHttps && ["vimeo.com", "www.vimeo.com", "player.vimeo.com"].includes(host)) {
    const event = url.pathname.match(/^\/event\/(\d{3,15})(?:\/embed)?\/?$/)?.[1];
    const video = url.pathname.match(/^\/(?:video\/)?(\d{5,15})\/?$/)?.[1];
    if (event || video) {
      return {
        ok: true,
        stream: {
          kind: "embed",
          provider: "vimeo",
          label: "Vimeo",
          embedUrl: event
            ? `https://vimeo.com/event/${event}/embed?autoplay=1&muted=${muted ? "1" : "0"}`
            : `https://player.vimeo.com/video/${video}?autoplay=1&muted=${muted ? "1" : "0"}&playsinline=1`,
          sourceUrl: trimmed,
          canJsMute: false,
        },
      };
    }
  }

  if (plainHttps && ["dailymotion.com", "www.dailymotion.com", "dai.ly"].includes(host)) {
    const id = host === "dai.ly"
      ? url.pathname.match(/^\/([A-Za-z0-9]{5,20})\/?$/)?.[1]
      : url.pathname.match(/^\/(?:embed\/)?video\/([A-Za-z0-9]{5,20})(?:_[^/]*)?\/?$/)?.[1];
    if (id) {
      return {
        ok: true,
        stream: {
          kind: "embed",
          provider: "dailymotion",
          label: "Dailymotion",
          embedUrl: `https://www.dailymotion.com/embed/video/${id}?autoplay=1&mute=${muted ? "1" : "0"}`,
          sourceUrl: trimmed,
          canJsMute: false,
        },
      };
    }
  }

  if (/\.(m3u8|mp4|webm|m4v)(\?|$)/i.test(url.pathname + url.search)) {
    if (url.protocol === "http:") {
      return { ok: false, error: "روابط البث المباشر غير المشفّرة (http) محظورة في المتصفح الآمن. استخدم رابط https." };
    }
    return {
      ok: true,
      stream: {
        kind: "video",
        provider: "direct",
        label: /\.m3u8/i.test(url.pathname + url.search) ? "HLS مباشر" : "فيديو مباشر",
        streamUrl: url.href,
        sourceUrl: trimmed,
      },
    };
  }

  return { ok: false, error: "الرابط غير مدعوم. أدخل رابط بث من YouTube أو Kick أو Twitch أو Facebook أو Vimeo أو Dailymotion أو منشور فيديو من تويتر (X) أو رابط m3u8 آمن." };
}

export type FloatingVideoEl = HTMLVideoElement & {
  webkitSupportsPresentationMode?: (mode: string) => boolean;
  webkitSetPresentationMode?: (mode: string) => void;
  webkitPresentationMode?: string;
};

export function supportsFloatingVideo(video: FloatingVideoEl | null, doc: Document): boolean {
  if (!video) return false;
  return Boolean(
    (doc.pictureInPictureEnabled && typeof video.requestPictureInPicture === "function") ||
      (typeof video.webkitSetPresentationMode === "function" && video.webkitSupportsPresentationMode?.("picture-in-picture")),
  );
}

export async function toggleFloatingVideo(video: FloatingVideoEl, doc: Document): Promise<void> {
  if (doc.pictureInPictureElement === video) {
    await doc.exitPictureInPicture();
    return;
  }
  if (doc.pictureInPictureEnabled && typeof video.requestPictureInPicture === "function") {
    await video.requestPictureInPicture();
    return;
  }
  if (typeof video.webkitSetPresentationMode === "function" && video.webkitSupportsPresentationMode?.("picture-in-picture")) {
    video.webkitSetPresentationMode(video.webkitPresentationMode === "picture-in-picture" ? "inline" : "picture-in-picture");
    return;
  }
  throw new Error("النافذة الصغيرة غير متاحة في هذا المتصفح.");
}

export type BthPublicBroadcast =
  | { active: true; mode: "link"; sourceUrl: string; label: string; startedAt: string }
  | { active: true; mode: "webrtc"; sessionId: string; source: "screen" | "camera"; label: string; startedAt: string; lastSourceUrl?: string }
  | { active: false; updatedAt: string; lastSourceUrl?: string };

// The owner's last external link, kept while stopped so it does not need pasting again.
export function getBthSavedLink(state: BthPublicBroadcast | null): string {
  if (!state) return "";
  if (state.active && state.mode === "link") return state.sourceUrl;
  return state.lastSourceUrl ?? "";
}

function readLastSourceUrl(row: Record<string, unknown>): { lastSourceUrl?: string } {
  const raw = row["lastSourceUrl"];
  if (typeof raw !== "string" || raw.length > 1000) return {};
  const parsed = parseBthStream(raw, "almoghani.net", true);
  return parsed.ok ? { lastSourceUrl: parsed.stream.sourceUrl } : {};
}

export function normalizeBthPublicBroadcast(raw: unknown): BthPublicBroadcast | null {
  if (!raw || typeof raw !== "object") return null;
  const row = raw as Record<string, unknown>;
  if (row["active"] !== true) {
    return { active: false, updatedAt: typeof row["updatedAt"] === "string" ? row["updatedAt"] : "", ...readLastSourceUrl(row) };
  }
  const startedAt = typeof row["startedAt"] === "string" ? row["startedAt"] : "";
  if (row["mode"] === "link" && typeof row["sourceUrl"] === "string") {
    const parsed = parseBthStream(row["sourceUrl"], "almoghani.net", true);
    if (!parsed.ok) return null;
    return {
      active: true,
      mode: "link",
      sourceUrl: parsed.stream.sourceUrl,
      label: typeof row["label"] === "string" && row["label"].trim() ? row["label"].trim().slice(0, 40) : parsed.stream.label,
      startedAt,
    };
  }
  if (row["mode"] === "webrtc" && typeof row["sessionId"] === "string" && /^[a-zA-Z0-9_-]{8,64}$/.test(row["sessionId"])) {
    const source = row["source"] === "camera" ? "camera" : "screen";
    return {
      active: true,
      mode: "webrtc",
      sessionId: row["sessionId"],
      source,
      label: source === "camera" ? "بث الكاميرا المباشر" : "بث الشاشة المباشر",
      startedAt,
      ...readLastSourceUrl(row),
    };
  }
  return null;
}

export function getBthShareUrl(origin?: string, hostname?: string): string {
  const host = (hostname ?? "").toLowerCase();
  if (host === "almoghani.net" || host === "www.almoghani.net") {
    return "https://almoghani.net/bth";
  }
  if (origin && /^https?:\/\//i.test(origin)) {
    return `${origin.replace(/\/+$/, "")}/bth`;
  }
  return "https://almoghani.net/bth";
}

export function getBthEmbedUrl(origin?: string, hostname?: string): string {
  return getBthShareUrl(origin, hostname).replace(/\/bth$/, "/bth-embed");
}

export function getBthEmbedCode(embedUrl: string): string {
  let safeUrl = "https://almoghani.net/bth-embed";
  try {
    const parsed = new URL(embedUrl.trim());
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      safeUrl = parsed.href;
    }
  } catch {
    /* fall back to canonical embed URL */
  }
  const escaped = safeUrl.replace(/["<>]/g, "");
  return `<iframe src="${escaped}" title="بث المغني المباشر" width="100%" height="500" style="border:0;border-radius:12px;overflow:hidden;background:#000" allow="autoplay; fullscreen; picture-in-picture; encrypted-media" allowfullscreen></iframe>`;
}

export type BthPresenceRole = "host" | "viewer" | "idle";

export function countBthPresenceViewers(state: Record<string, unknown>): number {
  let count = 0;
  for (const entries of Object.values(state)) {
    if (!Array.isArray(entries)) continue;
    const isViewer = entries.some(
      (entry) => Boolean(entry) && typeof entry === "object" && (entry as Record<string, unknown>)["role"] === "viewer",
    );
    if (isViewer) count += 1;
  }
  return count;
}

export function hasBthPresenceHost(state: Record<string, unknown>): boolean {
  return Object.values(state).some(
    (entries) => Array.isArray(entries) && entries.some(
      (entry) => Boolean(entry) && typeof entry === "object" && (entry as Record<string, unknown>)["role"] === "host",
    ),
  );
}

export type BthOperationalStatus = "offline" | "waiting" | "live" | "link";

export function getBthOperationalStatus(state: BthPublicBroadcast | null, hostOnline: boolean): BthOperationalStatus {
  if (!state?.active) return "offline";
  if (state.mode === "link") return "link";
  return hostOnline ? "live" : "waiting";
}

export function formatBthViewerCount(count: number): string {
  const safe = Number.isFinite(count) && count > 0 ? Math.floor(count) : 0;
  if (safe === 2) return "2 مشاهدين";
  if (safe >= 3 && safe <= 10) return `${safe} مشاهدين`;
  return `${safe} مشاهد`;
}