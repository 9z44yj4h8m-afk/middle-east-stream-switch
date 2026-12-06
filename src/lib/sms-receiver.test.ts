import { describe, expect, it } from "vitest";
import { SMS_DEMO_NUMBERS, filterSmsNumbers, formatSmsCount } from "./sms-receiver";

describe("sms-receiver helpers", () => {
  it("filters numbers by country code", () => {
    const ukOnly = filterSmsNumbers(SMS_DEMO_NUMBERS, "uk", "");
    expect(ukOnly).toHaveLength(1);
    expect(ukOnly[0]?.number).toBe("+44 7700 900123");
  });

  it("matches Arabic country names and digit queries without spaces", () => {
    const byArabic = filterSmsNumbers(SMS_DEMO_NUMBERS, "all", "ألمانيا");
    expect(byArabic.map((item) => item.id)).toEqual(["de-1"]);

    const byCompactDigits = filterSmsNumbers(SMS_DEMO_NUMBERS, "all", "2025550148");
    expect(byCompactDigits.map((item) => item.id)).toEqual(["us-1"]);
  });

  it("formats Arabic number counts accurately", () => {
    expect(formatSmsCount(0)).toBe("لا توجد أرقام");
    expect(formatSmsCount(1)).toBe("رقم واحد");
    expect(formatSmsCount(2)).toBe("رقمان");
    expect(formatSmsCount(4)).toBe("4 أرقام");
  });
});