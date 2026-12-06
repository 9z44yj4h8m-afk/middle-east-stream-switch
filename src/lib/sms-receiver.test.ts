import { describe, expect, it } from "vitest";
import {
  buildSmsCountries,
  extractVerificationCode,
  filterSmsNumbers,
  formatSmsCount,
  parseProviderMessagesHtml,
  parseProviderNumbersHtml,
  type SmsNumberItem,
} from "./sms-receiver";

const SAMPLE_NUMBERS: SmsNumberItem[] = [
  {
    id: "447735042584",
    digits: "447735042584",
    country: "uk",
    countryName: "بريطانيا",
    flag: "🇬🇧",
    number: "+44 7735 042584",
    dialCode: "+44",
    messageCount: 588,
    lastActiveLabel: "نشط الآن",
  },
  {
    id: "31612345678",
    digits: "31612345678",
    country: "nl",
    countryName: "هولندا",
    flag: "🇳🇱",
    number: "+31 6123 45678",
    dialCode: "+31",
    messageCount: 42,
    lastActiveLabel: "منذ 2 د",
  },
];

describe("sms-receiver helpers", () => {
  it("filters numbers by country code", () => {
    const ukOnly = filterSmsNumbers(SAMPLE_NUMBERS, "uk", "");
    expect(ukOnly).toHaveLength(1);
    expect(ukOnly[0]?.digits).toBe("447735042584");
  });

  it("matches Arabic country names and digit queries without spaces", () => {
    const byArabic = filterSmsNumbers(SAMPLE_NUMBERS, "all", "هولندا");
    expect(byArabic.map((item) => item.id)).toEqual(["31612345678"]);

    const byCompactDigits = filterSmsNumbers(SAMPLE_NUMBERS, "all", "7735042584");
    expect(byCompactDigits.map((item) => item.id)).toEqual(["447735042584"]);
  });

  it("formats Arabic number counts accurately", () => {
    expect(formatSmsCount(0)).toBe("لا توجد أرقام");
    expect(formatSmsCount(1)).toBe("رقم واحد");
    expect(formatSmsCount(2)).toBe("رقمان");
    expect(formatSmsCount(4)).toBe("4 أرقام");
    expect(formatSmsCount(15)).toBe("15 رقماً");
  });

  it("parses active provider numbers and builds dynamic country filters", () => {
    const html = `
      <a href="/number/447735042584">+447735042584 United Kingdom 588 just now</a>
      <a href="/number/3584573997220">+3584573997220 Finland 363 1m ago</a>
    `;
    const parsed = parseProviderNumbersHtml(html);
    expect(parsed).toHaveLength(2);
    expect(parsed[0]).toMatchObject({
      digits: "447735042584",
      country: "uk",
      countryName: "بريطانيا",
      messageCount: 588,
      lastActiveLabel: "نشط الآن",
    });
    expect(parsed[1]).toMatchObject({
      digits: "3584573997220",
      country: "fi",
      countryName: "فنلندا",
      lastActiveLabel: "منذ 1 د",
    });
    const countries = buildSmsCountries(parsed);
    expect(countries.map((c) => c.code)).toEqual(["all", "uk", "fi"]);
  });

  it("parses live provider messages and extracts verification codes", () => {
    const html = `
      <div class="space-y-3"><div class="ring-gradient rounded-2xl bg-white/[0.03] p-5">
        <div class="flex"><a href="/facebook">Facebook</a><time dateTime="2026-12-06T11:26:18.470Z">12/6/2026, 11:26:18 AM</time></div>
        <p>957168 is your confirmation code. Don&#x27;t share it.</p>
        <button aria-label="Copy code">957168<svg></svg></button>
      </div></div>
    `;
    const messages = parseProviderMessagesHtml(html);
    expect(messages).toHaveLength(1);
    expect(messages[0]).toMatchObject({
      sender: "Facebook",
      body: "957168 is your confirmation code. Don't share it.",
      code: "957168",
    });
    expect(extractVerificationCode("153 813 is your Instagram code.")).toBe("153813");
  });
});