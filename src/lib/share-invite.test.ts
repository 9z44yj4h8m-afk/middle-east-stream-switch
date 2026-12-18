import { describe, expect, it, vi } from "vitest";
import { shareScreenInvite } from "./share-invite";

describe("screen invitation sharing", () => {
  const url = "https://almoghani.net/Share#123:private-invite";
  it("passes the complete private invitation to the phone share chooser", async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    const copy = vi.fn();
    expect(await shareScreenInvite(url, { share, copy })).toBe("shared");
    expect(share).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ url }));
    expect(copy).not.toHaveBeenCalled();
  });
  it("copies the complete link when native sharing is unavailable", async () => {
    const copy = vi.fn().mockResolvedValue(undefined);
    expect(await shareScreenInvite(url, { copy })).toBe("copied");
    expect(copy).toHaveBeenCalledExactlyOnceWith(url);
  });
  it("does not copy or send anything when the user cancels", async () => {
    const copy = vi.fn();
    expect(await shareScreenInvite(url, { share: vi.fn().mockRejectedValue(new DOMException("cancelled", "AbortError")), copy })).toBe("cancelled");
    expect(copy).not.toHaveBeenCalled();
  });
  it("keeps manual copying available when both phone APIs are blocked", async () => {
    expect(await shareScreenInvite(url, { share: vi.fn().mockRejectedValue(new Error("blocked")), copy: vi.fn().mockRejectedValue(new Error("blocked")) })).toBe("manual");
  });
});