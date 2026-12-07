export const ALEEM_STATE_ROW_ID = "main";
export const ALEEM_MAX_STATE_LENGTH = 4_000_000;

function isSafeAssetUrl(value: unknown): boolean {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  return (
    trimmed.startsWith("/") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("data:image/")
  );
}

const PALETTES = ["emerald-gold", "royal-dark", "sand-classic"];
const VIEW_MODES = ["cards", "table", "map"];
const DENSITIES = ["comfortable", "compact"];

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isRecordList(value: unknown, max: number): value is Record<string, unknown>[] {
  return Array.isArray(value) && value.length <= max && value.every(isRecord);
}

function isColor(value: unknown): boolean {
  return value === undefined || value === "" || (typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value));
}

function oneOf(value: unknown, allowed: string[]): boolean {
  return value === undefined || (typeof value === "string" && allowed.includes(value));
}

/** Validates the public site state. Booking requests are private and never part of it. */
export function parseAleemState(value: string): Record<string, unknown> | null {
  if (typeof value !== "string" || value.length === 0 || value.length > ALEEM_MAX_STATE_LENGTH) return null;
  try {
    const state: unknown = JSON.parse(value);
    if (!isRecord(state)) return null;
    const brand = state["brand"];
    if (!isRecord(brand)) return null;
    for (const text of Object.values(brand)) {
      if (typeof text !== "string" || text.length > 500) return null;
    }
    const plots = state["plots"];
    if (!isRecordList(plots, 500)) return null;
    for (const plot of plots) {
      if (plot["image"] !== undefined && !isSafeAssetUrl(plot["image"])) return null;
      if (plot["blueprint"] !== undefined && !isSafeAssetUrl(plot["blueprint"])) return null;
    }
    const ads = state["ads"] ?? [];
    if (!isRecordList(ads, 100) || !ads.every((ad) => isSafeAssetUrl(ad["image"]))) return null;
    const slides = state["slides"];
    if (!isRecordList(slides, 30) || slides.length === 0 || !slides.every((slide) => isSafeAssetUrl(slide["url"]))) return null;
    const services = state["services"] ?? [];
    if (!isRecordList(services, 60)) return null;
    for (const service of services) {
      if (typeof service["title"] !== "string") return null;
      if (typeof service["icon"] !== "string" || !/^fa-[a-z0-9-]{1,40}$/.test(service["icon"])) return null;
    }
    if (!oneOf(state["palette"], PALETTES) || !oneOf(state["viewMode"], VIEW_MODES) || !oneOf(state["cardDensity"], DENSITIES)) return null;
    if (!isColor(state["customPrimary"]) || !isColor(state["customAccent"])) return null;
    const publicState = { ...state };
    delete publicState["bookings"];
    return publicState;
  } catch {
    return null;
  }
}

export type AleemBookingInput = { name: string; phone: string; plotTitle: string; price: string };

function cleanText(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const text = value.replace(/[<>\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim();
  return text.length <= max ? text : null;
}

export function parseAleemBooking(value: unknown): AleemBookingInput | null {
  if (!isRecord(value)) return null;
  const name = cleanText(value["name"], 80);
  const phone = cleanText(value["phone"], 20);
  const plotTitle = cleanText(value["plotTitle"] ?? "", 120);
  const price = cleanText(value["price"] ?? "", 40);
  if (!name || !phone || plotTitle === null || price === null) return null;
  if (!/^[0-9+ -]{5,20}$/.test(phone)) return null;
  return { name, phone, plotTitle, price };
}

export function readAleemBooking(data: unknown): AleemBookingInput | null {
  if (!isRecord(data) || data["type"] !== "aleem:booking") return null;
  return parseAleemBooking(data["booking"]);
}

export function isAleemClearBookings(data: unknown): boolean {
  return isRecord(data) && data["type"] === "aleem:clear-bookings";
}

export function readAleemSave(data: unknown): string | null {
  if (!data || typeof data !== "object" || !("type" in data) || data.type !== "aleem:save" || !("value" in data)) return null;
  if (typeof data.value !== "string") return null;
  return parseAleemState(data.value) ? data.value : null;
}

export function readAleemSaveRequest(
  data: unknown,
): { value: string; requestId: string | null } | null {
  const value = readAleemSave(data);
  if (!value) return null;
  const rawId = data && typeof data === "object" && "requestId" in data ? (data as { requestId?: unknown }).requestId : null;
  const requestId = typeof rawId === "string" && rawId.length <= 64 ? rawId : null;
  return { value, requestId };
}

export function encodeAleemState(value: string | null): string {
  return JSON.stringify(value).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
}

export function readAleemUnlock(data: unknown): string | null {
  if (!data || typeof data !== "object" || !("type" in data) || data.type !== "aleem:unlock" || !("pin" in data)) return null;
  if (typeof data.pin !== "string") return null;
  const pin = data.pin.trim();
  if (!pin || pin.length > 64) return null;
  return pin;
}

export function isAleemLock(data: unknown): boolean {
  return Boolean(data && typeof data === "object" && "type" in data && data.type === "aleem:lock");
}