import { createFileRoute } from "@tanstack/react-router";
import { getAleemPanelState } from "@/features/aleem/gate.functions";
import { AleemPage } from "@/features/aleem/page";

export const Route = createFileRoute("/aleem")({
  staticData: { sitemap: true },
  loader: () => getAleemPanelState(),
  head: () => ({
    meta: [
      { title: "شركة عليم العقارية | المغني" },
      { name: "description", content: "شركة عليم العقارية: استعراض الأراضي والمخططات والخدمات العقارية والتواصل لطلب المعاينة والحجز." },
      { property: "og:title", content: "شركة عليم العقارية | المغني" },
      { property: "og:description", content: "استعرض أراضي ومخططات عليم العقارية وتواصل عبر واتساب لطلب المعاينة والخدمات." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://almoghani.net/aleem" }],
  }),
  component: function AleemRoute() {
    const { dashboardHtml, savedState, bookings } = Route.useLoaderData();
    return <AleemPage initialPanelHtml={dashboardHtml} initialState={savedState} initialBookings={bookings} />;
  },
});