import { describe, expect, it } from "vitest";
import documentHtml from "@/features/aleem1/document.html?raw";
import { parseAleem1Lead, parseAleem1Pin, parseAleem1State } from "@/features/aleem1/storage";

const valid = {
  adminPin: "9999",
  leads: [{ name: "زائر", phone: "0500000000" }],
  luxuryStyle: { palette: "diamond-ice", tickerText: "عرض جديد" },
  typographyExt: { fontFamily: "Tajawal", fontSizePx: 18 },
  sections: [{ id: "sec-1", titleAr: "أراضٍ", titleEn: "Plots", visible: true }],
  plots: [{ id: "p1", title: "أرض", block: "الرياض", area: 500, totalPrice: 1000, status: "available", image: "https://example.com/a.jpg" }],
};

describe("aleem1 shared site state", () => {
  it("saves the owner's edits but never the PIN or visitors' contact requests", () => {
    const saved = parseAleem1State(JSON.stringify(valid));
    expect(saved).not.toBeNull();
    expect(saved).not.toHaveProperty("adminPin");
    expect(saved).not.toHaveProperty("leads");
    expect((saved?.["luxuryStyle"] as Record<string, unknown>)["tickerText"]).toBe("عرض جديد");
    expect((saved?.["typographyExt"] as Record<string, unknown>)["fontFamily"]).toBe("Tajawal");
  });
  it("rejects values that could inject code into the page", () => {
    expect(parseAleem1State(JSON.stringify({ ...valid, sections: [{ id: "x');alert(1)//", titleAr: "a" }] }))).toBeNull();
    expect(parseAleem1State(JSON.stringify({ ...valid, plots: [{ id: "p1", image: "javascript:alert(1)" }] }))).toBeNull();
    expect(parseAleem1State(JSON.stringify({ ...valid, typographyExt: { fontFamily: "x'; color:red" } }))).toBeNull();
    expect(parseAleem1State("not json")).toBeNull();
  });
  it("accepts a contact request only with a name and a phone number", () => {
    expect(parseAleem1Lead({ name: "أحمد", phone: "0557073007", interest: "أرض سكنية" })).toMatchObject({ name: "أحمد", phone: "0557073007" });
    expect(parseAleem1Lead({ name: "", phone: "0557073007" })).toBeNull();
    expect(parseAleem1Lead({ name: "أحمد", phone: "abc" })).toBeNull();
  });
  it("requires a panel PIN of 4 to 12 characters", () => {
    expect(parseAleem1Pin("123")).toBeNull();
    expect(parseAleem1Pin("4821")).toBe("4821");
    expect(parseAleem1Pin("1234567890123")).toBeNull();
  });
  it("ships the page without a built-in PIN, browser-only saving or outside scripts", () => {
    expect(documentHtml).not.toContain("'1234'");
    expect(documentHtml).not.toContain("localStorage");
    expect(documentHtml).not.toContain("<script src=");
  });
});
