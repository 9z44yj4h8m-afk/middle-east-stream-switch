import { createFileRoute } from "@tanstack/react-router";
import { OwnerOnly } from "@/components/owner-only";
import { SiteAdminHome } from "@/components/site-admin-home";
export const Route = createFileRoute("/voice-chat_/admin")({
  ssr: false,
  staticData: { sitemap: false },
  head: () => ({ meta: [
    { title: "لوحة الدردشة الصوتية — المغني" },
    { name: "description", content: "صفحة إدارة مستقلة لموقع الدردشة الصوتية." },
    { property: "og:title", content: "لوحة الدردشة الصوتية — المغني" },
    { property: "og:description", content: "صفحة إدارة مستقلة لموقع الدردشة الصوتية." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex,nofollow" },
  ] }),
  component: () => <OwnerOnly><SiteAdminHome siteId="voice-chat" /></OwnerOnly>,
});
