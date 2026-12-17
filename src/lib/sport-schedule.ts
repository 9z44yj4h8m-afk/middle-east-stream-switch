import type { Match } from "@/lib/sport-matches.functions";

export type ScheduleTab = "in" | "pre" | "post";

export function scheduleMatches(matches: Match[], tab: ScheduleTab): Match[] {
  return matches
    .filter((match) => match.state === tab)
    .sort((a, b) => (tab === "post" ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date)));
}
