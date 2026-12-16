import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  staticData: { sitemap: false },
  beforeLoad: () => {
    throw redirect({ to: "/bth", replace: true });
  },
  head: () => ({
    meta: [
      { title: "بث المغني الشخصي — ALMOGHANI LIVE" },
      { name: "description", content: "شاشة بث المغني المباشر والشخصي داخل موقع المغني." },
      { property: "og:title", content: "بث المغني الشخصي — ALMOGHANI LIVE" },
      { property: "og:description", content: "شاشة بث المغني المباشر والشخصي داخل موقع المغني." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});
