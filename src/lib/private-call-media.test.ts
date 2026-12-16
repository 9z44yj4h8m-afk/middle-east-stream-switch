import { describe, expect, it, vi } from "vitest";
import { callMediaPolicyAllows, classifyCallMediaError, requestCallMedia } from "./private-call-media";

describe("call media access", () => {
  it("never requests a camera for an audio-only call", async () => {
    const request = vi.fn().mockResolvedValue({});
    await requestCallMedia(request, true, { embedded: false });
    expect(request).toHaveBeenCalledExactlyOnceWith({ audio: true, video: false });
  });
  it("requests both devices only after choosing video", async () => {
    const stream = {};
    const request = vi.fn().mockResolvedValue(stream);
    expect(await requestCallMedia(request, false, { embedded: false })).toBe(stream);
    expect(request.mock.calls[0]?.[0]?.audio).toBe(true);
    expect(request.mock.calls[0]?.[0]?.video).toBeTruthy();
  });
  it("does not prompt or create media when embedding policy blocks access", async () => {
    const request = vi.fn();
    await expect(requestCallMedia(request, false, { embedded: true, allowed: false })).rejects.toMatchObject({ issue: "policy" });
    expect(request).not.toHaveBeenCalled();
  });
  it("does not retry a denied permission or silently switch to audio", async () => {
    const request = vi.fn().mockRejectedValue(new DOMException("denied", "NotAllowedError"));
    await expect(requestCallMedia(request, false, { embedded: true })).rejects.toMatchObject({ issue: "permission" });
    expect(request).toHaveBeenCalledTimes(1);
  });
  it("does not misidentify missing or busy devices as permission denial", () => {
    expect(classifyCallMediaError({ name: "NotFoundError" })).toBe("missing");
    expect(classifyCallMediaError({ name: "NotReadableError" })).toBe("busy");
    expect(classifyCallMediaError({ name: "OverconstrainedError" })).toBe("constraints");
    expect(classifyCallMediaError(new Error("network"))).toBe("unknown");
  });
  it("allows audio-only access when only the camera is blocked", () => {
    const doc = { featurePolicy: { allowsFeature: (feature: string) => feature === "microphone" } } as unknown as Document;
    expect(callMediaPolicyAllows(doc, true)).toBe(true);
    expect(callMediaPolicyAllows(doc, false)).toBe(false);
    expect(callMediaPolicyAllows({} as Document, false)).toBeUndefined();
  });
});