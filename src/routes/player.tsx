import { createFileRoute } from "@tanstack/react-router";

// Web export of the standalone phone player (expo/), built with base path /player-app and copied to public/player-app.
const APP_URL = "/player-app/index.html";
const title = "مشغّل المغني";
const description = "مشغّل المغني: أضف اشتراكك وشاهد قنواتك.";

// Shows the standalone player app as it is, full screen, with nothing of this site added around it.
export const Route = createFileRoute("/player")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: function PlayerPage() {
    return (
      <iframe
        src={APP_URL}
        title={title}
        allow="autoplay; fullscreen; picture-in-picture; encrypted-media; clipboard-read; clipboard-write"
        allowFullScreen
        className="fixed inset-0 z-[100] w-full border-0 bg-black"
        style={{ height: "100dvh" }}
      />
    );
  },
});
