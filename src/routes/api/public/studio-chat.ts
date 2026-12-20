import { createFileRoute } from "@tanstack/react-router";

import { requireApiUser } from "@/lib/auth-request.server";
import { STUDIO_PAUSED_MESSAGE } from "@/lib/design-studio";

// Owner-requested shutdown: no model imports, calls, file reads or history writes.
export const Route = createFileRoute("/api/public/studio-chat")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      POST: async ({ request }) => {
        const auth = await requireApiUser(request);
        if (!auth.ok) return auth.response;
        return Response.json(
          { error: STUDIO_PAUSED_MESSAGE, code: "STUDIO_GENERATION_PAUSED" },
          { status: 503, headers: { "Cache-Control": "no-store" } },
        );
      },
    },
  },
});
