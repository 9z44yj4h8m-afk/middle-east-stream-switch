import { createFileRoute } from "@tanstack/react-router";
import { OwnerOnly } from "@/components/owner-only";
import { SiteAdminHome } from "@/components/site-admin-home";

export const Route = createFileRoute("/Share_/admin")({
  ssr: false,
  staticData: { sitemap: false },
  head: () => ({ meta: [
    { title: "لوحة مشاركة الشاشة — المغني" },
    { name: "description", content: "صفحة إدارة مستقلة لموقع مشاركة الشاشة." },
    { property: "og:title", content: "لوحة مشاركة الشاشة — المغني" },
    { property: "og:description", content: "صفحة إدارة مستقلة لموقع مشاركة الشاشة." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex,nofollow" },
  ] }),
  component: () => <OwnerOnly><SiteAdminHome siteId="share" /></OwnerOnly>,
});
