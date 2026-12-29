// A browser cannot reach http subscription servers from a secure page, so the web version asks the site to pass
// the list and the stream through. The site stores nothing; the phone app never uses this file.

import { useEffect, useState } from "react";

const SITE = typeof location !== "undefined" && location.pathname.startsWith("/player-app") ? "" : "https://almoghani.net";
const ENDPOINT = `${SITE}/api/public/player-relay`;

export const viaSite = true;

function post(body: object, signal?: AbortSignal): Promise<Response> {
  return fetch(ENDPOINT, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal });
}

function ask(action: "list" | "play", url: string, signal?: AbortSignal): Promise<Response> {
  return post({ action, url }, signal);
}

export function fetchList(url: string, signal: AbortSignal): Promise<Response> {
  return ask("list", url, signal);
}

export async function playSource(url: string): Promise<string> {
  const response = await ask("play", url);
  if (!response.ok) throw new Error("relay");
  const body: unknown = await response.json();
  const src = typeof body === "object" && body !== null && "src" in body ? body.src : null;
  if (typeof src !== "string") throw new Error("relay");
  return SITE + src;
}

// Logos on http addresses are blocked in a secure page too. The rows on screen ask together, in one request.
const logos = new Map<string, string | null>();
const waiting = new Map<string, Set<(src: string | null) => void>>();
let scheduled = false;

async function flush() {
  scheduled = false;
  const urls = [...waiting.keys()].slice(0, 100);
  const listeners = urls.map((url) => waiting.get(url));
  for (const url of urls) waiting.delete(url);
  if (waiting.size > 0) schedule();
  let srcs: unknown[] = [];
  try {
    const response = await post({ action: "logos", urls });
    const body: unknown = response.ok ? await response.json() : null;
    if (typeof body === "object" && body !== null && "srcs" in body && Array.isArray(body.srcs)) srcs = body.srcs;
  } catch {
    // A logo that cannot be fetched shows the placeholder.
  }
  urls.forEach((url, index) => {
    const value = srcs[index];
    const src = typeof value === "string" ? SITE + value : null;
    logos.set(url, src);
    listeners[index]?.forEach((listener) => listener(src));
  });
}

function schedule() {
  if (scheduled) return;
  scheduled = true;
  setTimeout(flush, 60);
}

/** Where to load a channel's logo from. */
export function useLogoSource(url: string | null): string | null {
  const direct = !url || !url.toLowerCase().startsWith("http://");
  const [src, setSrc] = useState<string | null>(direct ? url : (logos.get(url) ?? null));
  useEffect(() => {
    if (direct || !url) {
      setSrc(url);
      return;
    }
    const known = logos.get(url);
    if (known !== undefined) {
      setSrc(known);
      return;
    }
    setSrc(null);
    const listeners = waiting.get(url) ?? new Set();
    waiting.set(url, listeners);
    listeners.add(setSrc);
    schedule();
    return () => {
      listeners.delete(setSrc);
    };
  }, [url, direct]);
  return src;
}
