import { describe, expect, it } from "vitest";

import { scheduleMatches } from "@/lib/sport-schedule";
import type { Match } from "@/lib/sport-matches.functions";

function match(id: string, state: Match["state"], date: string): Match {
  return {
    id,
    league: "دوري روشن السعودي",
    sport: "football",
    region: "sa",
    channel: "thmanyah",
    name: id,
    date,
    state,
    detail: "",
  };
}

const matches = [
  match("later", "pre", "2026-12-02T18:00:00Z"),
  match("older", "post", "2026-11-20T18:00:00Z"),
  match("next", "pre", "2026-11-30T18:00:00Z"),
  match("recent", "post", "2026-11-28T18:00:00Z"),
  match("playing", "in", "2026-11-29T18:00:00Z"),
];

describe("جدول المباريات", () => {
  it("يعرض القادمة فقط مرتبة من الأقرب إلى الأبعد", () => {
    expect(scheduleMatches(matches, "pre").map((item) => item.id)).toEqual(["next", "later"]);
  });

  it("يعرض المنتهية فقط مرتبة من الأحدث إلى الأقدم", () => {
    expect(scheduleMatches(matches, "post").map((item) => item.id)).toEqual(["recent", "older"]);
  });

  it("يعرض المباريات الجارية الآن فقط", () => {
    expect(scheduleMatches(matches, "in").map((item) => item.id)).toEqual(["playing"]);
  });
});
