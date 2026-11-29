import { describe, expect, it } from "vitest";
import { designTemplates, isDesignTemplateId, templatePages } from "./design-templates";

describe("design template gallery", () => {
  it("offers four different whole-site templates", () => {
    expect(designTemplates).toHaveLength(4);
    expect(new Set(designTemplates.map((template) => template.id)).size).toBe(4);
    expect(new Set(designTemplates.map((template) => template.className)).size).toBe(4);
    expect(new Set(designTemplates.map((template) => template.layout)).size).toBe(4);
    expect(designTemplates.map((template) => template.layout)).toEqual([
      "centered",
      "sidebar",
      "cinematic",
      "bento",
    ]);
  });

  it("provides the three requested page previews", () => {
    expect(templatePages.map((page) => page.id)).toEqual(["home", "channels", "sections"]);
  });

  it("accepts only known saved template choices", () => {
    expect(isDesignTemplateId("majlis")).toBe(true);
    expect(isDesignTemplateId("unknown-template")).toBe(false);
    expect(isDesignTemplateId(null)).toBe(false);
  });
});
