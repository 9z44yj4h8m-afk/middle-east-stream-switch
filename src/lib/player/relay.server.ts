import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { z } from "zod";

// Relay for the standalone player opened in a browser, where the page cannot reach http subscription servers itself.
// Nothing here is stored or logged: the list passes through, and stream links travel only as encrypted, expiring tokens.

export const PLAYER_RELAY_PATH = "/api/public/player-relay";
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000;
const grant = z.object({ u: z.string().url().max(4096), e: z.number() });
const keyOf = (secret: string) => createHash("sha256").update(`player-relay:${secret}`).digest();

export function sealPlayerUrl(url: string, secret: string, now = Date.now()): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", keyOf(secret), iv);
  const body = Buffer.concat([cipher.update(JSON.stringify(grant.parse({ u: url, e: now + TOKEN_TTL_MS }))), cipher.final()]);
  return `${PLAYER_RELAY_PATH}?t=${Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64url")}`;
}

export function openPlayerToken(token: string, secret: string, now = Date.now()): string {
  if (!/^[A-Za-z0-9_-]{40,8000}$/.test(token)) throw new Error("Invalid token");
  const bytes = Buffer.from(token, "base64url");
  const decipher = createDecipheriv("aes-256-gcm", keyOf(secret), bytes.subarray(0, 12));
  decipher.setAuthTag(bytes.subarray(12, 28));
  const value = grant.parse(JSON.parse(Buffer.concat([decipher.update(bytes.subarray(28)), decipher.final()]).toString()));
  if (value.e < now) throw new Error("Expired token");
  return value.u;
}

/** Subscription servers are often bare public addresses, so those pass; local and private destinations never do. */
export function safePlayerTarget(url: URL): boolean {
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) return false;
  const host = url.hostname.toLowerCase();
  if (host.includes(":") || host.startsWith("[")) return false;
  const ip = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (ip) {
    const [a, b] = [Number(ip[1]), Number(ip[2])];
    if ([a, b, Number(ip[3]), Number(ip[4])].some((part) => part > 255)) return false;
    return !(
      a === 0 || a === 10 || a === 127 || a >= 224 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 192 && b === 0) ||
      (a === 198 && (b === 18 || b === 19))
    );
  }
  // Anything else made only of digits, dots and hex marks is an address in disguise.
  if (/^[0-9a-fx.]+$/.test(host)) return false;
  return host.includes(".") && !/(^|\.)(localhost|local|internal|test|invalid|lan|home|corp)$/.test(host);
}

/** The pages allowed to ask for a relay: this site on any of its addresses, and this project's own previews. */
export function allowedPlayerOrigin(origin: string | null, requestUrl: string): string | null {
  if (!origin) return null;
  try {
    const host = new URL(origin).hostname;
    const own = new URL(requestUrl).hostname;
    const known = ["almoghani.net", "www.almoghani.net", "middle-east-stream-switch.lovable.app"];
    return host === own || known.includes(host) || host.includes("f9f1e58e-c3ae-4d95-b441-1670e006b072") ? origin : null;
  } catch {
    return null;
  }
}

type Upstream = { response: Response; target: URL } | { failure: "blocked" | "network" };

async function fetchUpstream(initial: URL, headers: Headers, timeoutMs: number): Promise<Upstream> {
  let target = initial;
  const controller = new AbortController();
  // Only the wait for an answer is timed; a live stream then runs as long as the viewer watches.
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    for (let hop = 0; hop < 6; hop++) {
      if (!safePlayerTarget(target)) return { failure: "blocked" };
      const response = await fetch(target, { headers, redirect: "manual", signal: controller.signal });
      if (response.status < 300 || response.status >= 400) return { response, target };
      const location = response.headers.get("location");
      await response.body?.cancel();
      if (!location) break;
      target = new URL(location, target);
    }
    return { failure: "network" };
  } catch {
    return { failure: "network" };
  } finally {
    clearTimeout(timer);
  }
}

const PLAYER_AGENT = "VLC/3.0.20 LibVLC/3.0.20";
const noStore = { "cache-control": "no-store", "referrer-policy": "no-referrer" };

/** Passes a channel list or a subscription's channel index through, and nothing else. */
export async function relayPlayerList(url: string, cors: Record<string, string>): Promise<Response> {
  const fail = (reason: "network" | "refused" | "invalid", status: number) =>
    new Response(reason, { status, headers: { ...noStore, ...cors, "x-relay-error": reason } });
  let target: URL;
  try {
    target = new URL(url);
  } catch {
    return fail("invalid", 400);
  }
  const upstream = await fetchUpstream(target, new Headers({ "User-Agent": PLAYER_AGENT }), 45_000);
  if ("failure" in upstream) return fail(upstream.failure === "blocked" ? "invalid" : "network", 502);
  const { response } = upstream;
  if (!response.ok || !response.body) {
    await response.body?.cancel();
    return fail("refused", 502);
  }
  const reader = response.body.getReader();
  const first: Uint8Array[] = [];
  let size = 0;
  let done = false;
  try {
    while (size < 64 && !done) {
      const chunk = await reader.read();
      done = chunk.done;
      if (chunk.value) {
        first.push(chunk.value);
        size += chunk.value.length;
      }
    }
  } catch {
    return fail("network", 502);
  }
  const head = Buffer.concat(first).toString("utf8").replace(/^\uFEFF/, "").trimStart();
  const isIndex = upstream.target.pathname.endsWith("/player_api.php") && /^[[{]/.test(head);
  if (!isIndex && !head.startsWith("#EXTM3U") && !head.startsWith("#EXTINF")) {
    await reader.cancel().catch(() => undefined);
    return fail("invalid", 502);
  }
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of first) controller.enqueue(chunk);
      if (done) controller.close();
    },
    async pull(controller) {
      const chunk = await reader.read();
      if (chunk.value) controller.enqueue(chunk.value);
      if (chunk.done) controller.close();
    },
    cancel: () => reader.cancel(),
  });
  return new Response(body, { headers: { ...noStore, ...cors, "content-type": "text/plain; charset=utf-8" } });
}

