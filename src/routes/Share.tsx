import { createFileRoute } from "@tanstack/react-router";
import { ScreenShare } from "@/components/screen-share";
import { ShareAccessGate } from "@/components/share-access-gate";

export const Route = createFileRoute("/Share")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "مشاركة الشاشة — المغني" },
      { name: "description", content: "مشاركة شاشة مباشرة من مضيف إلى ضيف عبر رابط دعوة خاص، دون تسجيل أو تحكم بالجهاز." },
      { property: "og:title", content: "مشاركة الشاشة — المغني" },
      { property: "og:description", content: "مشاركة شاشة مباشرة من مضيف إلى ضيف عبر رابط دعوة خاص، دون تسجيل أو تحكم بالجهاز." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <ShareAccessGate><ScreenShare /></ShareAccessGate>,
});

