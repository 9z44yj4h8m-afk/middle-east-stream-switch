import { describe, expect, it } from "vitest";
import { callFailure, callInput, readCallInvite } from "./private-call";

const base = { id: "00000000-0000-4000-8000-000000000001", token: "a".repeat(64) };
describe("private two-person calls", () => {
  it("requires the secret invitation for joining", () => {
    expect(callInput.safeParse({ ...base, action: "join" }).success).toBe(false);
    expect(callInput.safeParse({ ...base, action: "join", invite: "b".repeat(64) }).success).toBe(true);
  });
  it("requires a participant capability for every action", () => {
    for (const action of ["poll", "end", "signal"]) expect(callInput.safeParse({ id: base.id, action }).success).toBe(false);
  });
  it("bounds signaling and forbids missing signal content", () => {
    expect(callInput.safeParse({ ...base, action: "signal" }).success).toBe(false);
    expect(callInput.safeParse({ ...base, action: "signal", payload: { type: "offer", sdp: "x".repeat(16001) } }).success).toBe(false);
    expect(callInput.safeParse({ ...base, action: "signal", payload: { type: "offer", sdp: "valid sdp" } }).success).toBe(true);
  });
  it("reads only valid secret room invitations", () => {
    expect(readCallInvite(`#${base.id}:${base.token}`)).toEqual({ id: base.id, invite: base.token });
    expect(readCallInvite(`#${base.id}:wrong`)).toBeNull();
  });
  it("explains the two-person limit without revealing participant secrets", () => {
    expect(callFailure("ROOM_FULL")).toBe("الغرفة مكتملة؛ المكالمة لشخصين فقط.");
    expect(callFailure("INVALID_PARTICIPANT")).toBe("رابط الدعوة غير صالح.");
  });
});