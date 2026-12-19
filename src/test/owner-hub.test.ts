import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { hubSections, loadedPaths, resolveHub } from "@/lib/owner-hub";

describe("unified owner dashboard", () => {
  it("lists the owner's headings in his order", () => {
    expect(hubSections.map((s) => s.title)).toEqual(["الرئيسية", "البث المباشر", "بي ان سبورت", "الموقع", "الأصوات", "محرر الأكواد", "مشاركة الشاشة", "بث الشاشة"]);
  });
  it("gives every heading at least one panel that opens an existing page", () => {
    for (const section of hubSections) {
      expect(section.panels.length).toBeGreaterThan(0);
      for (const panel of section.panels) {
        const name = panel.path.split("?")[0]!.slice(1) || "index";
        expect(existsSync(`src/routes/${name}.tsx`), panel.path).toBe(true);
      }
    }
  });
  it("falls back to the first heading and panel for unknown links", () => {
    expect(resolveHub("nope", "x").panel.path).toBe("/platform-admin");
    expect(resolveHub("voices", "mic").panel.path).toBe("/mic");
  });
  it("keeps the broadcast panel loaded while other panels are swapped out", () => {
    expect(loadedPaths(["/bth-dashboard", "/control"], "/admin")).toEqual(["/bth-dashboard", "/admin"]);
    expect(loadedPaths(["/control"], "/admin")).toEqual(["/admin"]);
  });
});
