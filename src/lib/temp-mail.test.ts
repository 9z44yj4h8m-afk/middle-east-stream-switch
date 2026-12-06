import { describe, expect, it } from "vitest";
import {
  TempMailRequestSchema,
  buildSafeEmailSrcDoc,
  extractVerificationCodes,
  formatCountdown,
  generateRandomUsername,
  isValidTempMailUsername,
  normalizeTempMailUsername,
} from "./temp-mail";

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
});