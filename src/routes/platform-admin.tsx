import { createFileRoute } from "@tanstack/react-router";
import { RoyalDashboard } from "@/components/admin/royal-dashboard";
import { royalConfigQuery } from "@/lib/royal-config-query";
export const Route = createFileRoute("/platform-admin")({
  staticData: { sitemap: false },
  ssr: false,
  validateSearch: (search: Record<string, unknown>): { applyTemplate?: string } =>
    typeof search["applyTemplate"] === "string" ? { applyTemplate: search["applyTemplate"] } : {},
  loader: ({ context }) => context.queryClient.ensureQueryData(royalConfigQuery),
  head: () => ({
    meta: [
      { title: "almoghani — لوحة الهوية والمحتوى" },
      {
        name: "description",
        content: "لوحة مالك almoghani لتعديل الهوية والشعار والتطبيق والأقسام والأزرار.",
      },
      { property: "og:title", content: "almoghani — لوحة الهوية والمحتوى" },
      {
        property: "og:description",
        content: "إدارة الموقع واسم وأيقونة التطبيق والمحتوى من لوحة واحدة.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: PlatformAdminRoute,
});

function PlatformAdminRoute() {
  const { applyTemplate } = Route.useSearch();
  return <RoyalDashboard {...(applyTemplate ? { initialTemplate: applyTemplate } : {})} />;
}
