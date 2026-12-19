import { describe, expect, it } from "vitest";
import { TRIAL_MS, cleanRequestEmail, codeAccessState, reviewLinkOrigin } from "./code-access";

const now = 1_800_000_000_000;

describe("code editor access", () => {
  it("lets a first-time visitor try the editor", () => {
    expect(codeAccessState({ owner: false, trialAt: null, now, request: "none" })).toMatchObject({ allowed: true, reason: "trial" });
    expect(codeAccessState({ owner: false, trialAt: now - 60_000, now, request: "none" }).allowed).toBe(true);
  });

  it("asks for a subscription on the second visit until the owner approves", () => {
    const later = { owner: false, trialAt: now - TRIAL_MS - 1, now };
    expect(codeAccessState({ ...later, request: "none" })).toEqual({ allowed: false, reason: "subscribe", request: "none" });
    expect(codeAccessState({ ...later, request: "pending" }).allowed).toBe(false);
    expect(codeAccessState({ ...later, request: "rejected" }).allowed).toBe(false);
    expect(codeAccessState({ ...later, request: "approved" })).toMatchObject({ allowed: true, reason: "approved" });
  });

  it("always lets the owner in after the passcode", () => {
    expect(codeAccessState({ owner: true, trialAt: now - TRIAL_MS * 9, now, request: "rejected" })).toMatchObject({ allowed: true, reason: "owner" });
  });

  it("accepts only real-looking emails and site-owned review links", () => {
    expect(cleanRequestEmail("  User@Example.com ")).toBe("user@example.com");
    expect(cleanRequestEmail("not-an-email")).toBeNull();
    expect(reviewLinkOrigin("www.almoghani.net")).toBe("https://www.almoghani.net");
    expect(reviewLinkOrigin("evil.example")).toBe("https://almoghani.net");
  });
});
