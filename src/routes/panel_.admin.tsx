import { createFileRoute } from "@tanstack/react-router";
import { OwnerOnly } from "@/components/owner-only";
import { SiteAdminHome } from "@/components/site-admin-home";
export const Route = createFileRoute("/panel_/admin")({
  ssr: false,
  staticData: { sitemap: false },
  head: () => ({ meta: [
    { title: "لوحة مصمم اللوحات — المغني" },
    { name: "description", content: "صفحة إدارة مستقلة لموقع مصمم اللوحات." },
    { property: "og:title", content: "لوحة مصمم اللوحات — المغني" },
    { property: "og:description", content: "صفحة إدارة مستقلة لموقع مصمم اللوحات." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex,nofollow" },
  ] }),
  component: () => <OwnerOnly><SiteAdminHome siteId="panel" /></OwnerOnly>,
});
