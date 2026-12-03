import { createFileRoute } from "@tanstack/react-router";
import { AlmoghaniAiPage } from "@/components/almoghani-ai-page";

export const Route = createFileRoute("/ai")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "ALMOGHANI AI — استوديو التصميم والفيديو" },
      {
        name: "description",
        content:
          "استوديو المغني الذكي لإنشاء الفيديو من الصور والوصف، وتصميم المواقع والتطبيقات واستراتيجيات التواصل الاجتماعي.",
      },
      { property: "og:title", content: "ALMOGHANI AI — استوديو التصميم والفيديو" },
      {
        property: "og:description",
        content:
          "إنشاء فيديو وتصميم مواقع وتطبيقات ومساعدة متخصصة في التواصل الاجتماعي داخل المغني.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AlmoghaniAiPage,
});
