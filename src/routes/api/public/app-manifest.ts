import { createFileRoute } from "@tanstack/react-router";
import { resolveRouteBrand } from "@/lib/royal-config";
import { getRequestHostname, isRoyalDesignHost } from "@/lib/royal-host";

export function safeStartPath(request: Request): string {
  const raw = new URL(request.url).searchParams.get("start") ?? "/";
  if (!/^\/[A-Za-z0-9/_$.-]{0,120}$/.test(raw) || raw.startsWith("//")) return "/";
  return raw;
}

export const Route = createFileRoute("/api/public/app-manifest")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async ({ request }) => {
        const { readPublicBrandSettings } = await import("@/lib/royal-config.server");
        const start = safeStartPath(request);
        const isRoyalHost = isRoyalDesignHost(getRequestHostname(request.headers, request.url));
        const settings = await readPublicBrandSettings();
        const brand = resolveRouteBrand(settings.platform, start, {
          isRoyalHost,
          bthOverride: settings.customBth ? settings.bth : null,
        });
        const icons =
          brand.hasCustomIcon || isRoyalHost
            ? [
                { src: brand.appIcon, sizes: "512x512", type: "image/png", purpose: "any" },
                { src: brand.appIcon, sizes: "512x512", type: "image/png", purpose: "maskable" },
              ]
            : [
                { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
                { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
                { src: "/icon-maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
                { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
              ];
        const bg = isRoyalHost ? settings.platform.theme.background : "#080808";
        const manifest = {
          id: start,
          name: brand.appName,
          short_name: brand.shortName,
          description: "المغني لايف — القنوات والبث المباشر والأفلام والمسلسلات",
          lang: "ar",
          dir: "rtl",
          start_url: start,
          scope: "/",
          display: "standalone",
          background_color: bg,
          theme_color: bg,
          icons,
        };
        return Response.json(manifest, {
          headers: {
            "Content-Type": "application/manifest+json; charset=utf-8",
            "Cache-Control": "public, max-age=60",
          },
        });
      },
    },
  },
});
