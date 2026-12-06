import { createFileRoute } from "@tanstack/react-router";
import { SmsReceiverPage } from "@/components/sms-receiver-page";

export const Route = createFileRoute("/sms")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "ALMOGHANI | أرقام استقبال الرسائل" },
      {
        name: "description",
        content: "اختر الدولة والرقم، ثم تابع الرسائل الواردة في صندوق الاستقبال عبر واجهة عربية متوافقة مع الجوال.",
      },
      { property: "og:title", content: "ALMOGHANI | أرقام استقبال الرسائل" },
      {
        property: "og:description",
        content: "واجهة عربية لاختيار الدولة والرقم ومتابعة صندوق استقبال رسائل SMS.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SmsReceiverPage,
});