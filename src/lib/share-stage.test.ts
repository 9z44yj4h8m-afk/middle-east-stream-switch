import { describe, expect, it } from "vitest";
import { shareStageState } from "./share-stage";

describe("two-way screen sharing stage", () => {
  it("shows the other device's screen once its video arrives", () => {
    expect(shareStageState({ hasRemote: true, theirSharing: true, mySharing: true })).toEqual({
      main: "remote",
      placeholder: null,
    });
  });

  it("keeps the other screen in the frame and says it stopped when they pause", () => {
    const stage = shareStageState({ hasRemote: true, theirSharing: false, mySharing: true });
    expect(stage.main).toBe("remote");
    expect(stage.placeholder).toContain("أوقف مشاركة شاشته");
  });

  it("falls back to my own screen while the other device has not sent one", () => {
    const stage = shareStageState({ hasRemote: false, theirSharing: true, mySharing: true });
    expect(stage.main).toBe("self");
    expect(stage.placeholder).toContain("لم تصل شاشة الطرف الآخر");
  });

  it("says nothing is on screen when neither side shares", () => {
    const stage = shareStageState({ hasRemote: false, theirSharing: true, mySharing: false });
    expect(stage.main).toBe("self");
    expect(stage.placeholder).toContain("لا توجد شاشة");
  });
});
