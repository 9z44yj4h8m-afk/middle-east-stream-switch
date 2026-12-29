import { createFileRoute } from "@tanstack/react-router";
import SiteBuilder from "@/components/site-builder";

const title = "صمم موقعك في ثواني — المغني";
const description = "اختر نوع موقعك ولونه وأقسامه وأزراره، واكتب العنوان وأضف الشعار، ثم شاهد المعاينة وانسخ الكود أو انشر موقعك برابط فرعي خاص في المغني دون استخدام الذكاء.";

export const Route = createFileRoute("/html")({
  staticData: { sitemap: true },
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
  component: SiteBuilder,
});
