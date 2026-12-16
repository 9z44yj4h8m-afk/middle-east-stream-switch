import { describe, it, expect } from "vitest";
import {
  defaultRoyalConfig,
  isApprovedBrandMedia,
  normalizeRoyalConfig,
  resolveRouteBrand,
  routeMediaId,
  RoyalConfigSchema,
  royalManifestIdentity,
} from "./royal-config";
import { getRequestHostname, isRoyalDesignHost } from "./royal-host";
import { isShowcaseTemplateId, siteTemplates } from "./site-templates";

describe("almoghani owner identity settings", () => {
  it("uses the owner-chosen installed app name", () => {
    const config = normalizeRoyalConfig({
      ...defaultRoyalConfig,
      appName: "almoghani الجديد",
      shortName: "المغني",
    });
    expect(royalManifestIdentity(config).name).toBe("almoghani الجديد");
    expect(royalManifestIdentity(config).short_name).toBe("المغني");
  });
  it("uses the owner-approved uploaded app icon", () => {
    const config = normalizeRoyalConfig({
      ...defaultRoyalConfig,
      appIcon: "/api/public/brand-media?id=appIcon&v=123",
    });
    expect(royalManifestIdentity(config).icons[0]?.src).toBe(
      "/api/public/brand-media?id=appIcon&v=123",
    );
  });
  it("prevents unsafe destinations and script images", () => {
    const first = defaultRoyalConfig.buttons[0];
    if (!first) throw new Error("missing fixture");
    expect(
      RoyalConfigSchema.safeParse({
        ...defaultRoyalConfig,
        buttons: [{ ...first, href: "https://evil.test" }],
      }).success,
    ).toBe(false);
    expect(
      RoyalConfigSchema.safeParse({ ...defaultRoyalConfig, logo: "javascript:alert(1)" }).success,
    ).toBe(false);
  });
  it("allows the standalone beIN and Aleem pages as button destinations", () => {
    const first = defaultRoyalConfig.buttons[0];
    if (!first) throw new Error("missing fixture");
    for (const href of ["/bein", "/aleem"] as const) {
      expect(
        RoyalConfigSchema.safeParse({
          ...defaultRoyalConfig,
          buttons: [{ ...first, href }],
        }).success,
      ).toBe(true);
    }
  });
  it("keeps private media paths bounded to images without traversal", () => {
    expect(
      RoyalConfigSchema.safeParse({ ...defaultRoyalConfig, mediaPaths: { logo: "../secret.png" } })
        .success,
    ).toBe(false);
  });

  it("applies global logo and app name to all links on both sites", () => {
    const config = normalizeRoyalConfig({
      ...defaultRoyalConfig,
      appName: "المغني برو",
      shortName: "المغني",
      appIcon: "/api/public/brand-media?id=appIcon&v=500",
    });
    const onRoyal = resolveRouteBrand(config, "/live", { isRoyalHost: true });
    const onFallback = resolveRouteBrand(config, "/iptv", { isRoyalHost: false });
    expect(onRoyal.appName).toBe("المغني برو");
    expect(onRoyal.appIcon).toBe("/api/public/brand-media?id=appIcon&v=500");
    expect(onFallback.appName).toBe("المغني برو");
    expect(onFallback.shortName).toBe("المغني");
    expect(onFallback.appIcon).toBe("/api/public/brand-media?id=appIcon&v=500");
  });

  it("lets each link override its own logo and app name across both sites", () => {
    const id = routeMediaId("/bth");
    const bthLogo = `/api/public/brand-media?id=${id}&v=777`;
    const config = normalizeRoyalConfig({
      ...defaultRoyalConfig,
      appName: "المغني العام",
      shortName: "عام",
      appIcon: "/api/public/brand-media?id=appIcon&v=500",
      mediaPaths: { [id]: "brand/bth-logo.png" },
      routeApps: {
        "/bth": { logo: bthLogo, appName: "بث المغني الخاص", shortName: "البث" },
      },
    });
    const bth = resolveRouteBrand(config, "/bth", {
      isRoyalHost: false,
      bthOverride: { name: "قديم", shortName: "قديم" },
    });
    const live = resolveRouteBrand(config, "/live", { isRoyalHost: false });
    expect(bth.appIcon).toBe(bthLogo);
    expect(bth.headerLogo).toBe(bthLogo);
    expect(bth.appName).toBe("بث المغني الخاص");
    expect(bth.shortName).toBe("البث");
    expect(live.appName).toBe("المغني العام");
    expect(live.appIcon).toBe("/api/public/brand-media?id=appIcon&v=500");
    expect(isApprovedBrandMedia(config, id)).toBe(true);
    expect(isApprovedBrandMedia(config, "unlisted_id")).toBe(false);
  });

  it("rejects unsafe per-link paths and script URLs", () => {
    expect(
      RoyalConfigSchema.safeParse({
        ...defaultRoyalConfig,
        routeApps: {
          "https://evil.test": { logo: "", appName: "bad", shortName: "bad" },
        },
      }).success,
    ).toBe(false);
    expect(
      RoyalConfigSchema.safeParse({
        ...defaultRoyalConfig,
        routeApps: {
          "/live": { logo: "javascript:alert(1)", appName: "", shortName: "" },
        },
      }).success,
    ).toBe(false);
  });

  it("defaults missing templateId to classic-royal and validates the 5 new templates", () => {
    const { templateId: _omit, ...legacyConfig } = defaultRoyalConfig;
    const normalized = normalizeRoyalConfig(legacyConfig);
    expect(normalized.templateId).toBe("classic-royal");
    expect(siteTemplates).toHaveLength(5);
    for (const tpl of siteTemplates) {
      expect(isShowcaseTemplateId(tpl.id)).toBe(true);
      const parsed = RoyalConfigSchema.safeParse({
        ...defaultRoyalConfig,
        templateId: tpl.id,
        theme: tpl.theme,
      });
      expect(parsed.success).toBe(true);
    }
    expect(
      RoyalConfigSchema.safeParse({ ...defaultRoyalConfig, templateId: "unknown-template" })
        .success,
    ).toBe(false);
  });
});

