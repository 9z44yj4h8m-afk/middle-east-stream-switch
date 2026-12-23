import { describe, expect, it } from "vitest";
import { buildSiteHtml, defaultSiteOptions, normalizeSiteOptions, parseSiteLive, siteKinds, siteSocialHref } from "@/lib/site-builder";

describe("صمم موقعك في ثواني", () => {
  it("includes only the sections the visitor chose", () => {
    const html = buildSiteHtml({ ...defaultSiteOptions, sections: ["news", "contact"] });
    expect(html).toContain('<section id="news">');
    expect(html).toContain('<section id="contact">');
    expect(html).not.toContain('<section id="about">');
    expect(html).not.toContain('<section id="pricing">');
  });
  it("uses the chosen site type, color, title and buttons", () => {
    const html = buildSiteHtml({ ...defaultSiteOptions, kind: "sports", color: "#DC2626", title: "نادي الصقور", buttons: ["subscribe"], buttonShape: "pill", sections: ["news"] });
    expect(html).toContain("<title>نادي الصقور</title>");
    expect(html).toContain("--c:#dc2626");
    expect(html).toContain("--r:999px");
    expect(html).toContain(siteKinds.sports.titles.news);
    expect(html).toContain(">اشترك</a>");
    expect(html).not.toContain(">ابدأ الآن</a>");
  });
  it("never lets typed text or an unsafe logo or color become code", () => {
    const html = buildSiteHtml({ ...defaultSiteOptions, title: '<script>alert(1)</script>', tagline: '"><img src=x>', color: "red;}body{display:none", logo: "javascript:alert(1)", phone: "05<b>57" });
    expect(html).not.toContain("<script>");
    expect(html).not.toContain("<img src=x>");
    expect(html).not.toContain("javascript:");
    expect(html).toContain("--c:#2563eb");
  });
  it("puts an uploaded logo in the header", () => {
    const logo = "data:image/png;base64,iVBORw0KGgo=";
    expect(buildSiteHtml({ ...defaultSiteOptions, logo })).toContain(`<img src="${logo}"`);
  });
});

describe("لوحة تحكم الموقع المصمَّم", () => {
  it("offers live-streaming and social-media site types with their own sections", () => {
    expect(siteKinds.live.label).toBe("بث مباشر");
    expect(siteKinds.social.label).toBe("تواصل اجتماعي");
    expect(siteKinds.live.defaults).toContain("live");
    expect(siteKinds.social.defaults).toContain("social");
  });
  it("plays a YouTube or Kick stream inside the site and opens other stream sites from a button", () => {
    const base = { ...defaultSiteOptions, sections: ["live" as const] };
    expect(buildSiteHtml({ ...base, liveUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" })).toContain('<iframe src="https://www.youtube.com/embed/dQw4w9WgXcQ"');
    expect(buildSiteHtml({ ...base, liveUrl: "https://youtu.be/dQw4w9WgXcQ" })).toContain("youtube.com/embed/dQw4w9WgXcQ");
    expect(buildSiteHtml({ ...base, liveUrl: "https://kick.com/almoghani" })).toContain('<iframe src="https://player.kick.com/almoghani"');
    const other = buildSiteHtml({ ...base, liveUrl: "https://www.twitch.tv/almoghani" });
    expect(other).toContain('href="https://www.twitch.tv/almoghani"');
    expect(other).not.toContain("<iframe");
    expect(parseSiteLive("javascript:alert(1)")).toBeNull();
    expect(parseSiteLive("http://example.com/live")).toBeNull();
    expect(buildSiteHtml({ ...base, liveUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" }, { preview: true })).not.toContain("<iframe");
  });
  it("links social accounts from a name or an https link only", () => {
    expect(siteSocialHref("x", "@Op430")).toBe("https://x.com/Op430");
    expect(siteSocialHref("snapchat", "Ls460g")).toBe("https://snapchat.com/add/Ls460g");
    expect(siteSocialHref("instagram", "https://instagram.com/almoghani")).toBe("https://instagram.com/almoghani");
    expect(siteSocialHref("x", "javascript:alert(1)")).toBe("");
    expect(siteSocialHref("x", '"><script>')).toBe("");
    const html = buildSiteHtml({ ...defaultSiteOptions, socials: { x: "Op430", tiktok: "bad name!" } });
    expect(html).toContain('href="https://x.com/Op430"');
    expect(html).not.toContain("tiktok.com");
  });
  it("adds the visitor's own buttons and sections in the order they set", () => {
    const html = buildSiteHtml({
      ...defaultSiteOptions,
      sections: ["contact", "custom-a", "about"],
      customSections: [{ id: "custom-a", title: "عروضنا <b>", text: "سطر أول\nسطر ثانٍ" }],
      customButtons: [{ label: "متجرنا", url: "https://shop.example.com/" }, { label: "خطر", url: "javascript:alert(1)" }],
    });
    expect(html.indexOf('<section id="contact">')).toBeLessThan(html.indexOf("<h2>عروضنا &lt;b&gt;</h2>"));
    expect(html.indexOf("<h2>عروضنا &lt;b&gt;</h2>")).toBeLessThan(html.indexOf('<section id="about">'));
    expect(html).toContain("سطر ثانٍ");
    expect(html).toContain('href="https://shop.example.com/">متجرنا</a>');
    expect(html).toContain('href="#">خطر</a>');
    expect(html).not.toContain("javascript:");
  });
  it("applies header, banner, shape and extra choices", () => {
    const html = buildSiteHtml({
      ...defaultSiteOptions, headerStyle: "color", headerSticky: false, headerCta: true, bannerStyle: "solid", bannerSize: "full",
      shape: "wave", cardStyle: "outline", font: "Cairo", phone: "966557073007",
      extras: ["announce", "ticker", "toTop", "floatWhatsapp", "liveBadge", "footerNav"], announce: "خصم <اليوم>",
      sectionTitles: { about: "قصتنا" }, aboutText: "نص خاص عنا",
    });
    expect(html).toContain("family=Cairo");
    expect(html).toContain('class="wave"');
    expect(html).toContain("border: 2px solid var(--c); background: transparent;");
    expect(html).not.toContain("position: sticky");
    expect(html).toContain('class="btn small"');
    expect(html).toContain("خصم &lt;اليوم&gt;");
    expect(html).toContain('class="ticker"');
    expect(html).toContain('class="float wa" href="https://wa.me/966557073007"');
    expect(html).toContain('class="float top"');
    expect(html).toContain("● مباشر");
    expect(html).toContain("<h2>قصتنا</h2>");
    expect(html).toContain("نص خاص عنا");
    const plain = buildSiteHtml(defaultSiteOptions);
    expect(plain).not.toContain('class="ticker"');
    expect(plain).not.toContain('class="float');
  });
  it("restores a saved design without trusting damaged values", () => {
    const restored = normalizeSiteOptions({ kind: "nope", sections: "x", buttons: [1, "start"], customSections: [{ id: "bad" }, { id: "custom-1", title: "قسم", text: 5 }], socials: { x: 3, kick: "me" }, dark: "yes" });
    expect(restored.kind).toBe("company");
    expect(restored.sections).toEqual(defaultSiteOptions.sections);
    expect(restored.buttons).toEqual(["start"]);
    expect(restored.customSections).toEqual([{ id: "custom-1", title: "قسم", text: "" }]);
    expect(restored.socials).toEqual({ kick: "me" });
    expect(restored.dark).toBe(false);
    expect(() => buildSiteHtml(restored)).not.toThrow();
  });
});
