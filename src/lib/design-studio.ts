import { normalizePath } from "./code-project";

/** Shared, browser-safe rules of the AI design studio (/studio). No page templates live here. */
export type StudioFile = { path: string; content: string };
export type ParsedStudioOutput = { reply: string; title: string; files: (StudioFile & { complete: boolean })[] };

export const STUDIO_GENERATION_PAUSED = true;
export const STUDIO_PAUSED_MESSAGE = "التوليد المدفوع متوقف بطلب المالك. المحادثات والملفات والنسخ السابقة والمعاينة متاحة.";

export const STUDIO_BUCKET = "studio-files";
export const STUDIO_MAX_FILES = 12;
export const STUDIO_MAX_CHARS = 400_000;
export const STUDIO_MAX_UPLOAD_BYTES = 2 * 1024 * 1024 * 1024;
export const STUDIO_CHUNK_BYTES = 6 * 1024 * 1024;
export const STUDIO_VISION_MAX_BYTES = 20 * 1024 * 1024;
export const STUDIO_PDF_MAX_BYTES = 30 * 1024 * 1024;
export const STUDIO_ARCHIVE_READ_BYTES = 8 * 1024 * 1024;

const OUTPUT_FILE = /\.(html?|css|js|json|svg|txt|md)$/i;
const MARK = /^@@@(REPLY|TITLE|FILE|END)\b[ \t]*(.*)$/;

function stripFence(lines: string[]): string {
  const body = [...lines];
  while (body.length && (body[0] ?? "").trim() === "") body.shift();
  while (body.length && (body[body.length - 1] ?? "").trim() === "") body.pop();
  if (/^```/.test(body[0] ?? "") && /^```\s*$/.test(body[body.length - 1] ?? "") && body.length >= 2) return body.slice(1, -1).join("\n");
  return body.join("\n");
}

/** Reads the model's marked answer; works on a half-received answer too, so code can show while it is written. */
export function parseStudioOutput(raw: string): ParsedStudioOutput {
  const reply: string[] = [];
  const files: ParsedStudioOutput["files"] = [];
  let title = "";
  let mode: "reply" | "file" | "title" | "skip" = "reply";
  let path = "";
  let body: string[] = [];
  const close = (complete: boolean) => {
    if (mode !== "file") return;
    const clean = normalizePath(path);
    if (clean && OUTPUT_FILE.test(clean) && !files.some((file) => file.path === clean) && files.length < STUDIO_MAX_FILES)
      files.push({ path: clean, content: stripFence(body), complete });
    body = [];
  };
  for (const line of raw.replace(/\r\n?/g, "\n").split("\n")) {
    const mark = MARK.exec(line);
    if (!mark) {
      if (mode === "file") body.push(line);
      else if (mode === "reply") reply.push(line);
      else if (mode === "title" && line.trim()) { title = line.trim().slice(0, 80); mode = "skip"; }
      continue;
    }
    close(true);
    const [, kind, rest = ""] = mark;
    if (kind === "REPLY") { mode = "reply"; if (rest.trim()) reply.push(rest.trim()); }
    else if (kind === "TITLE") { title = rest.trim().slice(0, 80); mode = title ? "skip" : "title"; }
    else if (kind === "FILE") { mode = "file"; path = rest.trim().replace(/^path\s*=\s*/i, "").replace(/^["']|["']$/g, ""); }
    else mode = "skip";
  }
  close(false);
  return { reply: reply.join("\n").trim(), title, files };
}

/** A new version is the chosen base plus every file the model rewrote. */
export function mergeStudioFiles(base: StudioFile[], changed: StudioFile[]): StudioFile[] {
  const merged = base.map((file) => changed.find((next) => next.path === file.path) ?? file);
  for (const file of changed) if (!merged.some((item) => item.path === file.path)) merged.push(file);
  return merged.slice(0, STUDIO_MAX_FILES).map(({ path, content }) => ({ path, content }));
}

export function parseStudioFiles(value: unknown): StudioFile[] {
  if (!Array.isArray(value)) return [];
  const files: StudioFile[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const { path, content } = item as { path?: unknown; content?: unknown };
    const clean = typeof path === "string" ? normalizePath(path) : null;
    if (clean && typeof content === "string" && !files.some((file) => file.path === clean)) files.push({ path: clean, content });
  }
  return files.slice(0, STUDIO_MAX_FILES);
}

export type StudioFileKind = "image" | "pdf" | "archive" | "document" | "text" | "other";
const TEXT_EXT = /\.(txt|md|csv|json|html?|css|[cm]?js|jsx|tsx?|xml|svg|ya?ml|sql|py|php|java|kt|swift|dart|go|rs|rb|c|h|cpp|cs|sh|ini|toml|env\.example|vue|svelte|scss|less)$/i;
export const isStudioTextName = (name: string) => TEXT_EXT.test(name);

export function studioFileKind(name: string, mime: string): StudioFileKind {
  const lower = name.toLowerCase();
  if (/^image\/(jpeg|png|webp|gif)$/.test(mime) || /\.(jpe?g|png|webp|gif)$/.test(lower)) return "image";
  if (mime === "application/pdf" || lower.endsWith(".pdf")) return "pdf";
  if (lower.endsWith(".docx")) return "document";
  if (lower.endsWith(".zip")) return "archive";
  if (isStudioTextName(lower) || mime.startsWith("text/")) return "text";
  return "other";
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB"];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) { value /= 1024; unit += 1; }
  return `${value >= 100 ? Math.round(value) : value.toFixed(1)} ${units[unit] ?? "GB"}`;
}

/** Storage keys must be plain ASCII; the visitor's own file name stays in the database row. */
export function studioObjectPath(userId: string, id: string, name: string): string {
  const ext = /\.([a-z0-9]{1,8})$/i.exec(name)?.[1]?.toLowerCase();
  return `${userId}/${id}${ext ? `.${ext}` : ""}`;
}

/**
 * Lists a ZIP's entries from its last bytes only, so a multi-gigabyte archive is never loaded.
 * `tailOffset` is where `tail` starts inside the whole file. Returns null when the index is not inside the tail.
 */
export function listZipEntries(tail: Uint8Array, tailOffset: number, limit = 300): { name: string; size: number }[] | null {
  const view = new DataView(tail.buffer, tail.byteOffset, tail.byteLength);
  let eocd = -1;
  for (let i = tail.byteLength - 22; i >= 0; i -= 1) if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) return null;
  let at = view.getUint32(eocd + 16, true) - tailOffset;
  if (at < 0 || at > tail.byteLength) return null;
  const entries: { name: string; size: number }[] = [];
  const decoder = new TextDecoder();
  while (at + 46 <= tail.byteLength && entries.length < limit && view.getUint32(at, true) === 0x02014b50) {
    const size = view.getUint32(at + 24, true);
    const nameLength = view.getUint16(at + 28, true);
    const skip = view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
    if (at + 46 + nameLength > tail.byteLength) break;
    const name = decoder.decode(tail.subarray(at + 46, at + 46 + nameLength));
    if (!name.endsWith("/")) entries.push({ name, size });
    at += 46 + nameLength + skip;
  }
  return entries;
}
