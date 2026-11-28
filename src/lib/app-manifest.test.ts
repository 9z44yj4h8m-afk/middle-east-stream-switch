import { describe, expect, it } from "vitest";
import { safeStartPath } from "../routes/api/public/app-manifest";

function start(value: string): string {
  return safeStartPath(new Request(`https://almoghani.net/api/public/app-manifest?start=${encodeURIComponent(value)}`));
}

describe("installed app start page", () => {
  it("opens the same page used to install each app link", () => {
    expect(start("/bth")).toBe("/bth");
    expect(start("/bth-dashboard")).toBe("/bth-dashboard");
    expect(start("/iptv")).toBe("/iptv");
  });

  it("rejects external and malformed start destinations", () => {
    expect(start("https://example.com/private")).toBe("/");
    expect(start("//example.com")).toBe("/");
    expect(start("/safe path")).toBe("/");
  });
});
