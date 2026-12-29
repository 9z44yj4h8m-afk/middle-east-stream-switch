import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

// The standalone player's browser version asks here for its viewer's own subscription, because a web page
// cannot reach http providers itself. Requests are accepted only from this site's pages after the owner's code
// was entered on /player, nothing is stored,
// and streams are served only through encrypted, expiring links issued here.
const input = z.union([
  z.object({ action: z.enum(["list", "play"]), url: z.string().url().max(4096) }),
  z.object({ action: z.literal("logos"), urls: z.array(z.string().max(4096)).min(1).max(100) }),
]);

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
        // Only a visitor who entered the owner's code on /player may pass anything through the site.
        const { playerUnlocked } = await import("@/lib/player/gate.server");
        if (!(await playerUnlocked())) {
          return new Response("locked", { status: 401, headers: { ...cors, "x-relay-error": "locked", "cache-control": "no-store" } });
        }
        const parsed = input.safeParse(await request.json().catch(() => null));
        const invalid = () => new Response("invalid", { status: 400, headers: { ...cors, "x-relay-error": "invalid" } });
        if (!parsed.success) return invalid();
        const secret = process.env["SITE_GATE_SECRET"];
        if (parsed.data.action === "logos") {
          if (!secret) return new Response("unavailable", { status: 503, headers: cors });
          const srcs = parsed.data.urls.map((value) => {
            try {
              return safePlayerTarget(new URL(value)) ? `${sealPlayerUrl(value, secret)}&k=logo` : null;
            } catch {
              return null;
            }
          });
          return Response.json({ srcs }, { headers: { ...cors, "cache-control": "no-store" } });
        }
        if (!safePlayerTarget(new URL(parsed.data.url))) return invalid();
        if (parsed.data.action === "list") return relayPlayerList(parsed.data.url, cors);
        if (!secret) return new Response("unavailable", { status: 503, headers: cors });
        return Response.json({ src: sealPlayerUrl(parsed.data.url, secret) }, { headers: { ...cors, "cache-control": "no-store" } });
      },
      GET: async ({ request }) => {
        const { relayPlayerImage, relayPlayerStream } = await import("@/lib/player/relay.server");
        const secret = process.env["SITE_GATE_SECRET"];
        if (!secret) return new Response("unavailable", { status: 503 });
        const logo = new URL(request.url).searchParams.get("k") === "logo";
        return logo ? relayPlayerImage(request, secret) : relayPlayerStream(request, secret);
      },
    },
  },
});
