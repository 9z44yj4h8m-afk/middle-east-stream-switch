import { createFileRoute } from "@tanstack/react-router";
import { OwnerOnly } from "@/components/owner-only";
import { SiteAdminHome } from "@/components/site-admin-home";
export const Route = createFileRoute("/bedouin-drama_/admin")({
  ssr: false,
  staticData: { sitemap: false },
  head: () => ({ meta: [
    { title: "لوحة البدوية دراما — المغني" },
    { name: "description", content: "صفحة إدارة مستقلة لموقع البدوية دراما." },
    { property: "og:title", content: "لوحة البدوية دراما — المغني" },
    { property: "og:description", content: "صفحة إدارة مستقلة لموقع البدوية دراما." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex,nofollow" },
  ] }),
  component: () => <OwnerOnly><SiteAdminHome siteId="bedouin-drama" /></OwnerOnly>,
});
