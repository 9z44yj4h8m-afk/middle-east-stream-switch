import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { builderPageResponse } from "@/lib/site-builder-publishing";

export const Route = createFileRoute("/sites/$slug")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async ({ params }) => {
        if (!/^[a-f0-9]{16}$/.test(params.slug)) return builderPageResponse(null);
        const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
        const client = createClient(process.env["SUPABASE_URL"]!, key, {
          auth: { persistSession: false, autoRefreshToken: false },
          global: { fetch: (input, init) => {
            const headers = new Headers(init?.headers);
            if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
            headers.set("apikey", key);
            return fetch(input, { ...init, headers });
          } },
        });
        const { data, error } = await client.rpc("get_published_builder_site", { _slug: params.slug });
        return builderPageResponse(typeof data === "string" ? data : null, !!error);
      },
    },
  },
});
