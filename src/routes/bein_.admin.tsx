import { createFileRoute } from "@tanstack/react-router";
import { OwnerOnly } from "@/components/owner-only";
import { SiteAdminHome } from "@/components/site-admin-home";

export const Route = createFileRoute("/bein_/admin")({
  ssr: false,
  staticData: { sitemap: false },
  head: () => ({ meta: [
    { title: "لوحة بي ان سبورت — المغني" },
    { name: "description", content: "صفحة إدارة مستقلة لموقع بي ان سبورت." },
    { property: "og:title", content: "لوحة بي ان سبورت — المغني" },
    { property: "og:description", content: "صفحة إدارة مستقلة لموقع بي ان سبورت." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex,nofollow" },
  ] }),
  component: () => <OwnerOnly><SiteAdminHome siteId="bein" /></OwnerOnly>,
});
