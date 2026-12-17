import { LEAGUES } from "./sport-catalog";
import type { Match } from "./sport-matches.functions";

type Competitor = { homeAway?: string; team?: { displayName?: string; logo?: string }; score?: string };
type Event = { id?: string; name?: string; date?: string; competitions?: { competitors?: Competitor[] }[]; status?: { type?: { state?: string; shortDetail?: string } } };

export async function fetchSportMatches(): Promise<Match[]> {
  const matches: Match[] = [];
  for (let i = 0; i < LEAGUES.length; i += 6) {
    const batch = await Promise.all(LEAGUES.slice(i, i + 6).map(async (league): Promise<Match[]> => {
      try {
        const response = await fetch(`https://site.api.espn.com/apis/site/v2/sports/${league.slug}/scoreboard`, {
          headers: { Accept: "application/json", "Accept-Language": "en-US,en;q=0.9", "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36" },
          signal: AbortSignal.timeout(12_000),
        });
        if (!response.ok) { console.warn("Sport scoreboard HTTP", league.slug, response.status); return []; }
        const data = await response.json() as { events?: Event[] };
        return (data.events ?? []).slice(0, 100).flatMap((event): Match[] => {
          if (!event.id || !event.date || !Number.isFinite(Date.parse(event.date))) return [];
          const competitors = event.competitions?.[0]?.competitors ?? [];
          const team = (competitor: Competitor | undefined) => competitor?.team?.displayName ? {
            name: competitor.team.displayName, logo: competitor.team.logo, score: competitor.score,
          } : undefined;
          const state = event.status?.type?.state;
          return [{ id: `${league.slug}-${event.id}`, league: league.name, sport: league.sport,
            region: league.region, channel: league.channel, name: event.name ?? "",
            home: team(competitors.find((item) => item.homeAway === "home")),
            away: team(competitors.find((item) => item.homeAway === "away")), date: event.date,
            state: state === "in" || state === "post" ? state : "pre", detail: event.status?.type?.shortDetail ?? "" }];
        });
      } catch (error) { console.warn("Sport scoreboard failed", league.slug, error); return []; }
    }));
    matches.push(...batch.flat());
  }
  return matches;
}
