import type { Match } from "@/lib/sport-matches.functions";

export type WatchDestination =
  | { to: "/bein" }
  | { to: "/channels/$section"; params: { section: "sports" } };

/** Only in-site pages that already exist; a match never gets an invented stream link. */
export function watchDestination(channel: string): WatchDestination {
  return channel === "bein" ? { to: "/bein" } : { to: "/channels/$section", params: { section: "sports" } };
}

/** Finished matches have nothing to watch. */
export function canWatchMatch(state: Match["state"]): boolean {
  return state === "in" || state === "pre";
}

/** Phone keyboards may type Arabic or Persian digits; compare as Latin digits. */
export function normalizeWatchPin(input: string): string {
  return input
    .trim()
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06f0-\u06f9]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
}

export function matchesWatchPin(input: string, expected: string | undefined): boolean {
  const a = normalizeWatchPin(input);
  const b = (expected ?? "").trim();
  if (!a || !b) return false;
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i += 1) {
    diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  }
  return diff === 0;
}
