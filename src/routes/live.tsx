import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { LiveConsole } from "@/components/live-console";
import { royalThemeStyle } from "@/components/royal-home";
import { royalConfigQuery } from "@/lib/royal-config-query";

export const Route = createFileRoute("/live")({
  staticData: { sitemap: true },
  loader: ({ context }) => context.queryClient.ensureQueryData(royalConfigQuery),
  head: () => ({
    meta: [
      { title: "البث المباشر — المغني لايف" },
      { name: "description", content: "كل قنوات البث المباشر في مشغّل واحد داخل المغني لايف." },
      { property: "og:title", content: "البث المباشر — المغني لايف" },
      { property: "og:description", content: "اختر قناة وشاهدها مباشرة داخل الموقع." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LivePage,
});

function LivePage() {
  const { data: platform } = useSuspenseQuery(royalConfigQuery);
  return <LiveConsole themeStyle={royalThemeStyle(platform)} />;
}
