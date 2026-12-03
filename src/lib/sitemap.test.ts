import { describe, expect, it } from "vitest";
import { getRouter } from "@/router";
import { liveSections } from "@/components/portal-page";
import { featuredChannels } from "@/lib/featured-channels";
import {
  isSitemapRouteIncluded,
  sitemapPathForLocation,
  sitemapStaticPaths,
  sitemapXML,
} from "@/lib/sitemap";

describe("sitemap generation", () => {
  it("includes public static pages and excludes private, admin, noindex, and API routes", () => {
    const router = getRouter();
    const paths = sitemapStaticPaths(router);

    expect(paths).toContain("/");
    expect(paths).toContain("/live");
    expect(paths).toContain("/bth");
    expect(paths).toContain("/iptv");
    expect(paths).toContain("/movies");
    expect(paths).toContain("/bedouin-drama");
    expect(paths).toContain("/quran");
    expect(paths).toContain("/contact");

    for (const excluded of [
      "/admin",
      "/admin-chat",
      "/admin_ai",
      "/platform-admin",
      "/bth-dashboard",
      "/bth-embed",
      "/control",
      "/manage-channels",
      "/links",
      "/auth",
      "/reset-password",
      "/unlock",
      "/100",
      "/22",
      "/mic",
      "/my-account",
      "/schedule-admin",
      "/designs",
      "/templates",
      "/sitemap.xml",
      "/api/public/hls",
    ]) {
      expect(paths).not.toContain(excluded);
    }
  });

  it("resolves dynamic public channel sections and featured channels while excluding short links", () => {
    const router = getRouter();

    expect(isSitemapRouteIncluded(router.routesById["/channels/$section"])).toBe(true);
    expect(isSitemapRouteIncluded(router.routesById["/featured/$channel"])).toBe(true);
    expect(isSitemapRouteIncluded(router.routesById["/s/$code"])).toBe(false);

    const sectionPaths = liveSections
      .map((s) =>
        sitemapPathForLocation(
          router,
          router.buildLocation({ to: "/channels/$section", params: { section: s.slug }, search: () => ({}), hash: "" }),
          "/channels/$section",
        ),
      )
      .filter((p): p is string => Boolean(p));
    expect(sectionPaths).toEqual(liveSections.map((s) => `/channels/${s.slug}`));

    const featuredPaths = featuredChannels
      .map((c) =>
        sitemapPathForLocation(
          router,
          router.buildLocation({ to: "/featured/$channel", params: { channel: c.id }, search: () => ({}), hash: "" }),
          "/featured/$channel",
        ),
      )
      .filter((p): p is string => Boolean(p));
    expect(featuredPaths).toEqual(featuredChannels.map((c) => `/featured/${c.id}`));
  });

  it("serializes valid sitemap XML for https://almoghani.net without duplicate URLs", () => {
    const xml = sitemapXML("https://almoghani.net", [
      { path: "/" },
      { path: "/live" },
      { path: "/live" },
    ]);
    expect(xml).toBe(
      '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://almoghani.net/</loc></url><url><loc>https://almoghani.net/live</loc></url></urlset>',
    );
  });
});