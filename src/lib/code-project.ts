export type CodeFile = { path: string; content: string };
export type CodeProject = { files: CodeFile[]; folders: string[] };
export type CodeLanguage = "html" | "css" | "javascript" | "text";

export const MAX_PROJECT_BYTES = 500_000;
export const MAX_FILES = 60;

const SEGMENT = /^[\w\u0600-\u06FF.\- ]{1,60}$/;

export function normalizePath(input: string): string | null {
  const parts = input.trim().replace(/\\/g, "/").split("/").map((part) => part.trim()).filter((part) => part !== "");
  if (parts.length === 0 || parts.length > 6) return null;
  for (const part of parts) if (part === "." || part === ".." || !SEGMENT.test(part)) return null;
  return parts.join("/");
}

export function languageOf(path: string): CodeLanguage {
  const ext = path.toLowerCase().split(".").pop() ?? "";
  if (ext === "html" || ext === "htm") return "html";
  if (ext === "css") return "css";
  if (ext === "js" || ext === "mjs") return "javascript";
  return "text";
}

export function projectBytes(project: CodeProject): number {
  return project.files.reduce((sum, file) => sum + new TextEncoder().encode(file.content).length + file.path.length, 0);
}

function parentFolders(path: string): string[] {
  const parts = path.split("/").slice(0, -1);
  return parts.map((_, index) => parts.slice(0, index + 1).join("/"));
}

function withFolders(folders: string[], extra: string[]): string[] {
  return [...new Set([...folders, ...extra])].sort();
}

function taken(project: CodeProject, path: string): boolean {
  return project.files.some((file) => file.path === path) || project.folders.includes(path);
}

export function addFile(project: CodeProject, rawPath: string, content = ""): CodeProject {
  const path = normalizePath(rawPath);
  if (!path) throw new Error("اسم الملف غير صالح.");
  if (taken(project, path)) throw new Error("يوجد ملف أو مجلد بهذا الاسم.");
  if (project.files.length >= MAX_FILES) throw new Error("وصلت إلى الحد الأقصى لعدد الملفات.");
  return { files: [...project.files, { path, content }], folders: withFolders(project.folders, parentFolders(path)) };
}

export function addFolder(project: CodeProject, rawPath: string): CodeProject {
  const path = normalizePath(rawPath);
  if (!path) throw new Error("اسم المجلد غير صالح.");
  if (taken(project, path)) throw new Error("يوجد ملف أو مجلد بهذا الاسم.");
  return { files: project.files, folders: withFolders(project.folders, [...parentFolders(path), path]) };
}

export function updateFile(project: CodeProject, path: string, content: string): CodeProject {
  return { ...project, files: project.files.map((file) => (file.path === path ? { path, content } : file)) };
}

export function removePath(project: CodeProject, path: string): CodeProject {
  const inside = (candidate: string) => candidate === path || candidate.startsWith(`${path}/`);
  return { files: project.files.filter((file) => !inside(file.path)), folders: project.folders.filter((folder) => !inside(folder)) };
}

export function renamePath(project: CodeProject, from: string, rawTo: string): CodeProject {
  const to = normalizePath(rawTo);
  if (!to) throw new Error("الاسم الجديد غير صالح.");
  if (to === from) return project;
  if (to.startsWith(`${from}/`)) throw new Error("لا يمكن نقل المجلد إلى داخله.");
  if (taken(project, to)) throw new Error("يوجد ملف أو مجلد بهذا الاسم.");
  const move = (candidate: string) => (candidate === from ? to : candidate.startsWith(`${from}/`) ? `${to}${candidate.slice(from.length)}` : candidate);
  return {
    files: project.files.map((file) => ({ path: move(file.path), content: file.content })),
    folders: withFolders(project.folders.map(move), parentFolders(to)),
  };
}

/** Folders first within each level, children directly under their folder. */
export function projectTree(project: CodeProject): { path: string; name: string; depth: number; kind: "file" | "folder" }[] {
  const key = (path: string) => path.replaceAll("/", "\u0001");
  return [
    ...project.folders.map((path) => ({ path, kind: "folder" as const })),
    ...project.files.map((file) => ({ path: file.path, kind: "file" as const })),
  ]
    .sort((a, b) => (key(a.path) < key(b.path) ? -1 : key(a.path) > key(b.path) ? 1 : 0))
    .map((entry) => ({ ...entry, name: entry.path.split("/").pop() ?? entry.path, depth: entry.path.split("/").length - 1 }));
}

export function findEntry(project: CodeProject, preferred?: string): string | null {
  const pages = project.files.filter((file) => languageOf(file.path) === "html").map((file) => file.path);
  if (preferred && pages.includes(preferred)) return preferred;
  if (pages.includes("index.html")) return "index.html";
  return pages[0] ?? null;
}

