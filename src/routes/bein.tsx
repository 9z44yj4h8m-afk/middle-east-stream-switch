import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { RawHtmlPage } from "@/components/raw-html-page";
import { beinPaletteCss } from "@/lib/bein-palette";
import { defaultRoyalConfig } from "@/lib/royal-config";
import { royalConfigQuery } from "@/lib/royal-config-query";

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
    const { data } = useQuery(royalConfigQuery);
    const paletteCss = beinPaletteCss((data ?? defaultRoyalConfig).theme);
    return <RawHtmlPage src="/bein.html" title="مشغل البث المباشر" paletteCss={paletteCss} />;
  },
});
