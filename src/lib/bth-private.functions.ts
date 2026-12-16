import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader, setResponseHeader } from "@tanstack/react-start/server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const getPrivateBroadcast = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    setResponseHeader("Cache-Control", "no-store");
    const { data: owner, error } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (error || owner !== true) throw new Error("المشاهدة خاصة بالمالك.");
    const source = process.env["BTH_PRIVATE_STREAM_URL"];
    const secret = process.env["SITE_GATE_SECRET"];
    const bearer = getRequestHeader("authorization")?.replace(/^Bearer\s+/i, "");
    if (!source || !secret || !bearer) throw new Error("لم يُجهّز رابط المشاهدة الخاصة بعد.");
    const { privatePlaybackUrl } = await import("./bth-private.server");
    return { playbackUrl: privatePlaybackUrl(source, bearer, secret) };
  });
