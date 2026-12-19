import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader, setResponseHeader } from "@tanstack/react-start/server";
import { callFailure, callInput, type CallState } from "./private-call";

export const getShareAccess = createServerFn({ method: "GET" }).handler(async () => {
  setResponseHeader("Cache-Control", "private, no-store");
  const { shareGateSession } = await import("./share-gate.server");
  return { unlocked: !!(await shareGateSession()).data.unlocked };
});

export const unlockShareAccess = createServerFn({ method: "POST" })
  .inputValidator((data: { password: string }) => ({ password: String(data?.password ?? "").slice(0, 200) }))
  .handler(async ({ data }) => {
    setResponseHeader("Cache-Control", "private, no-store");
    const { matchesSharePin, shareGateSession } = await import("./share-gate.server");
    if (!matchesSharePin(data.password, process.env["SHARE_ACCESS_PIN"] ?? "")) return { ok: false };
    await (await shareGateSession()).update({ unlocked: true });
    return { ok: true };
  });

export const exchangeScreenShare = createServerFn({ method: "POST" })
  .inputValidator((input) => callInput.parse(input))
  .handler(async ({ data }): Promise<CallState> => {
    setResponseHeader("Cache-Control", "private, no-store");
    const { requireShareAccess } = await import("./share-gate.server");
    await requireShareAccess();
    const hash = async (value: string) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value))), (v) => v.toString(16).padStart(2, "0")).join("");
    const ip = getRequestHeader("cf-connecting-ip") ?? getRequestHeader("x-forwarded-for")?.split(",")[0] ?? "local";
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: result, error } = await supabaseAdmin.rpc("private_call_exchange", {
      p_id: data.id, p_token: await hash(`screen-share:${data.token}`), p_invite: data.invite ? await hash(`screen-share:${data.invite}`) : "",
      p_creator: await hash(`private-call:${process.env["SITE_GATE_SECRET"] ?? "call"}:${ip}`),
      p_action: data.action, p_payload: data.payload ? JSON.parse(JSON.stringify(data.payload)) : null, p_after: data.after,
    });
    if (error) throw new Error(callFailure(error.message));
    return result as unknown as CallState;
  });