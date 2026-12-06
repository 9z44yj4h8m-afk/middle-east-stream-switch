import { describe, expect, it } from "vitest";
import documentHtml from "./document.html?raw";
import { getAleemDashboardHtml, matchesAleemPin } from "./panel.server";
import { encodeAleemState, isAleemLock, parseAleemState, readAleemSave, readAleemSaveRequest, readAleemUnlock } from "./storage";

describe("isolated Aleem state bridge", () => {
  it("accepts only the page-specific state message", () => {
    const value = JSON.stringify({ plots: [], texts: { companyName: "عليم" } });
    expect(readAleemSave({ type: "aleem:save", value })).toBe(value);
    expect(readAleemSave({ type: "other", value })).toBeNull();
    expect(readAleemSaveRequest({ type: "aleem:save", value, requestId: "save-1" })).toEqual({
      value,
      requestId: "save-1",
    });
  });
  it("rejects invalid, unsafe, and oversized state", () => {
    expect(readAleemSave({ type: "aleem:save", value: "broken" })).toBeNull();
    expect(readAleemSave({ type: "aleem:save", value: "a".repeat(4_000_001) })).toBeNull();
    expect(readAleemSave({ type: "aleem:save", value: "{}" })).toBeNull();
    expect(
      parseAleemState(
        JSON.stringify({
          plots: [{ id: "1", images: ["javascript:alert(1)"] }],
          texts: { companyName: "عليم" },
        }),
      ),
    ).toBeNull();
    expect(
      parseAleemState(
        JSON.stringify({
          plots: [{ id: "1", images: ["https://example.com/a.jpg", "data:image/jpeg;base64,abc"] }],
          texts: { companyName: "عليم" },
          layout: "grid",
        }),
      ),
    ).not.toBeNull();
  });
  it("prevents stored text from breaking out of the bootstrap script", () => {
    const text = '</script><script>alert(1)</script>';
    const encoded = encodeAleemState(text);
    expect(encoded.includes("</script>")).toBe(false);
    expect(JSON.parse(encoded)).toBe(text);
  });
  it("validates unlock and lock bridge messages", () => {
    expect(readAleemUnlock({ type: "aleem:unlock", pin: " 2121 " })).toBe("2121");
    expect(readAleemUnlock({ type: "aleem:unlock", pin: "   " })).toBeNull();
    expect(readAleemUnlock({ type: "aleem:unlock", pin: "1".repeat(65) })).toBeNull();
    expect(readAleemUnlock({ type: "other", pin: "2121" })).toBeNull();
    expect(isAleemLock({ type: "aleem:lock" })).toBe(true);
    expect(isAleemLock({ type: "other" })).toBe(false);
  });
});

describe("Aleem dashboard PIN gate", () => {
  it("accepts only the configured PIN with timing-safe comparison", () => {
    expect(matchesAleemPin("2121", "2121")).toBe(true);
    expect(matchesAleemPin(" 2121 ", "2121")).toBe(true);
    expect(matchesAleemPin("1234", "2121")).toBe(false);
    expect(matchesAleemPin("21210", "2121")).toBe(false);
    expect(matchesAleemPin("", "2121")).toBe(false);
  });
  it("keeps dashboard markup and PIN secrets out of the public document", () => {
    expect(documentHtml).not.toContain('id="adminDashboardModal"');
    expect(documentHtml).not.toContain("quickAdminLogin");
    expect(documentHtml).not.toMatch(/\b1234\b/);
    expect(documentHtml).not.toMatch(/\b2121\b/);
    expect(documentHtml).not.toMatch(/pin\s*===/i);
    expect(getAleemDashboardHtml()).toContain('id="adminDashboardModal"');
    expect(getAleemDashboardHtml()).toContain("lockAdminPanel()");
    expect(getAleemDashboardHtml()).not.toContain("على هذا الجهاز");
    expect(documentHtml).not.toContain("على هذا الجهاز");
  });
});