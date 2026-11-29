import { describe, expect, it } from "vitest";
import { openRelayToken, relayUrl, safeRelayTarget } from "../lib/iptv/relay-token.server";
import { buildStreamUrl } from "../lib/iptv/library.server";
import { LIBRARY_PIN_REGEX } from "../lib/member.functions";

describe("private IPTV relay", () => {
  const secret = "test-only-secret";
  const bearer = "test-member-bearer-token";
  const url = "http://provider.example/live/private-user/private-password/1.m3u8";
  it("conceals subscription and member credentials in playback URLs", () => {
    const link = relayUrl(url, bearer, secret);
    expect(link).not.toContain("private-password");
    expect(link).not.toContain(bearer);
    const token = new URL(link, "https://site.example").searchParams.get("t");
    if (!token) throw new Error("Missing relay token");
    expect(openRelayToken(token, secret)).toEqual({ url, bearer });
  });
  it("rejects forged and wrong-key capabilities", () => {
    const token = new URL(relayUrl(url, bearer, secret), "https://site.example").searchParams.get("t");
    if (!token) throw new Error("Missing relay token");
    expect(() => openRelayToken(`A${token.slice(1)}`, secret)).toThrow();
    expect(() => openRelayToken(token, "another-secret")).toThrow();
    expect(() => openRelayToken("", secret)).toThrow();
  });
  it("blocks local and non-HTTP stream and redirect targets", () => {
    for (const target of ["http://127.0.0.1/a", "http://10.0.0.1/a", "http://[::1]/a", "http://localhost/a", "http://host.internal/a", "file:///a", "http://user:pass@provider.example/a"])
      expect(safeRelayTarget(new URL(target))).toBe(false);
    expect(safeRelayTarget(new URL(url))).toBe(true);
  });
  it("accepts the 9-digit library PIN 100100100 and rejects invalid formats", () => {
    expect(LIBRARY_PIN_REGEX.test("100100100")).toBe(true);
    expect(LIBRARY_PIN_REGEX.test("2121")).toBe(true);
    expect(LIBRARY_PIN_REGEX.test("123")).toBe(false);
    expect(LIBRARY_PIN_REGEX.test("10010010a")).toBe(false);
  });
  it("builds multi-source subscription URLs without exposing credentials via relay", () => {
    const built = buildStreamUrl({ host: "https://provider-a.example/", user: "demoUser", pass: "demoSecret" }, "live", 677045, "m3u8");
    expect(built).toBe("https://provider-a.example/live/demoUser/demoSecret/677045.m3u8");
    const wrapped = relayUrl(built, bearer, secret);
    expect(wrapped).not.toContain("demoUser");
    expect(wrapped).not.toContain("demoSecret");
  });
});