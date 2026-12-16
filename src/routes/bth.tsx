import { createFileRoute } from "@tanstack/react-router";
import { BroadcastPage } from "@/components/broadcast-page";
import { royalConfigQuery } from "@/lib/royal-config-query";
import { getBthCardOrigin } from "@/lib/bth-card-origin.functions";
import { bthPlayerCardMeta } from "@/lib/bth-player-card";

export const Route = createFileRoute("/bth")({
  staticData: { sitemap: true },
  loader: async ({ context }) => {
    const [, origin] = await Promise.all([context.queryClient.ensureQueryData(royalConfigQuery), getBthCardOrigin()]);
    return { origin };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: "بث المغني الشخصي — ALMOGHANI LIVE" },
      { name: "description", content: "شاشة بث المغني المباشر والشخصي داخل موقع المغني." },
      { property: "og:title", content: "بث المغني الشخصي — ALMOGHANI LIVE" },
      { property: "og:description", content: "شاشة بث المغني المباشر والشخصي داخل موقع المغني." },
      { property: "og:type", content: "website" },
      ...bthPlayerCardMeta(loaderData?.origin),
    ],
    links: [{ rel: "canonical", href: "https://almoghani.net/bth" }],
  }),
  component: BroadcastPage,
});

