import { createFileRoute } from "@tanstack/react-router";
import { BroadcastPage } from "@/components/broadcast-page";
import { royalConfigQuery } from "@/lib/royal-config-query";

export const Route = createFileRoute("/bth")({
  staticData: { sitemap: true },
  loader: ({ context }) => context.queryClient.ensureQueryData(royalConfigQuery),
  head: () => ({
    meta: [
      { title: "بث المغني الشخصي — ALMOGHANI LIVE" },
      { name: "description", content: "شاشة بث المغني المباشر والشخصي داخل موقع المغني." },
      { property: "og:title", content: "بث المغني الشخصي — ALMOGHANI LIVE" },
      { property: "og:description", content: "شاشة بث المغني المباشر والشخصي داخل موقع المغني." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://almoghani.net/bth" }],
  }),
  component: BroadcastPage,
});

