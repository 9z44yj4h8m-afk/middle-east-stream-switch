const RELOAD_COOLDOWN_MS = 15_000;
const RELOAD_KEY_PREFIX = "almoghani-module-reload:";
const TANSTACK_RELOAD_PREFIX = "tanstack_router_reload:";

const MODULE_LOAD_PATTERNS = [
  "importing a module script failed",
  "failed to fetch dynamically imported module",
  "error loading dynamically imported module",
  "unable to preload css",
  "loading chunk",
  "loading css chunk",
  "chunkloaderror",
] as const;

function extractMessage(error: unknown, depth = 0): string {
  if (depth > 2 || error == null) return "";
  if (typeof error === "string") return error;
  if (error instanceof Error) {
    const causeText =
      "cause" in error ? extractMessage((error as { cause?: unknown }).cause, depth + 1) : "";
    return `${error.name} ${error.message} ${causeText}`;
  }
  if (typeof error === "object" && "message" in error) {
    const msg = (error as { message?: unknown }).message;
    if (typeof msg === "string") return msg;
  }
  return String(error);
}

export function isModuleLoadError(error: unknown): boolean {
  const text = extractMessage(error).toLowerCase();
  if (!text) return false;
  return MODULE_LOAD_PATTERNS.some((pattern) => text.includes(pattern));
}

export function isNetworkLoadError(error: unknown): boolean {
  const text = extractMessage(error).toLowerCase();
  return /\b(load failed|failed to fetch|networkerror|network request failed)\b/.test(text) && !isModuleLoadError(error);
}

export function tryRecoverModuleLoadError(
  pathname: string,
  reload: () => void,
  storage?: Pick<Storage, "getItem" | "setItem"> | null,
  now = Date.now(),
): boolean {
  const store = storage === undefined ? getSessionStorage() : storage;
  if (!store) return false;

  const key = `${RELOAD_KEY_PREFIX}${pathname || "/"}`;
  try {
    const previous = Number(store.getItem(key) ?? "0");
    if (Number.isFinite(previous) && previous > 0 && now - previous < RELOAD_COOLDOWN_MS) {
      return false;
    }
    store.setItem(key, String(now));
  } catch {
    return false;
  }

  reload();
  return true;
}

export function clearStaleRouterReloadKeys(
  storage?: Pick<Storage, "length" | "key" | "removeItem"> | null,
): number {
  const store = storage === undefined ? getSessionStorage() : storage;
  if (!store) return 0;

  const toRemove: string[] = [];
  try {
    for (let i = 0; i < store.length; i += 1) {
      const key = store.key(i);
      if (key && key.startsWith(TANSTACK_RELOAD_PREFIX)) {
        toRemove.push(key);
      }
    }
    for (const key of toRemove) {
      store.removeItem(key);
    }
  } catch {
    return 0;
  }
  return toRemove.length;
}

function getSessionStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}