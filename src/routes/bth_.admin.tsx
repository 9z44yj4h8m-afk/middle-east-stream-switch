import { createFileRoute } from "@tanstack/react-router";
import { OwnerOnly } from "@/components/owner-only";
import { SiteAdminHome } from "@/components/site-admin-home";

export const Route = createFileRoute("/bth_/admin")({
  ssr: false,
  staticData: { sitemap: false },
  head: () => ({ meta: [
    { title: "لوحة البث المباشر — المغني" },
    { name: "description", content: "صفحة إدارة مستقلة لموقع البث المباشر." },
    { property: "og:title", content: "لوحة البث المباشر — المغني" },
    { property: "og:description", content: "صفحة إدارة مستقلة لموقع البث المباشر." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex,nofollow" },
  ] }),
  component: () => <OwnerOnly><SiteAdminHome siteId="live" /></OwnerOnly>,
});
