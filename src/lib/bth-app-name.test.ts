import { describe, expect, it } from "vitest";
import {
  BTH_APP_NAME_MAX_LENGTH,
  BTH_APP_SHORT_NAME_MAX_LENGTH,
  DEFAULT_BTH_APP_NAME,
  hasCustomBthAppName,
  normalizeBthAppName,
} from "./bth-app-name";

describe("bth installed app name", () => {
  it("returns the defaults when stored data is missing or invalid", () => {
    expect(normalizeBthAppName(null)).toEqual(DEFAULT_BTH_APP_NAME);
    expect(normalizeBthAppName(undefined)).toEqual(DEFAULT_BTH_APP_NAME);
    expect(normalizeBthAppName("invalid")).toEqual(DEFAULT_BTH_APP_NAME);
    expect(hasCustomBthAppName(normalizeBthAppName(null))).toBe(false);
  });

  it("applies a custom name, trims whitespace, and falls back for blank values", () => {
    const value = normalizeBthAppName({
      name: "  استوديو   المغني  ",
      shortName: "   ",
    });

    expect(value.name).toBe("استوديو المغني");
    expect(value.shortName).toBe(DEFAULT_BTH_APP_NAME.shortName);
    expect(hasCustomBthAppName(value)).toBe(true);
  });

  it("accepts the legacy short_name key and strips control characters", () => {
    const value = normalizeBthAppName({ name: "بث\u0007 المباشر", short_name: "بث\tالجمهور" });
    expect(value.name).toBe("بث المباشر");
    expect(value.shortName).toBe("بث الجمهور");
  });

  it("caps the name and the home-screen label to their allowed lengths", () => {
    const value = normalizeBthAppName({
      name: "أ".repeat(80),
      shortName: "ب".repeat(40),
    });
    expect(value.name.length).toBe(BTH_APP_NAME_MAX_LENGTH);
    expect(value.shortName.length).toBe(BTH_APP_SHORT_NAME_MAX_LENGTH);
  });
});