describe("host-based homepage design split", () => {
  it("keeps the new royal design on middle-east-stream-switch.lovable.app", () => {
    expect(isRoyalDesignHost("middle-east-stream-switch.lovable.app")).toBe(true);
    expect(isRoyalDesignHost("MIDDLE-EAST-STREAM-SWITCH.LOVABLE.APP:443")).toBe(true);
    expect(
      isRoyalDesignHost("middle-east-stream-switch.lovable.app, proxy.internal"),
    ).toBe(true);
  });

  it("uses the new homepage on the primary almoghani.net domain", () => {
    expect(isRoyalDesignHost("almoghani.net")).toBe(true);
  });

  it("uses the new homepage on www.almoghani.net", () => {
    expect(isRoyalDesignHost("www.almoghani.net")).toBe(true);
  });

  it("keeps the fallback design on unconfigured hosts", () => {
    expect(isRoyalDesignHost("localhost:8080")).toBe(false);
    expect(isRoyalDesignHost("middle-east-stream-switch.lovable.app.evil.com")).toBe(false);
  });

  it("reads forwarded host before raw host header", () => {
    const headers = new Headers({
      "x-forwarded-host": "middle-east-stream-switch.lovable.app",
      host: "almoghani.net",
    });
    expect(getRequestHostname(headers, "https://almoghani.net/")).toBe(
      "middle-east-stream-switch.lovable.app",
    );
  });
});

describe("owner-added broadcast buttons", () => {
  it("starts the extra group empty and accepts additions without copying previous buttons", () => {
    const { bthExtraButtons: _extra, ...old } = defaultRoyalConfig;
    expect(normalizeRoyalConfig({ ...old, bthSiteButtons: [{ id: "old", title: "السابق", href: "/ai" }] }).bthExtraButtons).toEqual([]);
    const buttons = Array.from({ length: 250 }, (_, index) => ({ id: `extra-${index}`, title: `زر ${index}`, href: "/ai" }));
    expect(RoyalConfigSchema.parse({ ...defaultRoyalConfig, bthExtraButtons: buttons }).bthExtraButtons).toHaveLength(250);
  });
  it("starts empty without copying the previous homepage links", () => {
    const config = normalizeRoyalConfig({ ...defaultRoyalConfig, bthSiteButtons: undefined });
    expect(config.bthSiteButtons).toEqual([]);
    expect(config.buttons).toEqual(defaultRoyalConfig.buttons);
  });
  it("does not impose a numerical button limit", () => {
    const buttons = Array.from({ length: 250 }, (_, index) => ({ id: `button-${index}`, title: `زر ${index}`, href: "/ai" }));
    const result = RoyalConfigSchema.parse({ ...defaultRoyalConfig, bthSiteButtons: buttons });
    expect(result.bthSiteButtons).toHaveLength(250);
  });
  it("accepts blank buttons and owner-provided safe site links", () => {
    for (const href of ["", "/ai", "https://almoghani.net/contact"]) {
      expect(RoyalConfigSchema.safeParse({ ...defaultRoyalConfig, bthSiteButtons: [{ id: "new", title: "", href }] }).success).toBe(true);
    }
  });
  it("rejects unsafe and credential-bearing button links", () => {
    for (const href of ["javascript:alert(1)", "//example.com", "https://user:password@example.com"]) {
      expect(RoyalConfigSchema.safeParse({ ...defaultRoyalConfig, bthSiteButtons: [{ id: "new", title: "زر", href }] }).success).toBe(false);
    }
  });
});
