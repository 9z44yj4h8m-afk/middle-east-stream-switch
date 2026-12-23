import { describe, expect, it } from "vitest";
import { buildSiteHtml, defaultSiteOptions, siteKinds } from "@/lib/site-builder";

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
