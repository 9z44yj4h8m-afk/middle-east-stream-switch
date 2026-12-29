// Subscription and playlist logic for the standalone player. Pure: no react-native imports, so `bun test` covers it.

export type Subscription =
  | { kind: "m3u"; url: string }
  | { kind: "xtream"; server: string; username: string; password: string };

export interface Channel {
  id: string;
  name: string;
  group: string;
  logo: string | null;
  url: string;
}

export type LoadErrorCode = "network" | "refused" | "invalid" | "empty" | "locked";

export class LoadError extends Error {
  constructor(readonly code: LoadErrorCode) {
    super(code);
  }
}

export type FetchText = (url: string) => Promise<string>;

export const UNGROUPED = "بدون مجموعة";
export const SINGLE_CHANNEL_NAME = "قناتي";

export const loadErrorText: Record<LoadErrorCode, string> = {
  network: "تعذّر الوصول إلى السيرفر. تأكد من الرابط ومن اتصال الإنترنت.",
  refused: "مزوّد الاشتراك رفض الطلب. تأكد من البيانات ومن عدد الأجهزة المتصلة.",
  invalid: "هذا الرابط لا يحتوي على قائمة قنوات صالحة.",
  empty: "لم نجد قنوات في هذا الاشتراك.",
  // Only the browser version can meet this: the site passes subscriptions through after its owner's code.
  locked: "المشغّل في المتصفح يعمل من رابط الموقع بعد إدخال الرقم السري. افتح الرابط من جديد وأدخل الرقم.",
};

/** A short stable id for a channel that never stores its link. */
export function hashId(text: string): string {
  let a = 5381;
  let b = 52711;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    a = ((a << 5) + a) ^ code;
    b = ((b << 5) + b) ^ code;
  }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36);
}

