import { describe, it, expect } from "vitest";
import {
  defaultRoyalConfig,
  normalizeRoyalConfig,
  RoyalConfigSchema,
  royalManifestIdentity,
} from "./royal-config";
import { getRequestHostname, isRoyalDesignHost } from "./royal-host";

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
