import JSZip from "jszip";
import { describe, expect, it } from "vitest";
import { listZipEntries, mergeStudioFiles, parseStudioOutput, studioFileKind, studioObjectPath } from "@/lib/design-studio";

describe("design studio answer", () => {
  it("reads the reply, title and complete files from a marked answer", () => {
    const out = parseStudioOutput("@@@REPLY\nصممت الصفحة.\n@@@TITLE\nصفحة مطعم\n@@@FILE index.html\n<h1>مرحبا</h1>\n@@@END\n@@@FILE style.css\n```css\nh1{color:red}\n```\n@@@END\n");
    expect(out.reply).toBe("صممت الصفحة.");
    expect(out.title).toBe("صفحة مطعم");
    expect(out.files).toEqual([
      { path: "index.html", content: "<h1>مرحبا</h1>", complete: true },
      { path: "style.css", content: "h1{color:red}", complete: true },
    ]);
  });

  it("marks a file still being written as incomplete and rejects unsafe paths", () => {
    const out = parseStudioOutput("@@@REPLY\nجارٍ\n@@@FILE ../secret.html\nx\n@@@END\n@@@FILE app.exe\nx\n@@@END\n@@@FILE index.html\n<p>نصف");
    expect(out.files).toEqual([{ path: "index.html", content: "<p>نصف", complete: false }]);
  });

  it("treats an answer without markers as a plain reply with no files", () => {
    expect(parseStudioOutput("مرحبا بك")).toEqual({ reply: "مرحبا بك", title: "", files: [] });
  });

  it("builds a new version from the base plus rewritten files", () => {
    const merged = mergeStudioFiles(
      [{ path: "index.html", content: "old" }, { path: "style.css", content: "keep" }],
      [{ path: "index.html", content: "new" }, { path: "script.js", content: "js" }],
    );
    expect(merged).toEqual([{ path: "index.html", content: "new" }, { path: "style.css", content: "keep" }, { path: "script.js", content: "js" }]);
  });
});

describe("design studio uploads", () => {
  it("lists a ZIP from its tail without the file contents", async () => {
    const zip = new JSZip();
    zip.file("site/index.html", "<h1>x</h1>".repeat(5000));
    zip.file("site/صورة.txt", "abc");
    const bytes = await zip.generateAsync({ type: "uint8array", compression: "STORE" });
    const tail = bytes.subarray(bytes.byteLength - 400);
    expect(listZipEntries(tail, bytes.byteLength - 400)).toEqual([{ name: "site/index.html", size: 50000 }, { name: "site/صورة.txt", size: 3 }]);
    expect(listZipEntries(bytes.subarray(bytes.byteLength - 30), bytes.byteLength - 30)).toBeNull();
  });

  it("classifies files and keeps storage keys ASCII inside the member's folder", () => {
    expect(studioFileKind("لقطة.PNG", "")).toBe("image");
    expect(studioFileKind("a.pdf", "application/pdf")).toBe("pdf");
    expect(studioFileKind("a.docx", "")).toBe("document");
    expect(studioFileKind("a.zip", "application/zip")).toBe("archive");
    expect(studioFileKind("a.tsx", "")).toBe("text");
    expect(studioFileKind("a.psd", "")).toBe("other");
    expect(studioObjectPath("u1", "f1", "تصميم نهائي.PNG")).toBe("u1/f1.png");
  });
});
