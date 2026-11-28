import { createFileRoute } from "@tanstack/react-router";

export function safeStartPath(request: Request): string {
  const raw = new URL(request.url).searchParams.get("start") ?? "/";
  if (!/^\/[A-Za-z0-9/_$.-]{0,120}$/.test(raw) || raw.startsWith("//")) return "/";
  return raw;
}

export const Route = createFileRoute("/api/public/app-manifest")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const start = safeStartPath(request);
        const manifest = {
          id: start,
          name: start === "/bth" ? "بث المغني المباشر" : start === "/bth-dashboard" ? "لوحة بث المغني" : "المغني لايف",
          short_name: "المغني",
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
