import { createFileRoute } from "@tanstack/react-router";
import { OwnerOnly } from "@/components/owner-only";
import { SiteAdminHome } from "@/components/site-admin-home";

export const Route = createFileRoute("/mic_/admin")({
  ssr: false,
  staticData: { sitemap: false },
  head: () => ({ meta: [
    { title: "لوحة تحويل الصوت — المغني" },
    { name: "description", content: "صفحة إدارة مستقلة لموقع تحويل الصوت." },
    { property: "og:title", content: "لوحة تحويل الصوت — المغني" },
    { property: "og:description", content: "صفحة إدارة مستقلة لموقع تحويل الصوت." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex,nofollow" },
  ] }),
  component: () => <OwnerOnly><SiteAdminHome siteId="mic" /></OwnerOnly>,
});
