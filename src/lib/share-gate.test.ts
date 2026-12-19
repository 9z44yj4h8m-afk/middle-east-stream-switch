import { describe, expect, it, vi } from "vitest";
vi.mock("@tanstack/react-start/server", () => ({ useSession: vi.fn() }));
import { useSession } from "@tanstack/react-start/server";
import { matchesSharePin, requireShareAccess } from "./share-gate.server";

describe("screen sharing access", () => {
  it("accepts only the configured password", () => {
    expect(matchesSharePin("test-pin", "test-pin")).toBe(true);
    expect(matchesSharePin("wrong", "test-pin")).toBe(false);
    expect(matchesSharePin("", "")).toBe(false);
  });
  it("rejects exchanges before unlocking", async () => {
    vi.mocked(useSession).mockResolvedValue({ data: {} } as unknown as Awaited<ReturnType<typeof useSession>>);
    await expect(requireShareAccess()).rejects.toThrow("أدخل الرقم السري");
  });
  it("allows exchanges after server-verified unlocking", async () => {
    vi.mocked(useSession).mockResolvedValue({ data: { unlocked: true } } as unknown as Awaited<ReturnType<typeof useSession>>);
    await expect(requireShareAccess()).resolves.toBeUndefined();
  });
});