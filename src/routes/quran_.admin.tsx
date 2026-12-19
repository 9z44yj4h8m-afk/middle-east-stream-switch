import { createFileRoute } from "@tanstack/react-router";
import { OwnerOnly } from "@/components/owner-only";
import { SiteAdminHome } from "@/components/site-admin-home";
export const Route = createFileRoute("/quran_/admin")({
  ssr: false,
  staticData: { sitemap: false },
  head: () => ({ meta: [
    { title: "لوحة القرآن الكريم — المغني" },
    { name: "description", content: "صفحة إدارة مستقلة لموقع القرآن الكريم." },
    { property: "og:title", content: "لوحة القرآن الكريم — المغني" },
    { property: "og:description", content: "صفحة إدارة مستقلة لموقع القرآن الكريم." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex,nofollow" },
  ] }),
  component: () => <OwnerOnly><SiteAdminHome siteId="quran" /></OwnerOnly>,
});
