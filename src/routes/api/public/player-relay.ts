import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

// The standalone player's browser version asks here for its viewer's own subscription, because a web page
// cannot reach http providers itself. Requests are accepted only from this site's pages, nothing is stored,
// and streams are served only through encrypted, expiring links issued here.
const input = z.object({ action: z.enum(["list", "play"]), url: z.string().url().max(4096) });

export const Route = createFileRoute("/api/public/player-relay")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      OPTIONS: async ({ request }) => {
        const { allowedPlayerOrigin } = await import("@/lib/player/relay.server");
        const origin = allowedPlayerOrigin(request.headers.get("origin"), request.url);
        if (!origin) return new Response(null, { status: 403 });
        return new Response(null, {
          status: 204,
          headers: {
            "access-control-allow-origin": origin,
            "access-control-allow-methods": "POST, OPTIONS",
            "access-control-allow-headers": "content-type",
            "access-control-max-age": "600",
            vary: "origin",
          },
        });
      },
      POST: async ({ request }) => {
        const { allowedPlayerOrigin, relayPlayerList, safePlayerTarget, sealPlayerUrl } = await import("@/lib/player/relay.server");
        const origin = allowedPlayerOrigin(request.headers.get("origin"), request.url);
        if (!origin) return new Response("Forbidden", { status: 403 });
        const cors = { "access-control-allow-origin": origin, "access-control-expose-headers": "x-relay-error", vary: "origin" };
        const parsed = input.safeParse(await request.json().catch(() => null));
        if (!parsed.success || !safePlayerTarget(new URL(parsed.data.url))) {
          return new Response("invalid", { status: 400, headers: { ...cors, "x-relay-error": "invalid" } });
        }
        if (parsed.data.action === "list") return relayPlayerList(parsed.data.url, cors);
        const secret = process.env["SITE_GATE_SECRET"];
        if (!secret) return new Response("unavailable", { status: 503, headers: cors });
        return Response.json({ src: sealPlayerUrl(parsed.data.url, secret) }, { headers: { ...cors, "cache-control": "no-store" } });
      },
      GET: async ({ request }) => {
        const { relayPlayerStream } = await import("@/lib/player/relay.server");
        const secret = process.env["SITE_GATE_SECRET"];
        if (!secret) return new Response("unavailable", { status: 503 });
        return relayPlayerStream(request, secret);
      },
    },
  },
});
