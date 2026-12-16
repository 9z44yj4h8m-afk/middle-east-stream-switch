import { describe, expect, it, vi } from "vitest";
import {
  clearStaleRouterReloadKeys,
  isModuleLoadError,
  isNetworkLoadError,
  tryRecoverModuleLoadError,
} from "./module-reload";

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    key: (index: number) => Array.from(map.keys())[index] ?? null,
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
    removeItem: (key: string) => {
      map.delete(key);
    },
  };
}

describe("isModuleLoadError", () => {
  it("matches Safari, Chrome, and Firefox dynamic module import failures", () => {
    expect(isModuleLoadError(new TypeError("Importing a module script failed."))).toBe(true);
    expect(
      isModuleLoadError(new TypeError("Failed to fetch dynamically imported module: /chunk.js")),
    ).toBe(true);
    expect(isModuleLoadError(new TypeError("error loading dynamically imported module"))).toBe(
      true,
    );
    expect(
      isModuleLoadError(
        new Error("Route load failed", {
          cause: new TypeError("Importing a module script failed."),
        }),
      ),
    ).toBe(true);
  });

  it("ignores ordinary application errors", () => {
    expect(isModuleLoadError(new Error("Network timeout"))).toBe(false);
    expect(isModuleLoadError(new TypeError("Cannot read properties of undefined"))).toBe(false);
    expect(isModuleLoadError(null)).toBe(false);
  });
});

describe("network load failures", () => {
  it("recognizes the reported Safari failure without treating it as a module update", () => {
    expect(isNetworkLoadError(new TypeError("Load failed"))).toBe(true);
    expect(isNetworkLoadError(new TypeError("Failed to fetch"))).toBe(true);
    expect(isModuleLoadError(new TypeError("Load failed"))).toBe(false);
    expect(isNetworkLoadError(new Error("Permission denied"))).toBe(false);
    expect(isNetworkLoadError(new TypeError("Failed to fetch dynamically imported module"))).toBe(false);
  });
});

describe("tryRecoverModuleLoadError", () => {
  it("reloads once per path and suppresses loops within the 15s cooldown", () => {
    const storage = createMemoryStorage();
    const reload = vi.fn();

    expect(tryRecoverModuleLoadError("/", reload, storage, 10_000)).toBe(true);
    expect(reload).toHaveBeenCalledTimes(1);

    expect(tryRecoverModuleLoadError("/", reload, storage, 20_000)).toBe(false);
    expect(reload).toHaveBeenCalledTimes(1);

    expect(tryRecoverModuleLoadError("/", reload, storage, 25_001)).toBe(true);
    expect(reload).toHaveBeenCalledTimes(2);
  });

  it("does not loop when browser storage is unavailable", () => {
    const reload = vi.fn();
    expect(tryRecoverModuleLoadError("/", reload, null, 10_000)).toBe(false);
    expect(reload).not.toHaveBeenCalled();
  });
});

describe("clearStaleRouterReloadKeys", () => {
  it("removes permanent Safari tanstack_router_reload flags while preserving other keys", () => {
    const storage = createMemoryStorage();
    storage.setItem("tanstack_router_reload:Importing a module script failed.", "1");
    storage.setItem("almoghani-module-reload:/", "10000");
    storage.setItem("other-session-key", "keep");

    expect(clearStaleRouterReloadKeys(storage)).toBe(1);
    expect(storage.getItem("tanstack_router_reload:Importing a module script failed.")).toBeNull();
    expect(storage.getItem("almoghani-module-reload:/")).toBe("10000");
    expect(storage.getItem("other-session-key")).toBe("keep");
  });
});