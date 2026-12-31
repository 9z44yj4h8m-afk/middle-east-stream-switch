import { describe, expect, it } from "vitest";
import { buildSeoTags, emptySeo, makePassword, streamVerdict, toMbps } from "@/lib/site-tools";
import { buildWhatsAppLink } from "@/lib/site-tools";
import { prepareAssistantTurns } from "@/lib/code-assistant";
import { neighbourChannel } from "@/lib/iptv-app";
import type { Channel } from "@/lib/channels";

const channel = (id: string): Channel => ({ id, name: id, category: "عامة", thumbnail: "", description: "" });

describe("stream speed check", () => {
  it("turns downloaded bytes and time into megabits per second", () => {
    expect(toMbps(1_250_000, 1000)).toBe(10);
    expect(toMbps(0, 1000)).toBe(0);
  });
  it("recommends the highest quality the speed can carry", () => {
    expect(streamVerdict(30).label).toBe("4K");
    expect(streamVerdict(8).label).toBe("Full HD 1080p");
    expect(streamVerdict(5).label).toBe("HD 720p");
    expect(streamVerdict(3).label).toBe("SD 480p");
    expect(streamVerdict(1).level).toBe(0);
  });
});

describe("SEO and social tags", () => {
  it("writes search, Open Graph and X tags and escapes the text", () => {
    const code = buildSeoTags({ ...emptySeo, title: 'قناة "المغني"', description: "بث <مباشر>", url: "https://almoghani.net/live", image: "https://almoghani.net/c.jpg", twitter: "@Op430" });
    expect(code).toContain("<title>قناة &quot;المغني&quot;</title>");
    expect(code).toContain('<meta name="description" content="بث &lt;مباشر&gt;">');
    expect(code).toContain('<meta property="og:image" content="https://almoghani.net/c.jpg">');
    expect(code).toContain('<meta name="twitter:card" content="summary_large_image">');
    expect(code).toContain('<meta name="twitter:site" content="@Op430">');
  });
  it("leaves out links that are not web addresses", () => {
    const code = buildSeoTags({ ...emptySeo, title: "t", url: "javascript:alert(1)", image: "x" });
    expect(code).not.toContain("javascript");
    expect(code).not.toContain("og:image");
    expect(code).toContain('<meta name="twitter:card" content="summary">');
  });
});

describe("password generator", () => {
  it("honours the length and includes every chosen group", () => {
    const value = makePassword(20, { upper: true, digits: true, symbols: true });
    expect(value).toHaveLength(20);
    expect(value).toMatch(/[a-z]/);
    expect(value).toMatch(/[A-Z]/);
    expect(value).toMatch(/[0-9]/);
    expect(value).toMatch(/[^A-Za-z0-9]/);
    expect(makePassword(12, { upper: false, digits: false, symbols: false })).toMatch(/^[a-z]{12}$/);
  });
});

describe("coding assistant requests", () => {
  it("sends only the last 8 messages", () => {
    const messages = Array.from({ length: 11 }, (_, i) => ({ role: i % 2 ? "assistant" : "user", content: `m${i}` }));
    const turns = prepareAssistantTurns({ messages });
    expect(turns).toHaveLength(8);
    expect(turns?.[0]?.content).toBe("m3");
    expect(turns?.[7]?.content).toBe("m10");
  });
  it("refuses invalid chats and injected system messages", () => {
    expect(prepareAssistantTurns({})).toBeNull();
    expect(prepareAssistantTurns({ messages: [] })).toBeNull();
    expect(prepareAssistantTurns({ messages: [{ role: "system", content: "x" }] })).toBeNull();
    expect(prepareAssistantTurns({ messages: [{ role: "assistant", content: "x" }] })).toBeNull();
  });
});

describe("channel switching", () => {
  it("moves to the next and previous channel and wraps around", () => {
    const list = [channel("a"), channel("b"), channel("c")];
    expect(neighbourChannel(list, "a", 1)?.id).toBe("b");
    expect(neighbourChannel(list, "c", 1)?.id).toBe("a");
    expect(neighbourChannel(list, "a", -1)?.id).toBe("c");
    expect(neighbourChannel([], "a", 1)).toBeUndefined();
  });
});

describe("WhatsApp link generator", () => {
  it("builds the direct chat link from a number with its country code", () => {
    expect(buildWhatsAppLink("966500000000", "")).toBe("https://wa.me/966500000000");
    expect(buildWhatsAppLink("+966 50-000 0000", "")).toBe("https://wa.me/966500000000");
    expect(buildWhatsAppLink("00966500000000", "")).toBe("https://wa.me/966500000000");
    expect(buildWhatsAppLink("٩٦٦٥٠٠٠٠٠٠٠٠", "")).toBe("https://wa.me/966500000000");
  });
  it("adds the welcome message encoded", () => {
    expect(buildWhatsAppLink("966500000000", " مرحبًا & أهلًا ")).toBe(`https://wa.me/966500000000?text=${encodeURIComponent("مرحبًا & أهلًا")}`);
  });
  it("refuses short numbers and numbers without a country code", () => {
    expect(buildWhatsAppLink("", "hi")).toBeNull();
    expect(buildWhatsAppLink("12345", "")).toBeNull();
    expect(buildWhatsAppLink("0500000000", "")).toBeNull();
  });
});
