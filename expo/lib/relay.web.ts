// A browser cannot reach http subscription servers from a secure page, so the web version asks the site to pass
// the list and the stream through. The site stores nothing; the phone app never uses this file.

const SITE = typeof location !== "undefined" && location.pathname.startsWith("/player-app") ? "" : "https://almoghani.net";
const ENDPOINT = `${SITE}/api/public/player-relay`;

export const viaSite = true;

function ask(action: "list" | "play", url: string, signal?: AbortSignal): Promise<Response> {
  return fetch(ENDPOINT, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ action, url }),
    signal,
  });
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
