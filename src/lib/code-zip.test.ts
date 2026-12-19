import { describe, expect, it } from "vitest";
import JSZip from "jszip";
import { importCodeZip, MAX_ZIP_BYTES } from "./code-zip";

describe("ZIP project import", () => {
  it("opens HTML, CSS and JS from a wrapper with nested folders", async () => {
    const zip = new JSZip().file("site/index.html", '<link rel="stylesheet" href="css/main.css"><h1>ZIP</h1>').file("site/css/main.css", "body{color:red}").file("site/app.js", "document.title='ZIP'");
    const result = await importCodeZip(await zip.generateAsync({ type: "uint8array" }));
    expect(result.project.files.map((file) => file.path)).toEqual(["index.html", "css/main.css", "app.js"]);
    expect(result.project.folders).toEqual(["css"]);
  });
  it("excludes secrets, repository data, dependencies and binary media", async () => {
    const zip = new JSZip().file("index.html", "ok").file(".git/config", "private").file(".env", "private").file("node_modules/a.js", "x").file("photo.png", "binary").file("credentials.json", "private");
    const result = await importCodeZip(await zip.generateAsync({ type: "uint8array" }));
    expect(result.project.files).toEqual([{ path: "index.html", content: "ok" }]);
    expect(result.skipped).toBe(5);
  });
  it("rejects invalid and traversal archives", async () => {
    await expect(importCodeZip(new Uint8Array([1, 2, 3]))).rejects.toThrow("تعذر فتح ZIP");
    const zip = new JSZip().file("../index.html", "bad");
    await expect(importCodeZip(await zip.generateAsync({ type: "uint8array" }))).rejects.toThrow("مسار");
  });
  it("rejects compressed bombs and too many text files", async () => {
    const zip = new JSZip().file("index.html", "a".repeat(500_001));
    await expect(importCodeZip(await zip.generateAsync({ type: "uint8array", compression: "DEFLATE" }))).rejects.toThrow("500");
    const many = new JSZip();
    for (let i = 0; i < 61; i++) many.file(`${i}.js`, "x");
    await expect(importCodeZip(await many.generateAsync({ type: "uint8array" }))).rejects.toThrow("60");
    await expect(importCodeZip(new Uint8Array(MAX_ZIP_BYTES + 1))).rejects.toThrow("2 ميجابايت");
  });
});