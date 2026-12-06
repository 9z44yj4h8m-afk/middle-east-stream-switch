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

export function parseAleemState(value: string): Record<string, unknown> | null {
  if (typeof value !== "string" || value.length === 0 || value.length > ALEEM_MAX_STATE_LENGTH) return null;
  try {
    const state: unknown = JSON.parse(value);
    if (!state || typeof state !== "object" || Array.isArray(state)) return null;
    const record = state as Record<string, unknown>;
    if (!Array.isArray(record["plots"])) return null;
    if (!record["texts"] || typeof record["texts"] !== "object" || Array.isArray(record["texts"])) return null;
    for (const val of Object.values(record["texts"] as Record<string, unknown>)) {
      if (typeof val !== "string") return null;
    }
    for (const plot of record["plots"]) {
      if (!plot || typeof plot !== "object" || Array.isArray(plot)) return null;
      const images = (plot as Record<string, unknown>)["images"];
      if (images !== undefined) {
        if (!Array.isArray(images) || !images.every(isSafeAssetUrl)) return null;
      }
    }
    if (record["services"] !== undefined && !Array.isArray(record["services"])) return null;
    if (record["baseGallery"] !== undefined) {
      if (!Array.isArray(record["baseGallery"])) return null;
      for (const item of record["baseGallery"]) {
        if (!item || typeof item !== "object" || Array.isArray(item)) return null;
        if (!isSafeAssetUrl((item as Record<string, unknown>)["url"])) return null;
      }
    }
    if (record["theme"] !== undefined && typeof record["theme"] !== "string") return null;
    if (
      record["layout"] !== undefined &&
      record["layout"] !== "accordion" &&
      record["layout"] !== "grid" &&
      record["layout"] !== "list"
    ) {
      return null;
    }
    return record;
  } catch {
    return null;
  }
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