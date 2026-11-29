import { createFileRoute } from "@tanstack/react-router";
import { RoyalHome } from "@/components/royal-home";
import { royalConfigQuery } from "@/lib/royal-config-query";

export const Route = createFileRoute("/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(royalConfigQuery),
  head: ({ loaderData }) => ({
    meta: [
      { title: `${loaderData?.brand ?? "almoghani"} — البث والترفيه والإبداع` },
      {
        name: "description",
        content: "منصة almoghani للبث والقنوات والأفلام والذكاء الاصطناعي والدردشة.",
      },
      {
        property: "og:title",
        content: `${loaderData?.brand ?? "almoghani"} — البث والترفيه والإبداع`,
      },
      {
        property: "og:description",
        content: "منصة almoghani للبث والقنوات والأفلام والذكاء الاصطناعي والدردشة.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      ...(loaderData?.heroImage.startsWith("https://")
        ? [
            { property: "og:image", content: loaderData.heroImage },
            { name: "twitter:image", content: loaderData.heroImage },
          ]
        : []),
    ],
  }),
  component: RoyalHome,
});
