import { createFileRoute } from "@tanstack/react-router";
import { OwnerOnly } from "@/components/owner-only";
import { SiteAdminHome } from "@/components/site-admin-home";
export const Route = createFileRoute("/100_/admin")({
  ssr: false,
  staticData: { sitemap: false },
  head: () => ({ meta: [
    { title: "لوحة خصائص الأصوات — المغني" },
    { name: "description", content: "صفحة إدارة مستقلة لموقع خصائص الأصوات." },
    { property: "og:title", content: "لوحة خصائص الأصوات — المغني" },
    { property: "og:description", content: "صفحة إدارة مستقلة لموقع خصائص الأصوات." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex,nofollow" },
  ] }),
  component: () => <OwnerOnly><SiteAdminHome siteId="100" /></OwnerOnly>,
});
