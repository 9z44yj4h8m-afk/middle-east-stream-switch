import { createFileRoute } from "@tanstack/react-router";
import { OwnerOnly } from "@/components/owner-only";
import { SiteAdminHome } from "@/components/site-admin-home";

export const Route = createFileRoute("/call_/admin")({
  ssr: false,
  staticData: { sitemap: false },
  head: () => ({ meta: [
    { title: "لوحة اتصال صوت وصورة — المغني" },
    { name: "description", content: "صفحة إدارة مستقلة لموقع اتصال صوت وصورة." },
    { property: "og:title", content: "لوحة اتصال صوت وصورة — المغني" },
    { property: "og:description", content: "صفحة إدارة مستقلة لموقع اتصال صوت وصورة." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex,nofollow" },
  ] }),
  component: () => <OwnerOnly><SiteAdminHome siteId="call" /></OwnerOnly>,
});
