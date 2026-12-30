// Pure model for the /paint design board: the page, its drawn items and the edits made to them.
export const paintKinds = ["rect", "frame", "ellipse", "triangle", "star", "line", "arrow", "heading", "text", "header", "button", "pen"] as const;
export type PaintKind = (typeof paintKinds)[number];
export type PaintPageId = "desktop" | "mobile";
export type PaintItem = {
  id: string;
  kind: PaintKind;
  x: number;
  y: number;
  w: number;
  h: number;
  fill: string;
  stroke: string;
  strokeWidth: number;
  text: string;
  fontSize: number;
  /** Pen strokes: flat x,y pairs, each 0..1 inside the item's box. */
  pts: number[];
};
export type PaintDoc = { page: PaintPageId; bg: string; items: PaintItem[] };

export const paintPages: Record<PaintPageId, { w: number; h: number }> = {
  desktop: { w: 1280, h: 800 },
  mobile: { w: 390, h: 844 },
};
export const paintColors = ["#ffffff", "#111111", "#6b7280", "#d4af37", "#b91c1c", "#ea580c", "#16a34a", "#0891b2", "#2563eb", "#7c3aed", "#db2777"];
export const emptyPaintDoc: PaintDoc = { page: "desktop", bg: "#ffffff", items: [] };

const textKinds: readonly PaintKind[] = ["heading", "text"];
const lineKinds: readonly PaintKind[] = ["line", "arrow"];
export const isTextKind = (kind: PaintKind) => textKinds.includes(kind);
export const isLineKind = (kind: PaintKind) => lineKinds.includes(kind);
export const hasText = (kind: PaintKind) => kind === "heading" || kind === "text" || kind === "header" || kind === "button" || kind === "frame";
/** Kinds placed with one tap rather than dragged out. */
export const isPlacedKind = (kind: PaintKind) => kind === "heading" || kind === "text" || kind === "header" || kind === "button";

export const textWidth = (text: string, fontSize: number) => Math.max(40, Math.round(text.length * fontSize * 0.58));
const fitText = (item: PaintItem): PaintItem => ({ ...item, w: textWidth(item.text, item.fontSize), h: Math.round(item.fontSize * 1.4) });

export function createPaintItem(kind: PaintKind, x: number, y: number, page: PaintPageId, id: string): PaintItem {
  const size = paintPages[page];
  const base: PaintItem = { id, kind, x, y, w: 0, h: 0, fill: "#d4af37", stroke: "#111111", strokeWidth: 2, text: "", fontSize: 18, pts: [] };
  switch (kind) {
    case "heading": return fitText({ ...base, text: "عنوان رئيسي", fontSize: page === "mobile" ? 30 : 44, fill: "#111111", strokeWidth: 0 });
    case "text": return fitText({ ...base, text: "اكتب النص هنا", fontSize: 18, fill: "#111111", strokeWidth: 0 });
    case "header": return { ...base, x: 0, y: 0, w: size.w, h: page === "mobile" ? 60 : 72, fill: "#111111", stroke: "#d4af37", strokeWidth: 0, text: "اسم الموقع، الرئيسية، الخدمات، تواصل معنا", fontSize: page === "mobile" ? 14 : 18 };
    case "button": return { ...base, w: 170, h: 52, strokeWidth: 0, text: "اضغط هنا", fontSize: 18 };
    case "frame": return { ...base, fill: "none", text: "إطار", fontSize: 14 };
    case "line": case "arrow": case "pen": return { ...base, fill: "none", strokeWidth: 4 };
    default: return base;
  }
}

/** Gives a just-drawn item its final box: a tap gets a default size and dragged boxes read left-to-right. */
export function finishPaintItem(item: PaintItem): PaintItem {
  if (isLineKind(item.kind)) return Math.hypot(item.w, item.h) < 8 ? { ...item, w: 160, h: 0 } : item;
  if (Math.abs(item.w) < 8 && Math.abs(item.h) < 8) return { ...item, w: 160, h: 110 };
  return { ...item, x: Math.min(item.x, item.x + item.w), y: Math.min(item.y, item.y + item.h), w: Math.max(8, Math.abs(item.w)), h: Math.max(8, Math.abs(item.h)) };
}

/** Turns raw pen points (page coordinates) into an item whose points are relative to its own box. */
export function penItem(base: PaintItem, raw: number[]): PaintItem | null {
  if (raw.length < 4) return null;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (let i = 0; i + 1 < raw.length; i += 2) {
    const px = raw[i] ?? 0, py = raw[i + 1] ?? 0;
    minX = Math.min(minX, px); maxX = Math.max(maxX, px); minY = Math.min(minY, py); maxY = Math.max(maxY, py);
  }
  const w = Math.max(1, maxX - minX), h = Math.max(1, maxY - minY);
  const pts = raw.map((value, index) => Number(((value - (index % 2 === 0 ? minX : minY)) / (index % 2 === 0 ? w : h)).toFixed(4)));
  return { ...base, x: minX, y: minY, w, h, pts };
}

