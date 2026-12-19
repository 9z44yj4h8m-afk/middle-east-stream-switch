import { createFileRoute } from "@tanstack/react-router";
import { OwnerOnly } from "@/components/owner-only";
import { SiteAdminHome } from "@/components/site-admin-home";
export const Route = createFileRoute("/links_/admin")({
  ssr: false,
  staticData: { sitemap: false },
  head: () => ({ meta: [
    { title: "لوحة اختصار الروابط — المغني" },
    { name: "description", content: "صفحة إدارة مستقلة لموقع اختصار الروابط." },
    { property: "og:title", content: "لوحة اختصار الروابط — المغني" },
    { property: "og:description", content: "صفحة إدارة مستقلة لموقع اختصار الروابط." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex,nofollow" },
  ] }),
  component: () => <OwnerOnly><SiteAdminHome siteId="links" /></OwnerOnly>,
});
