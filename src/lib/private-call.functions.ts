import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader, setResponseHeader } from "@tanstack/react-start/server";
import { callFailure, callInput, type CallState } from "./private-call";

export const exchangePrivateCall = createServerFn({ method: "POST" })
  .inputValidator((input) => callInput.parse(input))
  .handler(async ({ data }): Promise<CallState> => {
    setResponseHeader("Cache-Control", "no-store");
    const hash = async (value: string) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value))), (v) => v.toString(16).padStart(2, "0")).join("");
    const ip = getRequestHeader("cf-connecting-ip") ?? getRequestHeader("x-forwarded-for")?.split(",")[0] ?? "local";
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: result, error } = await supabaseAdmin.rpc("private_call_exchange", {
      p_id: data.id, p_token: await hash(data.token), p_invite: data.invite ? await hash(data.invite) : "",
      p_creator: await hash(`private-call:${process.env["SITE_GATE_SECRET"] ?? "call"}:${ip}`),
      p_action: data.action, p_payload: data.payload ? JSON.parse(JSON.stringify(data.payload)) : null, p_after: data.after,
    });
    if (error) throw new Error(callFailure(error.message));
    return result as unknown as CallState;
  });
