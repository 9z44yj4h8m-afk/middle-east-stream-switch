import { createFileRoute } from "@tanstack/react-router";
import { getAleem1State } from "@/features/aleem1/gate.functions";
import { Aleem1Page } from "@/features/aleem1/page";

const title = "شركة عليم العقارية — أراضٍ وفرص استثمارية | المغني";
const description = "تصفح الأراضي السكنية والتجارية وفرص الاستثمار لدى شركة عليم العقارية، وشاهد مواقعها على الخريطة واحجز معاينتك.";

export const Route = createFileRoute("/aleem1")({
  staticData: { sitemap: true },
  loader: () => getAleem1State(),
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://almoghani.net/aleem1" }],
  }),
  errorComponent: () => <div className="p-8 text-center" dir="rtl">تعذر فتح الصفحة، حدّث الصفحة وحاول مرة أخرى.</div>,
  notFoundComponent: () => <div className="p-8 text-center" dir="rtl">الصفحة غير موجودة.</div>,
  component: function Aleem1Route() {
    return <Aleem1Page initial={Route.useLoaderData()} />;
  },
});
