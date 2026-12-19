import { createFileRoute } from "@tanstack/react-router";
import { RawHtmlPage } from "@/components/raw-html-page";

const title = "لوحة التحكم — المغني";
const description = "لوحة تصميم لوحات التحكم: لوحات علوية وأزرار وأقسام وأسماء قابلة للتعديل.";

export const Route = createFileRoute("/panel")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: function PanelPage() {
    return <RawHtmlPage src="/panel.html" title={title} />;
  },
});
