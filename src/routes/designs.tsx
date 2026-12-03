import { createFileRoute } from "@tanstack/react-router";
import { DesignShowcase } from "@/components/site-templates/design-showcase";
import { royalConfigQuery } from "@/lib/royal-config-query";

export const Route = createFileRoute("/designs")({
  staticData: { sitemap: false },
  validateSearch: (search: Record<string, unknown>): { template?: string } =>
    typeof search["template"] === "string" ? { template: search["template"] } : {},
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(royalConfigQuery);
  },
  head: () => ({
    meta: [
      { title: "قوالب وتصميمات المغني — معاينة قبل النشر" },
      {
        name: "description",
        content:
          "استعرض ٥ تصميمات وقوالب حديثة لموقع المغني بمحتواك الحقيقي على الجوال والكمبيوتر دون تغيير الموقع الحالي.",
      },
      { property: "og:title", content: "قوالب وتصميمات المغني — معاينة قبل النشر" },
      {
        property: "og:description",
        content: "قارن بين ٥ قوالب بث وترفيه مصممة لموقع المغني قبل اعتماد التصميم.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DesignsRoute,
});

function DesignsRoute() {
  const { template } = Route.useSearch();
  return <DesignShowcase {...(template ? { initialTemplate: template } : {})} />;
}