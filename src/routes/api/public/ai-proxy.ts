import { createFileRoute } from "@tanstack/react-router";
import { serveCodeAssistant } from "@/lib/code-assistant.server";

// The owner's coding assistant on /ai1 posts here; the handler checks the owner session itself.
export const Route = createFileRoute("/api/public/ai-proxy")({
  staticData: { sitemap: false },
  server: { handlers: { POST: async ({ request }) => serveCodeAssistant(request) } },
});
