import { createFileRoute } from "@tanstack/react-router";
import { OwnerOnly } from "@/components/owner-only";
import { SiteAdminHome } from "@/components/site-admin-home";
export const Route = createFileRoute("/sms_/admin")({
  ssr: false,
  staticData: { sitemap: false },
  head: () => ({ meta: [
    { title: "لوحة الرسائل — المغني" },
    { name: "description", content: "صفحة إدارة مستقلة لموقع الرسائل." },
    { property: "og:title", content: "لوحة الرسائل — المغني" },
    { property: "og:description", content: "صفحة إدارة مستقلة لموقع الرسائل." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex,nofollow" },
  ] }),
  component: () => <OwnerOnly><SiteAdminHome siteId="sms" /></OwnerOnly>,
});
