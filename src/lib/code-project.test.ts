import { describe, expect, it } from "vitest";
import { addFile, addFolder, buildPreviewDocument, createHistory, defaultProject, normalizePath, parseProject, pushHistory, redoHistory, removePath, renamePath, undoHistory } from "./code-project";

describe("code project files", () => {
  it("rejects unsafe file names and keeps nested ones", () => {
    expect(normalizePath("../secret.js")).toBeNull();
    expect(normalizePath("  ")).toBeNull();
    expect(normalizePath("pages\\about.html")).toBe("pages/about.html");
  });

  it("creates parent folders and refuses duplicates", () => {
    const project = addFile(defaultProject(), "pages/about.html");
    expect(project.folders).toEqual(["pages"]);
    expect(() => addFile(project, "pages/about.html")).toThrow();
    expect(() => addFolder(project, "pages")).toThrow();
  });

  it("deleting or renaming a folder carries its files", () => {
    const project = addFile(addFile(defaultProject(), "css/a.css"), "css/deep/b.css");
    const renamed = renamePath(project, "css", "styles");
    expect(renamed.files.map((file) => file.path)).toContain("styles/deep/b.css");
    expect(renamed.folders).toEqual(["styles", "styles/deep"]);
    const removed = removePath(renamed, "styles");
    expect(removed.files.map((file) => file.path)).toEqual(["index.html", "style.css", "script.js"]);
    expect(removed.folders).toEqual([]);
  });

  it("drops invalid stored files", () => {
    const parsed = parseProject({ files: [{ path: "a.html", content: "x" }, { path: "../b", content: "y" }, { path: "c.js" }], folders: ["x", 4] });
    expect(parsed).toEqual({ files: [{ path: "a.html", content: "x" }], folders: ["x"] });
  });
});

describe("live preview document", () => {
  it("places linked project CSS and JS inside the page", () => {
    const project = {
      folders: ["assets"],
      files: [
        { path: "index.html", content: '<link rel="stylesheet" href="./assets/main.css"><link rel="icon" href="x.png"><script defer src="app.js"></script><script src="https://cdn.example/x.js"></script>' },
        { path: "assets/main.css", content: "body{color:red}" },
        { path: "app.js", content: 'document.title = "</script>";' },
      ],
    };
    const html = buildPreviewDocument(project, "index.html");
    expect(html).toContain("<style>\nbody{color:red}\n</style>");
    expect(html).toContain('<script defer>\ndocument.title = "<\\/script>";\n</script>');
    expect(html).toContain('<link rel="icon" href="x.png">');
    expect(html).toContain('<script src="https://cdn.example/x.js"></script>');
  });
});

describe("undo and redo", () => {
  it("restores earlier and later versions", () => {
    let history = pushHistory(pushHistory(createHistory("a"), "b"), "c");
    history = undoHistory(history);
    expect(history.present).toBe("b");
    history = undoHistory(undoHistory(history));
    expect(history.present).toBe("a");
    history = redoHistory(redoHistory(history));
    expect(history.present).toBe("c");
  });

  it("groups a typing burst into one step and clears redo after a new edit", () => {
    let history = pushHistory(createHistory("a"), "ab");
    history = pushHistory(history, "abc", true);
    expect(undoHistory(history).present).toBe("a");
    history = pushHistory(undoHistory(history), "z");
    expect(redoHistory(history).present).toBe("z");
  });
});