/** Plays one sealed stream link: playlists are rewritten so every piece comes back through a fresh sealed link. */
export async function relayPlayerStream(request: Request, secret: string): Promise<Response> {
  const cors = { "access-control-allow-origin": "*" };
  const fail = (message: string, status: number) => new Response(message, { status, headers: { ...noStore, ...cors } });
  let target: URL;
  try {
    target = new URL(openPlayerToken(new URL(request.url).searchParams.get("t") ?? "", secret));
  } catch {
    return fail("Link expired", 401);
  }
  const headers = new Headers({ "User-Agent": PLAYER_AGENT });
  const range = request.headers.get("range");
  if (range) headers.set("range", range);
  const upstream = await fetchUpstream(target, headers, 20_000);
  if ("failure" in upstream) return fail(upstream.failure === "blocked" ? "Address not allowed" : "Provider unreachable", 502);
  const { response } = upstream;
  target = upstream.target;
  if (!response.ok) {
    await response.body?.cancel();
    return fail("Provider refused", 502);
  }
  const type = (response.headers.get("content-type") ?? "").toLowerCase();
  if (target.pathname.endsWith(".m3u8") || type.includes("mpegurl")) {
    if (Number(response.headers.get("content-length")) > 2_097_152) {
      await response.body?.cancel();
      return fail("Playlist too large", 502);
    }
    const text = await response.text();
    if (text.length > 2_097_152 || !text.trimStart().startsWith("#EXTM3U")) return fail("Not a stream", 502);
    try {
      const wrap = (value: string) => {
        const next = new URL(value, target);
        if (!safePlayerTarget(next)) throw new Error("Invalid target");
        return sealPlayerUrl(next.toString(), secret);
      };
      const playlist = text
        .split("\n")
        .map((line) =>
          !line.trim() ? line : line.startsWith("#") ? line.replace(/URI="([^"]+)"/g, (_m, value: string) => `URI="${wrap(value)}"`) : wrap(line.trim()),
        )
        .join("\n");
      return new Response(playlist, { headers: { ...noStore, ...cors, "content-type": "application/vnd.apple.mpegurl" } });
    } catch {
      return fail("Not a stream", 502);
    }
  }
  // Only media passes: this relay must never become a way to read ordinary web pages.
  if (type && !/^(video|audio)\//.test(type) && !type.includes("octet-stream")) {
    await response.body?.cancel();
    return fail("Not a stream", 502);
  }
  const outgoing = new Headers({ ...noStore, ...cors, "content-type": type || "video/mp2t" });
  for (const name of ["content-length", "content-range", "accept-ranges"]) {
    const value = response.headers.get(name);
    if (value) outgoing.set(name, value);
  }
  return new Response(response.body, { status: response.status, headers: outgoing });
}

const IMAGE_LIMIT = 3 * 1024 * 1024;

/** Shows one sealed channel logo: plain pictures only, never anything a browser could run. */
export async function relayPlayerImage(request: Request, secret: string): Promise<Response> {
  const safe = { "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'; sandbox" };
  const fail = (status: number) => new Response(null, { status, headers: { ...noStore, ...safe } });
  let target: URL;
  try {
    target = new URL(openPlayerToken(new URL(request.url).searchParams.get("t") ?? "", secret));
  } catch {
    return fail(401);
  }
  const upstream = await fetchUpstream(target, new Headers({ "User-Agent": PLAYER_AGENT }), 15_000);
  if ("failure" in upstream) return fail(502);
  const { response } = upstream;
  const type = (response.headers.get("content-type") ?? "").toLowerCase().replace(/;.*$/, "").trim();
  if (
    !response.ok || !response.body ||
    !/^image\/(png|jpe?g|webp|gif|avif|bmp|x-icon|vnd\.microsoft\.icon)$/.test(type) ||
    Number(response.headers.get("content-length")) > IMAGE_LIMIT
  ) {
    await response.body?.cancel();
    return fail(502);
  }
  let size = 0;
  const capped = response.body.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        size += chunk.length;
        if (size > IMAGE_LIMIT) controller.error(new Error("Image too large"));
        else controller.enqueue(chunk);
      },
    }),
  );
  return new Response(capped, {
    headers: { ...safe, "content-type": type, "cache-control": "private, max-age=3600", "referrer-policy": "no-referrer", "access-control-allow-origin": "*" },
  });
}
