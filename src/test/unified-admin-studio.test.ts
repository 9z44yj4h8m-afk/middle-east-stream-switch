import { describe, expect, it } from "vitest";
import {
  CORE_SITE_LINKS,
  defaultRoyalConfig,
  normalizeRoyalConfig,
  parseTickerItems,
  resolveRouteBrand,
  ROYAL_THEME_PRESETS,
  RoyalConfigSchema,
  royalFontScalePercent,
  royalLogoShapeRadius,
} from "@/lib/royal-config";
import { royalBroadcastStageStyle } from "@/components/site-live-chrome";

describe("unified admin studio covering /, /bth, /live, /100, and /mic", () => {
  it("includes all 5 requested core site links", () => {
    const paths = CORE_SITE_LINKS.map((l) => l.path);
    expect(paths).toEqual(["/", "/bth", "/live", "/100", "/mic"]);
  });

  it("applies the 4 ready color presets, font scales, and logo shapes cleanly", () => {
    expect(ROYAL_THEME_PRESETS).toHaveLength(4);
    for (const preset of ROYAL_THEME_PRESETS) {
      const parsed = RoyalConfigSchema.safeParse({
        ...defaultRoyalConfig,
        logoSize: 64,
        logoShape: "circle",
        theme: { ...defaultRoyalConfig.theme, ...preset.theme, font: "Cairo", fontScale: "lg" },
      });
      expect(parsed.success).toBe(true);
    }
    expect(royalFontScalePercent("sm")).toBe(90);
    expect(royalFontScalePercent("md")).toBe(100);
    expect(royalFontScalePercent("lg")).toBe(112);
    expect(royalLogoShapeRadius("circle")).toBe("9999px");
    expect(royalLogoShapeRadius("rounded")).toBe("12px");
    expect(royalLogoShapeRadius("free")).toBe("0px");
  });

  it("computes broadcast screen aspect ratios, height, radius, and frameless styles", () => {
    const portrait = royalBroadcastStageStyle({
      aspectRatio: "9/16",
      playerHeight: 520,
      borderRadius: 20,
      showFrame: false,
      sourceMode: "screen",
      defaultMuted: true,
      showVisitorControls: false,
    });
    expect(portrait?.aspectRatio).toBe("9 / 16");
    expect(portrait?.maxHeight).toBe("520px");
    expect(portrait?.borderRadius).toBe("20px");
    expect(portrait?.border).toBe("0");

    const full = royalBroadcastStageStyle({
      aspectRatio: "full",
      playerHeight: 600,
      borderRadius: 0,
      showFrame: true,
      sourceMode: "hls",
      defaultMuted: false,
      showVisitorControls: true,
    });
    expect(full?.aspectRatio).toBe("auto");
    expect(full?.height).toBe("600px");
  });

  it("parses multi-sentence live ticker items and validates banner placements", () => {
    expect(parseTickerItems("خبر أول | خبر ثاني\nخبر ثالث")).toEqual(["خبر أول", "خبر ثاني", "خبر ثالث"]);
    const valid = RoyalConfigSchema.safeParse({
      ...defaultRoyalConfig,
      banners: [
        {
          id: "promo_1",
          title: "عرض خاص",
          description: "اشتراك مباشر",
          href: "/100",
          image: "",
          enabled: true,
          icon: "star",
          accentColor: "#d4af37",
          placement: "below-player",
        },
      ],
    });
    expect(valid.success).toBe(true);
  });

  it("stays backwards compatible with legacy saved almoghani_platform JSON and rejects unsafe imports", () => {
    const {
      logoSize: _ls,
      logoShape: _sh,
      header: _hd,
      hero: _hr,
      broadcastScreen: _bs,
      ticker: _tk,
      ...legacy
    } = defaultRoyalConfig;
    const normalized = normalizeRoyalConfig(legacy);
    expect(normalized.logoSize).toBe(48);
    expect(normalized.header.sticky).toBe(true);
    expect(normalized.broadcastScreen.aspectRatio).toBe("16/9");
    expect(resolveRouteBrand(normalized, "/mic").path).toBe("/mic");
    expect(resolveRouteBrand(normalized, "/100").path).toBe("/100");

    const unsafe = RoyalConfigSchema.safeParse({
      ...defaultRoyalConfig,
      ticker: { ...defaultRoyalConfig.ticker, bgColor: "javascript:alert(1)" },
    });
    expect(unsafe.success).toBe(false);
  });
});