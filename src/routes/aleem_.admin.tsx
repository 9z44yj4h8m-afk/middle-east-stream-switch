import { createFileRoute } from "@tanstack/react-router";
import { OwnerOnly } from "@/components/owner-only";
import { SiteAdminHome } from "@/components/site-admin-home";
export const Route = createFileRoute("/aleem_/admin")({
  ssr: false,
  staticData: { sitemap: false },
  head: () => ({ meta: [
    { title: "لوحة عليم العقارية — المغني" },
    { name: "description", content: "صفحة إدارة مستقلة لموقع عليم العقارية." },
    { property: "og:title", content: "لوحة عليم العقارية — المغني" },
    { property: "og:description", content: "صفحة إدارة مستقلة لموقع عليم العقارية." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex,nofollow" },
  ] }),
  component: () => <OwnerOnly><SiteAdminHome siteId="aleem" /></OwnerOnly>,
});
