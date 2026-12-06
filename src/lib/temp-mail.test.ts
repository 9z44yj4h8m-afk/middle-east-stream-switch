import { afterEach, describe, expect, it, vi } from "vitest";
import {
  TempMailRequestSchema,
  buildSafeEmailSrcDoc,
  extractVerificationCodes,
  formatCountdown,
  generateRandomUsername,
  isValidTempMailUsername,
  normalizeTempMailUsername,
  parseFromHeader,
  stripHtmlToText,
} from "./temp-mail";
import { createResilientMailbox, parseProviderToken } from "./temp-mail-providers.server";

afterEach(() => vi.unstubAllGlobals());

describe("mail provider failover", () => {
  it("creates a real provider session without waiting for a stalled first provider", async () => {
    vi.stubGlobal("fetch", vi.fn(async (url: string) => {
      if (url.includes("tempmail.plus")) return new Promise<Response>(() => {});
      if (url.includes("maildrop.cc")) return Response.json({ data: { status: "operational" } });
      return new Response(null, { status: 503 });
    }));
    const result = await createResilientMailbox({ username: "ahmed2026" });
    expect(result.session.address).toBe("ahmed2026@maildrop.cc");
    expect(result.session.token).toBe("maildrop:ahmed2026");
  });

  it("fails honestly if every real provider is unavailable", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 503 })));
    await expect(createResilientMailbox({})).rejects.toMatchObject({ status: 503 });
  });
});

describe("temp-mail helpers", () => {
  it("normalizes and validates custom usernames safely", () => {
    expect(normalizeTempMailUsername("  Ahmed_99! ")).toBe("ahmed_99");
    expect(isValidTempMailUsername("ahmed_99")).toBe(true);
    expect(isValidTempMailUsername("ab")).toBe(false);
    expect(isValidTempMailUsername("bad..name")).toBe(false);
    expect(isValidTempMailUsername("-invalid")).toBe(false);
    expect(isValidTempMailUsername(generateRandomUsername())).toBe(true);
  });

  it("rejects path traversal in messageId and accountId", () => {
    expect(
      TempMailRequestSchema.safeParse({
        action: "message",
        token: "valid-token-value-12345",
        messageId: "../accounts",
      }).success,
    ).toBe(false);

    expect(
      TempMailRequestSchema.safeParse({
        action: "message",
        token: "valid-token-value-12345",
        messageId: "6b152eefd413b5f8e901918d",
      }).success,
    ).toBe(true);
  });

  it("extracts Arabic and English verification codes while skipping years", () => {
    expect(extractVerificationCodes("رمز التحقق الخاص بك", "كود التفعيل هو 482910 صالح لمدة 10 دقائق")).toEqual([
      "482910",
    ]);
    expect(extractVerificationCodes("Welcome 2026", "Your verification code is 7391")).toEqual(["7391"]);
    expect(extractVerificationCodes("Newsletter 2026", "Copyright 2026 Almoghani")).toEqual([]);
  });

  it("strips dangerous scripts and adds CSP to sandboxed email HTML", () => {
    const doc = buildSafeEmailSrcDoc(['<p onclick="alert(1)">مرحبا</p><script>evil()</script>']);
    expect(doc).toContain("Content-Security-Policy");
    expect(doc).not.toContain("<script");
    expect(doc).not.toContain("onclick=");
    expect(doc).toContain("مرحبا");
  });

  it("formats countdown cleanly", () => {
    expect(formatCountdown(45 * 60 * 1000)).toBe("45:00");
    expect(formatCountdown(75_000)).toBe("01:15");
    expect(formatCountdown(0)).toBe("00:00");
  });

  it("parses sender headers and strips HTML cleanly", () => {
    expect(parseFromHeader('"PUMA" <info@email.eu.puma.com>')).toEqual({
      name: "PUMA",
      address: "info@email.eu.puma.com",
    });
    expect(parseFromHeader("plain@example.com")).toEqual({ name: "", address: "plain@example.com" });
    expect(stripHtmlToText("<p>رمز التحقق <b>491820</b></p><script>x()</script>")).toBe("رمز التحقق 491820");
  });

  it("validates provider tokens and rejects disallowed domains", () => {
    expect(parseProviderToken("tmplus:fast99@mailto.plus")).toEqual({
      provider: "tmplus",
      address: "fast99@mailto.plus",
    });
    expect(parseProviderToken("maildrop:fast99")).toEqual({
      provider: "maildrop",
      mailbox: "fast99",
    });
    expect(() => parseProviderToken("tmplus:fast99@evil.example")).toThrow();
    expect(() => parseProviderToken("maildrop:../etc")).toThrow();
  });
});