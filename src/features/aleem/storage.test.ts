import { describe, expect, it } from "vitest";
import documentHtml from "./document.html?raw";
import { getAleemDashboardHtml, matchesAleemPin } from "./panel.server";
import { encodeAleemState, isAleemLock, parseAleemBooking, parseAleemState, readAleemBooking, readAleemSave, readAleemSaveRequest, readAleemUnlock } from "./storage";

describe("isolated Aleem state bridge", () => {
  const valid = {
    brand: { companyAr: "عليم" },
    plots: [{ id: "1", image: "https://example.com/a.jpg", blueprint: "data:image/jpeg;base64,abc" }],
    ads: [{ id: "a", image: "https://example.com/ad.jpg" }],
    slides: [{ url: "https://example.com/s.jpg", caption: "" }],
    services: [{ title: "البيع", icon: "fa-house-chimney" }],
    palette: "royal-dark",
    viewMode: "table",
  };
  it("accepts only the page-specific state message", () => {
    const value = JSON.stringify(valid);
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
    const bad = (patch: Record<string, unknown>) => parseAleemState(JSON.stringify({ ...valid, ...patch }));
    expect(bad({ plots: [{ id: "1", image: "javascript:alert(1)" }] })).toBeNull();
    expect(bad({ slides: [{ url: "javascript:alert(1)" }] })).toBeNull();
    expect(bad({ services: [{ title: "x", icon: 'fa-x" onload="alert(1)' }] })).toBeNull();
    expect(bad({ palette: "unknown" })).toBeNull();
    expect(bad({ customPrimary: "red;background:url(x)" })).toBeNull();
    expect(parseAleemState(JSON.stringify({ plots: [], texts: { companyName: "عليم" } }))).toBeNull();
    expect(parseAleemState(JSON.stringify(valid))).not.toBeNull();
  });
  it("never keeps booking requests inside the public site state", () => {
    const parsed = parseAleemState(JSON.stringify({ ...valid, bookings: [{ name: "عميل", phone: "0500000000" }] }));
    expect(parsed).not.toBeNull();
    expect(parsed).not.toHaveProperty("bookings");
  });
  it("accepts a visitor booking only with a name and a phone number", () => {
    const booking = { name: " أحمد ", phone: "0554265116", plotTitle: "قطعة رقم 287", price: "990,000 ريال" };
    expect(readAleemBooking({ type: "aleem:booking", booking })).toEqual({ ...booking, name: "أحمد" });
    expect(parseAleemBooking({ ...booking, name: "" })).toBeNull();
    expect(parseAleemBooking({ ...booking, phone: "abc" })).toBeNull();
    expect(parseAleemBooking({ ...booking, name: "x".repeat(81) })).toBeNull();
    expect(parseAleemBooking({ ...booking, name: "<img src=x onerror=alert(1)>" })?.name).not.toMatch(/[<>]/);
    expect(readAleemBooking({ type: "other", booking })).toBeNull();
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
    expect(documentHtml).not.toContain('id="adminModal"');
    expect(documentHtml).not.toContain("localStorage");
    expect(documentHtml).not.toContain("cdn.tailwindcss.com");
    expect(documentHtml).not.toContain("quickAdminLogin");
    expect(documentHtml).not.toMatch(/\b1234\b/);
    expect(documentHtml).not.toMatch(/\b2121\b/);
    expect(documentHtml).not.toMatch(/pin\s*===/i);
    expect(getAleemDashboardHtml()).toContain('id="adminModal"');
    expect(getAleemDashboardHtml()).toContain("lockAdminPanel()");
    expect(getAleemDashboardHtml()).not.toContain("على هذا الجهاز");
    expect(documentHtml).not.toContain("على هذا الجهاز");
  });
});