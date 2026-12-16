import { createFileRoute } from "@tanstack/react-router";
import { PrivateCall } from "@/components/private-call";

export const Route = createFileRoute("/call")({
  staticData: { sitemap: false },
  head: () => ({ meta: [
    { title: "اتصال صوت وصورة — المغني" },
    { name: "description", content: "مكالمة خاصة لشخصين برابط دعوة، دون تسجيل." },
    { property: "og:title", content: "اتصال صوت وصورة — المغني" },
    { property: "og:description", content: "أنشئ رابط مكالمة وشاركه مع شخص واحد." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex,nofollow" },
    { name: "referrer", content: "no-referrer" },
  ] }),
  component: PrivateCall,
});
