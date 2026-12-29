/** Browser-safe validation for the /aleem1 page: the public site state and visitor contact requests. */
export const ALEEM1_ROW_ID = "main";
export const ALEEM1_MAX_STATE_LENGTH = 400_000;

const PALETTES = ["gold-royal", "rose-gold-shine", "champagne-gold", "diamond-ice", "silver-mirror", "emerald-neon", "burgundy-glow"];
const FONTS = ["Cairo", "Tajawal", "Amiri", "Almarai", "IBM Plex Sans Arabic", "Changa", "Readex Pro", "Noto Kufi Arabic", "El Messiri", "Rubik"];
const WEIGHTS = ["400", "600", "700", "800"];
const STATUSES = ["available", "reserved", "sold"];

type Rec = Record<string, unknown>;

function isRecord(value: unknown): value is Rec {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function text(value: unknown, max: number): string | null {
  if (value === undefined || value === null) return "";
  if (typeof value !== "string") return null;
  return value.length <= max ? value : null;
}

function color(value: unknown, fallback: string): string | null {
  if (value === undefined || value === "") return fallback;
  return typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value) ? value : null;
}

function pick(value: unknown, allowed: string[], fallback: string): string | null {
  if (value === undefined) return fallback;
  return typeof value === "string" && allowed.includes(value) ? value : null;
}

function id(value: unknown): string | null {
  return typeof value === "string" && /^[A-Za-z0-9_-]{1,40}$/.test(value) ? value : null;
}

function amount(value: unknown): number | null {
  const n = typeof value === "number" ? value : typeof value === "string" && value.trim() ? Number(value) : 0;
  return Number.isFinite(n) && n >= 0 && n <= 1e12 ? n : null;
}

function httpsUrl(value: unknown): string | null {
  if (value === undefined || value === "") return "";
  if (typeof value !== "string" || value.length > 1000) return null;
  return /^https:\/\/[^\s"'<>]+$/.test(value) ? value : null;
}

/** Returns a clean copy holding only the known public fields, or null when any value is not acceptable. */
export function sanitizeAleem1State(input: unknown): Rec | null {
  if (!isRecord(input)) return null;
  const s = isRecord(input["luxuryStyle"]) ? input["luxuryStyle"] : {};
  const t = isRecord(input["typographyExt"]) ? input["typographyExt"] : {};
  const size = Number(t["fontSizePx"] ?? 16);
  const luxuryStyle = {
    palette: pick(s["palette"], PALETTES, "gold-royal"),
    buttonShine: pick(s["buttonShine"], PALETTES, "gold-royal"),
    useCustomBtn: s["useCustomBtn"] === true,
    btnColorStart: color(s["btnColorStart"], "#fff3b0"),
    btnColorEnd: color(s["btnColorEnd"], "#b45309"),
    btnTextColor: color(s["btnTextColor"], "#0b1610"),
    btnBorderColor: color(s["btnBorderColor"], "#facc15"),
    headerOverlayText: text(s["headerOverlayText"], 300),
    headerOverlayVisible: s["headerOverlayVisible"] !== false,
    tickerVisible: s["tickerVisible"] !== false,
    tickerText: text(s["tickerText"], 500),
  };
  const typographyExt = {
    fontFamily: pick(t["fontFamily"], FONTS, "Cairo"),
    fontSizePx: Number.isFinite(size) ? Math.min(32, Math.max(12, Math.round(size))) : 16,
    fontWeight: pick(t["fontWeight"], WEIGHTS, "600"),
    fontStyle: pick(t["fontStyle"], ["normal", "italic"], "normal"),
    primaryColor: color(t["primaryColor"], "#fef9c3"),
    accentColor: color(t["accentColor"], "#facc15"),
  };
  if (Object.values(luxuryStyle).some((v) => v === null) || Object.values(typographyExt).some((v) => v === null)) return null;

  const rawSections = input["sections"];
  const rawPlots = input["plots"];
  if (!Array.isArray(rawSections) || rawSections.length > 60 || !Array.isArray(rawPlots) || rawPlots.length > 300) return null;
  const sections: Rec[] = [];
  for (const raw of rawSections) {
    if (!isRecord(raw)) return null;
    const row = { id: id(raw["id"]), titleAr: text(raw["titleAr"], 80), titleEn: text(raw["titleEn"], 80), visible: raw["visible"] !== false };
    if (row.id === null || row.titleAr === null || row.titleEn === null) return null;
    sections.push(row);
  }
  const plots: Rec[] = [];
  for (const raw of rawPlots) {
    if (!isRecord(raw)) return null;
    const row = {
      id: id(raw["id"]),
      title: text(raw["title"], 120),
      block: text(raw["block"], 120),
      area: amount(raw["area"]),
      totalPrice: amount(raw["totalPrice"]),
      status: pick(raw["status"], STATUSES, "available"),
      usage: text(raw["usage"], 40),
      overlayText: text(raw["overlayText"], 80),
      image: httpsUrl(raw["image"]),
    };
    if (Object.values(row).some((v) => v === null)) return null;
    plots.push(row);
  }
  return { luxuryStyle, typographyExt, sections, plots };
}

export function parseAleem1State(value: unknown): Rec | null {
  if (typeof value !== "string" || !value || value.length > ALEEM1_MAX_STATE_LENGTH) return null;
  try {
    return sanitizeAleem1State(JSON.parse(value));
  } catch {
    return null;
  }
}

export type Aleem1LeadInput = { name: string; phone: string; interest: string; city: string; msg: string };

function clean(value: unknown, max: number): string | null {
  if (value === undefined || value === null) return "";
  if (typeof value !== "string") return null;
  const out = value.replace(/[<>\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim();
  return out.length <= max ? out : null;
}

export function parseAleem1Lead(value: unknown): Aleem1LeadInput | null {
  if (!isRecord(value)) return null;
  const name = clean(value["name"], 80);
  const phone = clean(value["phone"], 20);
  const interest = clean(value["interest"], 60);
  const city = clean(value["city"], 80);
  const msg = clean(value["msg"], 600);
  if (!name || !phone || interest === null || city === null || msg === null) return null;
  if (!/^[0-9+ -]{5,20}$/.test(phone)) return null;
  return { name, phone, interest, city, msg };
}

export function parseAleem1Pin(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const pin = value.trim();
  return pin.length >= 4 && pin.length <= 12 ? pin : null;
}

export function encodeAleem1Bootstrap(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
}
