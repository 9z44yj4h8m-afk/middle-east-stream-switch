import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { LiveConsole } from "@/components/live-console";
import { RoyalHome, royalThemeStyle } from "@/components/royal-home";
import { royalConfigQuery, siteShellModeQuery } from "@/lib/royal-config-query";

export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  loader: async ({ context }) => {
    const shell = await context.queryClient.ensureQueryData(siteShellModeQuery);
    await context.queryClient.ensureQueryData(royalConfigQuery);
    return shell;
  },
  head: ({ loaderData }) => {
    if (loaderData?.isRoyalHost) {
      const royal = loaderData.platform;
      return {
        meta: [
          { title: `${royal.brand} — البث والترفيه والإبداع` },
          {
            name: "description",
            content: "منصة almoghani للبث والقنوات والأفلام والذكاء الاصطناعي والدردشة.",
          },
          { property: "og:title", content: `${royal.brand} — البث والترفيه والإبداع` },
          {
            property: "og:description",
            content: "منصة almoghani للبث والقنوات والأفلام والذكاء الاصطناعي والدردشة.",
          },
          { property: "og:type", content: "website" },
          { name: "twitter:card", content: "summary_large_image" },
          ...(royal.heroImage.startsWith("https://")
            ? [
                { property: "og:image", content: royal.heroImage },
                { name: "twitter:image", content: royal.heroImage },
              ]
            : []),
        ],
      };
    }
    return {
      meta: [
        { title: "المغني لايف — بث مباشر" },
        {
          name: "description",
          content: "شاهد القنوات المباشرة داخل المغني لايف بواجهة عربية سريعة وواضحة.",
        },
        { property: "og:title", content: "المغني لايف — بث مباشر" },
        {
          property: "og:description",
          content: "مشاهدة القنوات المباشرة من مشغّل واحد داخل الموقع.",
        },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: HomePage,
});

function HomePage() {
  const shell = Route.useLoaderData();
  const { data: platform } = useSuspenseQuery(royalConfigQuery);
  return shell.isRoyalHost ? <RoyalHome /> : <LiveConsole themeStyle={royalThemeStyle(platform)} />;
}
