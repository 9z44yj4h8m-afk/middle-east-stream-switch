import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader, setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";

export const getPlayerGate = createServerFn({ method: "GET" }).handler(async () => {
  setResponseHeader("Cache-Control", "private, no-store");
  const { playerUnlocked } = await import("./gate.server");
  return { unlocked: await playerUnlocked() };
});

export type PlayerUnlockResult = { ok: true } | { ok: false; reason: "wrong" | "wait" | "unset" };

export const unlockPlayer = createServerFn({ method: "POST" })
  .inputValidator((data) => z.object({ code: z.string().max(200) }).parse(data))
  .handler(async ({ data }): Promise<PlayerUnlockResult> => {
    setResponseHeader("Cache-Control", "private, no-store");
    const { matchesPlayerCode, playerCodeHash, rememberPlayerUnlock } = await import("./gate.server");
    const expected = playerCodeHash();
    if (!expected || !process.env["SITE_GATE_SECRET"]) return { ok: false, reason: "unset" };
    // Every check takes an attempt first, so guessing runs out: per visitor address, then for everyone together.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const address = getRequestHeader("cf-connecting-ip") ?? "none";
    const own = `shared:player:${address}`;
    const all = "shared:player";
    for (const [key, limit, window] of [[own, 30, "15 minutes"], [all, 3000, "1 hour"]] as const) {
      const { data: allowed, error } = await supabaseAdmin.rpc("take_sign_in_attempt", { _key: key, _limit: limit, _window: window });
      if (error || allowed !== true) return { ok: false, reason: "wait" };
    }
    if (!matchesPlayerCode(data.code, expected)) return { ok: false, reason: "wrong" };
    await supabaseAdmin.from("sign_in_attempts").delete().eq("key", own);
    await supabaseAdmin.rpc("return_sign_in_attempt", { _key: all });
    await rememberPlayerUnlock(expected);
    return { ok: true };
  });
