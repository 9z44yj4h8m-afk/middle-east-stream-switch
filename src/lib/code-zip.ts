import JSZip from "jszip";
import { MAX_FILES, MAX_PROJECT_BYTES, addFile, addFolder, normalizePath, projectBytes, type CodeProject } from "./code-project";

export const MAX_ZIP_BYTES = 2_000_000;
export type ImportedCode = { project: CodeProject; skipped: number };
const TEXT_FILE = /\.(html?|css|[cm]?js|json|txt|md|svg|xml|csv)$/i;

/** Only bounded text projects, never dependencies, repository data or secret files. */
export async function importCodeZip(bytes: ArrayBuffer | Uint8Array): Promise<ImportedCode> {
  if (bytes.byteLength > MAX_ZIP_BYTES) throw new Error("حجم ZIP يجب ألا يتجاوز 2 ميجابايت.");
  let zip: JSZip;
  try { zip = await JSZip.loadAsync(bytes); }
  catch { throw new Error("تعذر فتح ZIP. اختر ملفًا سليمًا وغير محمي بكلمة مرور."); }
  const entries = Object.values(zip.files);
  if (entries.length > 200) throw new Error("يحتوي ZIP على عناصر كثيرة. ارفع ملفات الموقع فقط دون المكتبات.");
  let project: CodeProject = { files: [], folders: [] };
  let skipped = 0;
  for (const entry of entries) {
    const raw = entry.unsafeOriginalName ?? entry.name;
    if (/^(\/|[a-z]:)/i.test(raw) || !normalizePath(raw)) throw new Error("يحتوي ZIP على مسار ملف غير صالح.");
    const parts = raw.replace(/\\/g, "/").split("/");
    if (parts.some((part) => part.startsWith(".") || ["node_modules", "__MACOSX"].includes(part)) || /^(secrets|credentials)(\.|$)/i.test(parts[parts.length - 1] ?? "")) {
      if (!entry.dir) skipped += 1;
      continue;
    }
    if (entry.dir) continue;
    if (!TEXT_FILE.test(entry.name)) { skipped += 1; continue; }
    // JSZip's central-directory size is checked before decompression to bound memory.
    const metadata = entry as unknown as { _data?: { uncompressedSize?: number } };
    const size = metadata._data?.uncompressedSize;
    if (typeof size !== "number" || size < 0 || size > MAX_PROJECT_BYTES - projectBytes(project)) throw new Error("حجم ملفات المشروع بعد فك الضغط يجب ألا يتجاوز 500 كيلوبايت.");
    const data = await entry.async("uint8array");
    let content: string;
    try { content = new TextDecoder("utf-8", { fatal: true }).decode(data); }
    catch { skipped += 1; continue; }
    if (content.includes("\0")) { skipped += 1; continue; }
    if (project.files.length >= MAX_FILES) throw new Error("المشروع يدعم حتى 60 ملفًا نصيًا.");
    project = addFile(project, entry.name, content);
    if (projectBytes(project) > MAX_PROJECT_BYTES) throw new Error("حجم ملفات المشروع بعد فك الضغط يجب ألا يتجاوز 500 كيلوبايت.");
  }
  if (!project.files.length) throw new Error("لا يحتوي ZIP على ملفات موقع نصية مدعومة.");
  const wrapper = project.files[0]?.path.split("/")[0];
  const stripped = !!wrapper && project.files.every((file) => file.path.startsWith(`${wrapper}/`));
  if (wrapper && stripped) {
    project = { files: project.files.map((file) => ({ ...file, path: file.path.slice(wrapper.length + 1) })), folders: project.folders.filter((folder) => folder !== wrapper).map((folder) => folder.slice(wrapper.length + 1)) };
  }
  for (const entry of entries.filter((entry) => entry.dir)) {
    const path = normalizePath(entry.name);
    if (!path || path.split("/").some((part) => part.startsWith(".") || ["node_modules", "__MACOSX"].includes(part))) continue;
    if (stripped && wrapper && !path.startsWith(`${wrapper}/`)) continue;
    const clean = stripped && wrapper ? path.slice(wrapper.length + 1) : path;
    if (project.folders.includes(clean) || project.files.some((file) => file.path === clean)) continue;
    project = addFolder(project, clean);
  }
  return { project, skipped };
}