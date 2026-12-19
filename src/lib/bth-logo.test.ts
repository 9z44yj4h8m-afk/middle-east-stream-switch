import { describe, expect, it } from "vitest";
import { bthLogoStyle, defaultBthLogo, normalizeBthLogo } from "./bth-logo";
describe("broadcast logo", () => {
  for (const position of ["top-right", "top-left", "bottom-right", "bottom-left"] as const) {
    it(`places the logo at ${position}`, () => {
      const style = bthLogoStyle({ ...defaultBthLogo, position });
      expect(style.top).toBe(position.startsWith("top") ? 12 : undefined);
      expect(style.bottom).toBe(position.startsWith("bottom") ? 12 : undefined);
      expect(style.right).toBe(position.endsWith("right") ? 12 : undefined);
      expect(style.left).toBe(position.endsWith("left") ? 12 : undefined);
    });
  }
  it("keeps size bounded and rejects non-image content", () => {
    expect(normalizeBthLogo({ size: 999, image: 'javascript:alert(1)' })).toEqual({ ...defaultBthLogo, size: 120 });
    expect(normalizeBthLogo({ size: 1 }).size).toBe(30);
    expect(normalizeBthLogo({ image: 'data:image/png;base64,YQ==' }).image).toBe('data:image/png;base64,YQ==');
  });
});
