import { createFileRoute } from "@tanstack/react-router";
import { SPEED_MAX_BYTES } from "@/lib/site-tools";

// Sends a bounded block of incompressible bytes so /tools can time a visitor's download speed.
export const Route = createFileRoute("/api/public/speed-test")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async ({ request }) => {
        const asked = Number(new URL(request.url).searchParams.get("bytes"));
        const total = Number.isFinite(asked) ? Math.min(Math.max(Math.floor(asked), 0), SPEED_MAX_BYTES) : 0;
        const block = new Uint8Array(65_536);
        crypto.getRandomValues(block);
        let sent = 0;
        const body = new ReadableStream<Uint8Array>({
          pull(controller) {
            if (sent >= total) return controller.close();
            const size = Math.min(block.length, total - sent);
            controller.enqueue(size === block.length ? block : block.slice(0, size));
            sent += size;
          },
        });
        return new Response(body, {
          headers: {
            "content-type": "application/octet-stream",
            "content-length": String(total),
            "cache-control": "no-store",
            "content-encoding": "identity",
          },
        });
      },
    },
  },
});
