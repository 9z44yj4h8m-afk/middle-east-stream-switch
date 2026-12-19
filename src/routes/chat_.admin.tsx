import { createFileRoute } from "@tanstack/react-router";
import { OwnerOnly } from "@/components/owner-only";
import { SiteAdminHome } from "@/components/site-admin-home";

export const Route = createFileRoute("/chat_/admin")({
  ssr: false,
  staticData: { sitemap: false },
  head: () => ({ meta: [
    { title: "لوحة الشات — المغني" },
    { name: "description", content: "صفحة إدارة مستقلة لموقع الشات." },
    { property: "og:title", content: "لوحة الشات — المغني" },
    { property: "og:description", content: "صفحة إدارة مستقلة لموقع الشات." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex,nofollow" },
  ] }),
  component: () => <OwnerOnly><SiteAdminHome siteId="chat" /></OwnerOnly>,
});
