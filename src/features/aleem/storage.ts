export const ALEEM_STORAGE_KEY = "aleem_real_estate_v1";

export function readAleemSave(data: unknown): string | null {
  if (!data || typeof data !== "object" || !("type" in data) || data.type !== "aleem:save" || !("value" in data)) return null;
  if (typeof data.value !== "string" || data.value.length > 4_000_000) return null;
  try {
    const state: unknown = JSON.parse(data.value);
    if (!state || typeof state !== "object" || !("plots" in state) || !Array.isArray(state.plots) || !("texts" in state) || !state.texts || typeof state.texts !== "object") return null;
    return data.value;
  } catch {
    return null;
  }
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