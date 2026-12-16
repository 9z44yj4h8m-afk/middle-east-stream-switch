import { createFileRoute } from "@tanstack/react-router";
import { RawHtmlPage } from "@/components/raw-html-page";

export const Route = createFileRoute("/bein")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "مشغل البث المباشر — beIN" },
      {
        name: "description",
        content: "مشغل البث المباشر الخاص بقنوات beIN داخل موقع المغني.",
      },
      { property: "og:title", content: "مشغل البث المباشر — beIN" },
      {
        property: "og:description",
        content: "مشغل البث المباشر الخاص بقنوات beIN داخل موقع المغني.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: function BeinPage() {
    return <RawHtmlPage src="/bein.html" title="مشغل البث المباشر" />;
  },
});
