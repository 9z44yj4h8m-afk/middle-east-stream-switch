import { describe, expect, it } from "vitest";
import { blockLines, createImageItem, createTextBlockItem, isEditableFile, normalizePaintDoc } from "@/lib/paint-board";

const picture = "data:image/png;base64,iVBORw0KGgo=";

describe("paint board attachments", () => {
  it("keeps attached pictures, files and code when a saved drawing is reopened", () => {
    const items = [
      createImageItem(picture, 2000, 1000, "desktop", "a", 0),
      createTextBlockItem("file", "index.html", "<h1>hi</h1>", "desktop", "b", 1),
      createTextBlockItem("code", "كود", "const a = 1;", "desktop", "c", 2),
    ];
    const doc = normalizePaintDoc(JSON.parse(JSON.stringify({ page: "desktop", bg: "#ffffff", items })));
    expect(doc.items).toEqual(items);
    expect(items[0]?.w).toBe(768);
    expect(items[0]?.h).toBe(384);
  });

  it("drops a saved picture whose source is not an embedded image", () => {
    const base = createImageItem(picture, 100, 100, "desktop", "a", 0);
    for (const src of ["https://example.com/a.png", "javascript:alert(1)", "data:text/html;base64,PGI+", "data:image/svg+xml;base64,PHN2Zz4="]) {
      expect(normalizePaintDoc({ items: [{ ...base, src }] }).items).toEqual([]);
    }
  });

  it("shows only the lines of a block that fit its box", () => {
    const item = { ...createTextBlockItem("code", "كود", "one\n\ttwo\n" + "x".repeat(500) + "\nfour", "desktop", "c", 0), w: 200, h: 100, fontSize: 14 };
    const lines = blockLines(item);
    expect(lines.slice(0, 2)).toEqual(["one", "  two"]);
    expect(lines).toHaveLength(2);
  });

  it("treats text and code files as editable and other files as cards", () => {
    expect(isEditableFile("page.html", "")).toBe(true);
    expect(isEditableFile("notes", "text/plain")).toBe(true);
    expect(isEditableFile("report.pdf", "application/pdf")).toBe(false);
  });
});
