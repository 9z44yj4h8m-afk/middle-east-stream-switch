import { createFileRoute } from "@tanstack/react-router";
import { OwnerOnly } from "@/components/owner-only";
import { SiteAdminHome } from "@/components/site-admin-home";

export const Route = createFileRoute("/live_/admin")({
  ssr: false,
  staticData: { sitemap: false },
  head: () => ({ meta: [
    { title: "لوحة القنوات المباشرة — المغني" },
    { name: "description", content: "صفحة إدارة مستقلة لموقع القنوات المباشرة." },
    { property: "og:title", content: "لوحة القنوات المباشرة — المغني" },
    { property: "og:description", content: "صفحة إدارة مستقلة لموقع القنوات المباشرة." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex,nofollow" },
  ] }),
  component: () => <OwnerOnly><SiteAdminHome siteId="channels" /></OwnerOnly>,
});
