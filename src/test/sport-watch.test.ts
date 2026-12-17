import { describe, expect, it } from "vitest";

import { canWatchMatch, matchesWatchPin, watchDestination } from "@/lib/sport-watch";

describe("مشاهدة المباراة بالرقم السري", () => {
  it("يفتح بالرقم 9900 فقط", () => {
    expect(matchesWatchPin("9900", "9900")).toBe(true);
    expect(matchesWatchPin(" ٩٩٠٠ ", "9900")).toBe(true);
    expect(matchesWatchPin("9901", "9900")).toBe(false);
    expect(matchesWatchPin("990", "9900")).toBe(false);
    expect(matchesWatchPin("99000", "9900")).toBe(false);
    expect(matchesWatchPin("", "9900")).toBe(false);
    expect(matchesWatchPin("9900", undefined)).toBe(false);
  });

  it("ينقل بطولات beIN إلى صفحتها والبقية إلى القنوات الرياضية", () => {
    expect(watchDestination("bein")).toEqual({ to: "/bein" });
    expect(watchDestination("thmanyah")).toEqual({ to: "/channels/$section", params: { section: "sports" } });
  });

  it("يظهر الزر للجارية والقادمة دون المنتهية", () => {
    expect(canWatchMatch("in")).toBe(true);
    expect(canWatchMatch("pre")).toBe(true);
    expect(canWatchMatch("post")).toBe(false);
  });
});
