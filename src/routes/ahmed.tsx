import { createFileRoute } from "@tanstack/react-router";

const SITE_URL = "https://almoghani.lovable.app/";
const title = "ALMOGHANI LIVE — البث الشخصي";
const description = "شاهد بث ALMOGHANI LIVE مباشرة.";

// Shows the owner's separate ALMOGHANI LIVE site as it is, full screen, with nothing of this site added around it.
export const Route = createFileRoute("/ahmed")({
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
  component: function AhmedPage() {
    return (
      <iframe
        src={SITE_URL}
        title={title}
        allow="autoplay; fullscreen; picture-in-picture; encrypted-media; camera; microphone; display-capture; clipboard-write; web-share"
        allowFullScreen
        className="fixed inset-0 z-[100] w-full border-0 bg-black"
        style={{ height: "100dvh" }}
      />
    );
  },
});
