import { createFileRoute } from "@tanstack/react-router";
import {
  BTH_APP_NAME_SETTING_KEY,
  DEFAULT_BTH_APP_NAME,
  normalizeBthAppName,
  type BthAppName,
} from "@/lib/bth-app-name";

export function safeStartPath(request: Request): string {
  const raw = new URL(request.url).searchParams.get("start") ?? "/";
  if (!/^\/[A-Za-z0-9/_$.-]{0,120}$/.test(raw) || raw.startsWith("//")) return "/";
  return raw;
}

/** Owner-chosen label for the installed /bth app; the public value is readable by anyone. */
async function readBthAppName(): Promise<BthAppName> {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data } = await supabaseAdmin
      .from("site_settings")
      .select("value")
      .eq("key", BTH_APP_NAME_SETTING_KEY)
      .maybeSingle();
    return normalizeBthAppName(data?.value);
  } catch {
    return { ...DEFAULT_BTH_APP_NAME };
  }
}

export const Route = createFileRoute("/api/public/app-manifest")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const start = safeStartPath(request);
        const appName = start === "/bth" ? await readBthAppName() : null;
        const manifest = {
          id: start,
          name: appName
            ? appName.name
            : start === "/bth"
              ? "بث المغني المباشر"
              : start === "/bth-dashboard"
                ? "لوحة بث المغني"
                : "المغني لايف",
          short_name: appName ? appName.shortName : "المغني",
          description: "المغني لايف — القنوات والبث المباشر والأفلام والمسلسلات",
          lang: "ar",
          dir: "rtl",
          start_url: start,
          scope: "/",
          display: "standalone",
          background_color: "#080808",
          theme_color: "#080808",
          icons: [
            { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
            { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
            { src: "/icon-maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
            { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
          ],
        };
        return Response.json(manifest, {
          headers: {
            "Content-Type": "application/manifest+json; charset=utf-8",
            "Cache-Control": "public, max-age=300",
          },
        });
      },
    },
  },
});
