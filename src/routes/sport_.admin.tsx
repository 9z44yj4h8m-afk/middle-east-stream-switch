import { createFileRoute } from "@tanstack/react-router";
import { OwnerOnly } from "@/components/owner-only";
import { SiteAdminHome } from "@/components/site-admin-home";
export const Route = createFileRoute("/sport_/admin")({
  ssr: false,
  staticData: { sitemap: false },
  head: () => ({ meta: [
    { title: "لوحة المباريات — المغني" },
    { name: "description", content: "صفحة إدارة مستقلة لموقع المباريات." },
    { property: "og:title", content: "لوحة المباريات — المغني" },
    { property: "og:description", content: "صفحة إدارة مستقلة لموقع المباريات." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex,nofollow" },
  ] }),
  component: () => <OwnerOnly><SiteAdminHome siteId="sport" /></OwnerOnly>,
});
