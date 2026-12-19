import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { findSiteAdmin, siteAdminCatalog } from "@/lib/site-admin-catalog";

describe("independent site dashboards", () => {
  it("keeps the owner's eight primary headings first and in order", () => {
    expect(siteAdminCatalog.slice(0, 8).map((site) => site.title)).toEqual(["الرئيسية", "البث المباشر", "بي ان سبورت", "الموقع", "الأصوات", "محرر الأكواد", "مشاركة الشاشة", "بث الشاشة"]);
  });
  it("gives every site a distinct admin link with a real standalone route", () => {
    expect(new Set(siteAdminCatalog.map((site) => site.adminPath)).size).toBe(siteAdminCatalog.length);
    for (const site of siteAdminCatalog) {
      expect(site.adminPath.endsWith("/admin")).toBe(true);
      const file = site.adminPath === "/admin" ? "src/routes/admin.tsx" : `src/routes/${site.sitePath.slice(1)}_.admin.tsx`;
      expect(existsSync(file), site.adminPath).toBe(true);
    }
  });
  it("links each dashboard back to its own site only", () => {
    const expected = { home: "/", live: "/bth", bein: "/bein", site: "/portal", voices: "/22", code: "/code", share: "/Share", screen: "/bth-dashboard" };
    for (const [id, path] of Object.entries(expected)) expect(findSiteAdmin(id).sitePath).toBe(path);
    expect(new Set(siteAdminCatalog.map((site) => site.sitePath)).size).toBe(siteAdminCatalog.length);
  });
  it("rejects unknown sites rather than returning an unrelated dashboard", () => {
    expect(() => findSiteAdmin("missing")).toThrow("Unknown site dashboard");
  });
});