/** Takes a link the way people paste it and returns it clean, or null when it is not a web link. */
export function cleanUrl(input: string): string | null {
  const text = input.trim().replace(/\s+/g, "");
  if (!text) return null;
  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : `http://${text}`;
  return /^https?:\/\/[^/?#]+\.[^/?#]+|^https?:\/\/[^/?#]+:\d+/i.test(withScheme) ? withScheme : null;
}

/** The server's address only (scheme, host and port), whatever path was pasted after it. */
export function normalizeServer(input: string): string | null {
  const url = cleanUrl(input);
  const match = url ? /^(https?:\/\/[^/?#]+)/i.exec(url) : null;
  return match ? match[1] : null;
}

export function serverHost(url: string): string {
  return /^https?:\/\/([^/?#]+)/i.exec(url)?.[1] ?? "";
}

export type FormResult = { subscription: Subscription } | { field: "url" | "server" | "username" | "password"; message: string };

export function checkM3uForm(url: string): FormResult {
  const clean = cleanUrl(url);
  if (!clean) return { field: "url", message: "اكتب رابط القائمة كاملًا، مثل http://example.com/list.m3u" };
  return { subscription: { kind: "m3u", url: clean } };
}

export function checkXtreamForm(server: string, username: string, password: string): FormResult {
  const clean = normalizeServer(server);
  if (!clean) return { field: "server", message: "اكتب عنوان السيرفر، مثل http://example.com:8080" };
  if (!username.trim()) return { field: "username", message: "اكتب اسم المستخدم." };
  if (!password.trim()) return { field: "password", message: "اكتب كلمة المرور." };
  return { subscription: { kind: "xtream", server: clean, username: username.trim(), password: password.trim() } };
}

/** A pasted `get.php?username=…&password=…` list link carries the same details as a server sign-in. */
export function xtreamFromM3uLink(url: string): Subscription | null {
  const match = /^(https?:\/\/[^/?#]+)\/get\.php\?(.+)$/i.exec(url);
  if (!match) return null;
  const params = new Map<string, string>();
  for (const part of match[2].split("&")) {
    const at = part.indexOf("=");
    if (at > 0) params.set(part.slice(0, at), safeDecode(part.slice(at + 1)));
  }
  const username = params.get("username");
  const password = params.get("password");
  return username && password ? { kind: "xtream", server: match[1], username, password } : null;
}

function safeDecode(text: string): string {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

type Xtream = Extract<Subscription, { kind: "xtream" }>;

export function xtreamApiUrl(sub: Xtream, action: string): string {
  return `${sub.server}/player_api.php?username=${encodeURIComponent(sub.username)}&password=${encodeURIComponent(sub.password)}&action=${action}`;
}

export function xtreamStreamUrl(sub: Xtream, streamId: string): string {
  return `${sub.server}/live/${encodeURIComponent(sub.username)}/${encodeURIComponent(sub.password)}/${streamId}.m3u8`;
}

/** True when the text is one stream's own playlist, not a list of channels. */
export function isMediaPlaylist(text: string): boolean {
  return /#EXT-X-(TARGETDURATION|STREAM-INF|MEDIA-SEQUENCE)/.test(text);
}

function webLink(value: unknown): string | null {
  return typeof value === "string" && /^https?:\/\//i.test(value.trim()) ? value.trim() : null;
}

export function parseM3u(text: string): Channel[] {
  const channels: Channel[] = [];
  const seen = new Set<string>();
  let name = "";
  let group = "";
  let logo: string | null = null;
  let start = 0;
  while (start <= text.length) {
    let end = text.indexOf("\n", start);
    if (end === -1) end = text.length;
    const line = text.slice(start, end).trim();
    start = end + 1;
    if (!line) continue;
    if (line.startsWith("#EXTINF")) {
      group = /group-title="([^"]*)"/i.exec(line)?.[1].trim() ?? "";
      logo = webLink(/tvg-logo="([^"]*)"/i.exec(line)?.[1]);
      const rest = line.replace(/[\w-]+="[^"]*"/g, "");
      const comma = rest.indexOf(",");
      name = (comma === -1 ? "" : rest.slice(comma + 1)).trim() || (/tvg-name="([^"]*)"/i.exec(line)?.[1].trim() ?? "");
    } else if (line.startsWith("#EXTGRP:")) {
      group = line.slice(8).trim() || group;
    } else if (!line.startsWith("#")) {
      const url = webLink(line);
      if (url) {
        let id = hashId(url);
        if (seen.has(id)) id = `${id}-${channels.length}`;
        seen.add(id);
        channels.push({ id, name: name || `قناة ${channels.length + 1}`, group: group || UNGROUPED, logo, url });
      }
      name = "";
      group = "";
      logo = null;
    }
  }
  return channels;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function channelsFromXtream(sub: Xtream, categories: unknown, streams: unknown): Channel[] {
  const names = new Map<string, string>();
  if (Array.isArray(categories)) {
    for (const item of categories) {
      if (isRecord(item) && item["category_id"] != null && typeof item["category_name"] === "string") {
        names.set(String(item["category_id"]), item["category_name"].trim());
      }
    }
  }
  const channels: Channel[] = [];
  if (!Array.isArray(streams)) return channels;
  for (const item of streams) {
    if (!isRecord(item)) continue;
    const streamId = item["stream_id"];
    if (typeof streamId !== "number" && typeof streamId !== "string") continue;
    const id = String(streamId);
    if (!/^\d+$/.test(id)) continue;
    const name = typeof item["name"] === "string" ? item["name"].trim() : "";
    channels.push({
      id: `x${id}`,
      name: name || `قناة ${id}`,
      group: names.get(String(item["category_id"])) || UNGROUPED,
      logo: webLink(item["stream_icon"]),
      url: xtreamStreamUrl(sub, id),
    });
  }
  return channels;
}

async function loadXtream(sub: Xtream, fetchText: FetchText): Promise<Channel[]> {
  const [categoriesText, streamsText] = await Promise.all([
    fetchText(xtreamApiUrl(sub, "get_live_categories")),
    fetchText(xtreamApiUrl(sub, "get_live_streams")),
  ]);
  let categories: unknown;
  let streams: unknown;
  try {
    streams = JSON.parse(streamsText);
  } catch {
    throw new LoadError("invalid");
  }
  try {
    categories = JSON.parse(categoriesText);
  } catch {
    categories = [];
  }
  // A wrong sign-in answers with the account object instead of the list of channels.
  if (!Array.isArray(streams)) throw new LoadError(isRecord(streams) && "user_info" in streams ? "refused" : "invalid");
  const channels = channelsFromXtream(sub, categories, streams);
  if (channels.length === 0) throw new LoadError("empty");
  return channels;
}

export async function loadChannels(sub: Subscription, fetchText: FetchText): Promise<Channel[]> {
  if (sub.kind === "xtream") return loadXtream(sub, fetchText);
  const asXtream = xtreamFromM3uLink(sub.url);
  if (asXtream?.kind === "xtream") {
    try {
      return await loadXtream(asXtream, fetchText);
    } catch {
      // Some providers only serve the list file; read it below.
    }
  }
  const text = await fetchText(sub.url);
  if (isMediaPlaylist(text)) {
    return [{ id: hashId(sub.url), name: SINGLE_CHANNEL_NAME, group: UNGROUPED, logo: null, url: sub.url }];
  }
  if (!text.includes("#EXTINF")) throw new LoadError("invalid");
  const channels = parseM3u(text);
  if (channels.length === 0) throw new LoadError("empty");
  return channels;
}

/**
 * iPhone and browsers play HLS only, while many lists carry the raw `…/user/pass/123` or `.ts` form of a subscription link:
 * there, ask the same server for the `.m3u8` form of the same channel.
 */
export function playableUrl(url: string, os: string): string {
  // A browser plays HLS only as well.
  if (os !== "ios" && os !== "web") return url;
  const match = /^(https?:\/\/[^/?#]+)\/(?:live\/)?([^/?#]+)\/([^/?#]+)\/(\d+)(?:\.ts)?$/i.exec(url);
  return match ? `${match[1]}/live/${match[2]}/${match[3]}/${match[4]}.m3u8` : url;
}

export function groupsOf(channels: readonly Channel[]): string[] {
  const seen = new Set<string>();
  for (const channel of channels) seen.add(channel.group);
  return [...seen];
}

export function parseSubscription(raw: string | null): Subscription | null {
  if (!raw) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (!isRecord(value)) return null;
    if (value["kind"] === "m3u" && typeof value["url"] === "string") return { kind: "m3u", url: value["url"] };
    if (
      value["kind"] === "xtream" &&
      typeof value["server"] === "string" &&
      typeof value["username"] === "string" &&
      typeof value["password"] === "string"
    ) {
      return { kind: "xtream", server: value["server"], username: value["username"], password: value["password"] };
    }
  } catch {
    // An unreadable saved value means no subscription.
  }
  return null;
}
