import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";

export const Route = createFileRoute("/s/$code")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async ({ params, request }) => {
        const code = params.code;
        const home = new URL("/", request.url).toString();
        if (!/^[A-Za-z0-9_-]{2,40}$/.test(code)) return Response.redirect(home, 302);
        const supabase = createClient(process.env["SUPABASE_URL"]!, process.env["SUPABASE_PUBLISHABLE_KEY"]!, { auth: { persistSession: false } });
        const { data } = await supabase.rpc("resolve_short_link", { _code: code });
        const target = typeof data === "string" && /^https?:\/\//i.test(data) ? data : home;
        return new Response(null, { status: 302, headers: { Location: target, "Cache-Control": "no-store" } });
      },
    },
  },
});
