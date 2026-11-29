import { describe, it, expect } from "vitest";
import {
  defaultRoyalConfig,
  normalizeRoyalConfig,
  RoyalConfigSchema,
  royalManifestIdentity,
} from "./royal-config";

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
  it("keeps private media paths bounded to images without traversal", () => {
    expect(
      RoyalConfigSchema.safeParse({ ...defaultRoyalConfig, mediaPaths: { logo: "../secret.png" } })
        .success,
    ).toBe(false);
  });
});
