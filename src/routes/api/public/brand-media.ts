import { createFileRoute } from "@tanstack/react-router";
import { isApprovedBrandMedia, normalizeRoyalConfig, ROYAL_SETTING_KEY } from "@/lib/royal-config";

export const Route = createFileRoute("/api/public/brand-media")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async ({ request }) => {
        const id = new URL(request.url).searchParams.get("id") ?? "";
        if (!/^[a-zA-Z0-9_-]{1,64}$/.test(id)) return new Response("Not found", { status: 404 });
        // Only explicitly configured brand artwork can be served from this private bucket.
        const { createPublicBrandClient } = await import("@/lib/royal-config.server");
        const client = createPublicBrandClient();
        if (!client) return new Response("Not found", { status: 404 });
        const { data } = await client
          .from("site_settings")
          .select("value")
          .eq("key", ROYAL_SETTING_KEY)
          .maybeSingle();
        const config = normalizeRoyalConfig(data?.value);
        const path = config.mediaPaths[id];
        const approved = isApprovedBrandMedia(config, id);
        if (!path || !approved) return new Response("Not found", { status: 404 });
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: image, error } = await supabaseAdmin.storage
          .from("site-brand-media")
          .download(path);
        if (error || !image) return new Response("Not found", { status: 404 });
        return new Response(image, {
          headers: {
            "Content-Type": image.type,
            "Cache-Control": "public, max-age=300",
            "X-Content-Type-Options": "nosniff",
          },
        });
      },
    },
  },
});