export function resizePaintItem(item: PaintItem, w: number, h: number): PaintItem {
  if (isLineKind(item.kind)) return { ...item, w, h };
  if (isTextKind(item.kind)) return fitText({ ...item, fontSize: Math.min(200, Math.max(10, Math.round(h / 1.4))) });
  return { ...item, w: Math.max(8, w), h: Math.max(8, h) };
}

export function editPaintItem(item: PaintItem, patch: Partial<Pick<PaintItem, "fill" | "stroke" | "strokeWidth" | "text" | "fontSize">>): PaintItem {
  const next = { ...item, ...patch };
  return isTextKind(next.kind) ? fitText(next) : next;
}

/** The box around an item, with lines read from their top-left corner. */
export function paintBox(item: PaintItem) {
  return { x: Math.min(item.x, item.x + item.w), y: Math.min(item.y, item.y + item.h), w: Math.abs(item.w), h: Math.abs(item.h) };
}

export function starPoints(x: number, y: number, w: number, h: number) {
  const out: string[] = [];
  for (let i = 0; i < 10; i += 1) {
    const radius = i % 2 === 0 ? 0.5 : 0.21;
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    out.push(`${(x + w / 2 + Math.cos(angle) * radius * w).toFixed(1)},${(y + h / 2 + Math.sin(angle) * radius * h).toFixed(1)}`);
  }
  return out.join(" ");
}

export function arrowHead(item: PaintItem) {
  const endX = item.x + item.w, endY = item.y + item.h;
  const angle = Math.atan2(item.h, item.w);
  const size = 8 + item.strokeWidth * 2.5;
  const point = (turn: number) => `${(endX - Math.cos(angle + turn) * size).toFixed(1)},${(endY - Math.sin(angle + turn) * size).toFixed(1)}`;
  return `${endX.toFixed(1)},${endY.toFixed(1)} ${point(0.45)} ${point(-0.45)}`;
}

export function penPoints(item: PaintItem) {
  const out: string[] = [];
  for (let i = 0; i + 1 < item.pts.length; i += 2) out.push(`${(item.x + (item.pts[i] ?? 0) * item.w).toFixed(1)},${(item.y + (item.pts[i + 1] ?? 0) * item.h).toFixed(1)}`);
  return out.join(" ");
}

const colorPattern = /^#[0-9a-f]{6}$/i;
const num = (value: unknown, fallback: number, min: number, max: number) => typeof value === "number" && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;

/** Reads a saved drawing back, dropping anything that is not a valid item. */
export function normalizePaintDoc(value: unknown): PaintDoc {
  if (!value || typeof value !== "object") return emptyPaintDoc;
  const source = value as Record<string, unknown>;
  const page: PaintPageId = source["page"] === "mobile" ? "mobile" : "desktop";
  const bg = typeof source["bg"] === "string" && colorPattern.test(source["bg"]) ? source["bg"] : "#ffffff";
  const color = (input: unknown, fallback: string) => typeof input === "string" && (input === "none" || colorPattern.test(input)) ? input : fallback;
  const items: PaintItem[] = [];
  for (const raw of Array.isArray(source["items"]) ? source["items"].slice(0, 400) : []) {
    if (!raw || typeof raw !== "object") continue;
    const entry = raw as Record<string, unknown>;
    const kind = paintKinds.find((name) => name === entry["kind"]);
    if (!kind || typeof entry["id"] !== "string") continue;
    items.push({
      id: entry["id"].slice(0, 40), kind,
      x: num(entry["x"], 0, -4000, 4000), y: num(entry["y"], 0, -4000, 4000), w: num(entry["w"], 100, -4000, 4000), h: num(entry["h"], 100, -4000, 4000),
      fill: color(entry["fill"], "#d4af37"), stroke: color(entry["stroke"], "#111111"), strokeWidth: num(entry["strokeWidth"], 2, 0, 40),
      text: typeof entry["text"] === "string" ? entry["text"].slice(0, 300) : "", fontSize: num(entry["fontSize"], 18, 10, 200),
      pts: Array.isArray(entry["pts"]) ? entry["pts"].slice(0, 6000).filter((point): point is number => typeof point === "number" && Number.isFinite(point)) : [],
    });
  }
  return { page, bg, items };
}