function resolveReference(from: string, reference: string): string | null {
  if (/^([a-z][a-z0-9+.-]*:|\/\/|#)/i.test(reference)) return null;
  const clean = reference.split(/[?#]/)[0] ?? "";
  const base = clean.startsWith("/") ? [] : from.split("/").slice(0, -1);
  for (const segment of clean.split("/")) {
    if (segment === "" || segment === ".") continue;
    if (segment === "..") base.pop();
    else base.push(segment);
  }
  return base.join("/");
}

function attribute(tag: string, name: string): string | null {
  const match = new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i").exec(tag);
  return match ? (match[1] ?? match[2] ?? match[3] ?? null) : null;
}

/** One self-contained page: the project's linked CSS and JS files are placed inside the HTML. */
export function buildPreviewDocument(project: CodeProject, entryPath: string | null): string {
  const entry = project.files.find((file) => file.path === entryPath);
  if (!entry) return '<!doctype html><meta charset="utf-8"><body style="font-family:sans-serif;padding:24px;text-align:center">لا يوجد ملف HTML لعرضه.</body>';
  const lookup = (reference: string | null) => {
    const path = reference ? resolveReference(entry.path, reference) : null;
    return path ? project.files.find((file) => file.path === path) : undefined;
  };
  return entry.content
    .replace(/<link\b[^>]*>/gi, (tag) => {
      if (!/\brel\s*=\s*["']?stylesheet/i.test(tag)) return tag;
      const file = lookup(attribute(tag, "href"));
      return file ? `<style>\n${file.content.replace(/<\/style/gi, "<\\/style")}\n</style>` : tag;
    })
    .replace(/<script\b([^>]*)>\s*<\/script>/gi, (tag, attrs: string) => {
      const file = lookup(attribute(attrs, "src"));
      if (!file) return tag;
      const rest = attrs.replace(/\bsrc\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/i, "").trim();
      return `<script${rest ? ` ${rest}` : ""}>\n${file.content.replace(/<\/script/gi, "<\\/script")}\n</script>`;
    });
}

export function parseProject(value: unknown): CodeProject | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as { files?: unknown; folders?: unknown };
  if (!Array.isArray(raw.files)) return null;
  const files: CodeFile[] = [];
  for (const item of raw.files.slice(0, MAX_FILES)) {
    if (!item || typeof item !== "object") continue;
    const { path, content } = item as { path?: unknown; content?: unknown };
    const clean = typeof path === "string" ? normalizePath(path) : null;
    if (clean && typeof content === "string" && !files.some((file) => file.path === clean)) files.push({ path: clean, content });
  }
  const folders = Array.isArray(raw.folders)
    ? raw.folders.flatMap((folder) => {
        const clean = typeof folder === "string" ? normalizePath(folder) : null;
        return clean && !files.some((file) => file.path === clean) ? [clean] : [];
      })
    : [];
  return { files, folders: withFolders(folders, files.flatMap((file) => parentFolders(file.path))) };
}

export function createSlug(random: (size: number) => Uint8Array = (size) => crypto.getRandomValues(new Uint8Array(size))): string {
  const alphabet = "abcdefghijklmnopqrstuvwxyz0123456789";
  return [...random(12)].map((byte) => alphabet[byte % alphabet.length] ?? "a").join("");
}

export function defaultProject(): CodeProject {
  return {
    folders: [],
    files: [
      {
        path: "index.html",
        content: `<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>مشروعي</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <main class="card">
    <h1>مرحبًا 👋</h1>
    <p>اكتب الكود وشاهد النتيجة مباشرة.</p>
    <button id="btn">اضغط هنا</button>
    <p id="out"></p>
  </main>
  <script src="script.js"></script>
</body>
</html>
`,
      },
      {
        path: "style.css",
        content: `body {
  margin: 0;
  min-height: 100vh;
  display: grid;
  place-items: center;
  font-family: system-ui, sans-serif;
  background: #12060c;
  color: #f4edf0;
}

.card {
  padding: 32px;
  border-radius: 20px;
  border: 1px solid #713047;
  background: #1d0b15;
  text-align: center;
}

button {
  padding: 12px 24px;
  border: 0;
  border-radius: 12px;
  background: #e51d4d;
  color: #fff;
  font-size: 16px;
  cursor: pointer;
  transition: transform 0.2s;
}

button:hover {
  transform: scale(1.06);
}
`,
      },
      {
        path: "script.js",
        content: `let count = 0;
const out = document.getElementById("out");

document.getElementById("btn").addEventListener("click", () => {
  count += 1;
  out.textContent = "عدد الضغطات: " + count;
});
`,
      },
    ],
  };
}

export type History<T> = { past: T[]; present: T; future: T[] };

export function createHistory<T>(present: T): History<T> {
  return { past: [], present, future: [] };
}

/** `merge` keeps one undo step for a burst of typing instead of one per letter. */
export function pushHistory<T>(history: History<T>, next: T, merge = false, limit = 100): History<T> {
  if (next === history.present) return history;
  if (merge) return { past: history.past, present: next, future: [] };
  return { past: [...history.past, history.present].slice(-limit), present: next, future: [] };
}

export function undoHistory<T>(history: History<T>): History<T> {
  const previous = history.past[history.past.length - 1];
  if (previous === undefined) return history;
  return { past: history.past.slice(0, -1), present: previous, future: [history.present, ...history.future] };
}

export function redoHistory<T>(history: History<T>): History<T> {
  const next = history.future[0];
  if (next === undefined) return history;
  return { past: [...history.past, history.present], present: next, future: history.future.slice(1) };
}
