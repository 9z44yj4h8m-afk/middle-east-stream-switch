import { createServerFn } from "@tanstack/react-start";
import type { Region, SportId } from "./sport-catalog";

export type Match = {
  id: string; league: string; sport: SportId; region: Region; channel: string;
  name: string; home?: { name: string; logo?: string | undefined; score?: string | undefined } | undefined;
  away?: { name: string; logo?: string | undefined; score?: string | undefined } | undefined;
  date: string; state: "pre" | "in" | "post"; detail: string;
};

export const getMatches = createServerFn({ method: "GET" }).handler(async (): Promise<Match[]> => {
  const { fetchSportMatches } = await import("./sport-matches.server");
  return fetchSportMatches();
});
