import { createFileRoute } from "@tanstack/react-router";
import { royalManifestIdentity } from "@/lib/royal-config";

export function safeStartPath(request: Request): string {
  const raw = new URL(request.url).searchParams.get("start") ?? "/";
  if (!/^\/[A-Za-z0-9/_$.-]{0,120}$/.test(raw) || raw.startsWith("//")) return "/";
  return raw;
}

export const Route = createFileRoute("/api/public/app-manifest")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const { readPublicBrandSettings } = await import("@/lib/royal-config.server");
        const start = safeStartPath(request);
        const settings = await readPublicBrandSettings();
        const appName = start === "/bth" && settings.customBth ? settings.bth : null;
        const identity = royalManifestIdentity(settings.platform);
        const manifest = {
          id: start,
          name: appName?.name ?? identity.name,
          short_name: appName?.shortName ?? identity.short_name,
          description: "المغني لايف — القنوات والبث المباشر والأفلام والمسلسلات",
          lang: "ar",
          dir: "rtl",
          start_url: start,
          scope: "/",
          display: "standalone",
          background_color: settings.platform.theme.background,
          theme_color: settings.platform.theme.background,
          icons: identity.icons,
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
