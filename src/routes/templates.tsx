import { createFileRoute } from "@tanstack/react-router";
import { DesignTemplateGallery } from "@/components/design-template-gallery";

export const Route = createFileRoute("/templates")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "قوالب التصميم الجديد — المغني لايف" },
      {
        name: "description",
        content:
          "شاهد أربعة قوالب جاهزة للموقع كاملًا وقارن الرئيسية والقنوات والأقسام قبل اختيار التصميم الجديد.",
      },
      { property: "og:title", content: "قوالب التصميم الجديد — المغني لايف" },
      {
        property: "og:description",
        content: "أربعة اتجاهات مختلفة لتصميم المغني لايف، مع معاينة على الجوال والكمبيوتر.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DesignTemplateGallery,
});
