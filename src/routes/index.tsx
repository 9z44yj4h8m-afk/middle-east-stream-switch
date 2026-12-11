import { createFileRoute } from "@tanstack/react-router";
import { RoyalHome } from "@/components/royal-home";
import { royalConfigQuery, siteShellModeQuery } from "@/lib/royal-config-query";

export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  loader: async ({ context }) => {
    const shell = await context.queryClient.ensureQueryData(siteShellModeQuery);
    await context.queryClient.ensureQueryData(royalConfigQuery);
    return shell;
  },
  head: ({ loaderData }) => {
    if (loaderData?.platform) {
      const royal = loaderData.platform;
      return {
        links: [{ rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700;800;900&family=Outfit:wght@600;700;800;900&display=swap" }],
        meta: [
          { title: `${royal.brand} LIVE — غرفة البث الشخصي` },
          {
            name: "description",
            content: "منصة almoghani للبث والقنوات والأفلام والذكاء الاصطناعي والدردشة.",
          },
          { property: "og:title", content: `${royal.brand} LIVE — غرفة البث الشخصي` },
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
  return <RoyalHome />;
}
