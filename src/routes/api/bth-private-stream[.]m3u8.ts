import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/bth-private-stream.m3u8")({
  staticData: { sitemap: false },
  server: { handlers: { GET: async ({ request }) => {
    const { servePrivateBroadcast } = await import("@/lib/bth-private.server");
    return servePrivateBroadcast(request);
  } } },
});
