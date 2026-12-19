import { createFileRoute } from "@tanstack/react-router";
import { OwnerOnly } from "@/components/owner-only";
import { SiteAdminHome } from "@/components/site-admin-home";

export const Route = createFileRoute("/bth-dashboard_/admin")({
  ssr: false,
  staticData: { sitemap: false },
  head: () => ({ meta: [
    { title: "لوحة بث الشاشة — المغني" },
    { name: "description", content: "صفحة إدارة مستقلة لموقع بث الشاشة." },
    { property: "og:title", content: "لوحة بث الشاشة — المغني" },
    { property: "og:description", content: "صفحة إدارة مستقلة لموقع بث الشاشة." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex,nofollow" },
  ] }),
  component: () => <OwnerOnly><SiteAdminHome siteId="screen" /></OwnerOnly>,
});
