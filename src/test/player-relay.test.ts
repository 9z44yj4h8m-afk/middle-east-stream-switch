import { describe, expect, it } from "vitest";
import { allowedPlayerOrigin, openPlayerToken, safePlayerTarget, sealPlayerUrl } from "@/lib/player/relay.server";

const token = (sealed: string) => new URL(sealed, "https://almoghani.net").searchParams.get("t") ?? "";

describe("player relay", () => {
  it("reaches public subscription servers, by name or by address", () => {
    expect(safePlayerTarget(new URL("http://tv.example.com:8080/get.php?username=a&password=b"))).toBe(true);
    expect(safePlayerTarget(new URL("http://185.12.34.56:25461/live/a/b/1.m3u8"))).toBe(true);
  });

  it("never reaches local or private destinations", () => {
    for (const url of [
      "http://localhost/x", "http://127.0.0.1/x", "http://10.0.0.5/x", "http://192.168.1.1/x", "http://172.20.0.1/x",
      "http://169.254.169.254/latest", "http://100.64.0.1/x", "http://[::1]/x", "http://2130706433/x", "http://0x7f.1/x",
      "http://router.local/x", "http://192.0.0.8/x", "ftp://tv.example.com/x", "http://user:pass@tv.example.com/x",
    ]) {
      expect(safePlayerTarget(new URL(url)), url).toBe(false);
    }
  });

  it("opens only its own unexpired stream links", () => {
    const url = "http://tv.example.com/live/a/b/1.m3u8";
    const sealed = token(sealPlayerUrl(url, "secret", 1_000));
    expect(sealed).not.toContain("example");
    expect(openPlayerToken(sealed, "secret", 2_000)).toBe(url);
    expect(() => openPlayerToken(sealed, "other", 2_000)).toThrow();
    expect(() => openPlayerToken(sealed, "secret", 1_000 + 13 * 60 * 60 * 1000)).toThrow();
  });

  it("answers only this site's own pages", () => {
    const request = "https://almoghani.net/api/public/player-relay";
    expect(allowedPlayerOrigin("https://almoghani.net", request)).toBe("https://almoghani.net");
    expect(allowedPlayerOrigin("https://www.almoghani.net", request)).toBe("https://www.almoghani.net");
    expect(allowedPlayerOrigin("https://evil.example", request)).toBeNull();
    expect(allowedPlayerOrigin(null, request)).toBeNull();
  });
});

import { matchesPlayerCode, playerCodeHash } from "@/lib/player/gate.server";

describe("player code", () => {
  it("opens only with the owner's exact code", () => {
    const expected = playerCodeHash("owner-code-2468");
    expect(matchesPlayerCode("owner-code-2468", expected)).toBe(true);
    expect(matchesPlayerCode(" owner-code-2468 ", expected)).toBe(true);
    expect(matchesPlayerCode("owner-code-2469", expected)).toBe(false);
    expect(matchesPlayerCode("", expected)).toBe(false);
  });

  it("stays locked when the code is missing or shorter than 12 characters", () => {
    expect(playerCodeHash(undefined)).toBeNull();
    expect(playerCodeHash("12345678901")).toBeNull();
    expect(matchesPlayerCode("12345678901", playerCodeHash("12345678901"))).toBe(false);
    expect(matchesPlayerCode("", playerCodeHash(""))).toBe(false);
  });
});
