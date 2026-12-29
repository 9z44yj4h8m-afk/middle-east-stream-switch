// On a phone the app talks to the viewer's subscription server itself; nothing passes through the site.

export const viaSite = false;

export function fetchList(url: string, signal: AbortSignal): Promise<Response> {
  return fetch(url, { signal });
}

export async function playSource(url: string): Promise<string> {
  return url;
}

/** Where to load a channel's logo from. */
export function useLogoSource(url: string | null): string | null {
  return url;
}
