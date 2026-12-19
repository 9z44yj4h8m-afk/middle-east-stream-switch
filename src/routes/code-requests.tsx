import { ClientOnly, createFileRoute } from "@tanstack/react-router";
import { CodeAccessRequests } from "@/components/code-access-requests";

export const Route = createFileRoute("/code-requests")({
  staticData: { sitemap: false },
  validateSearch: (search: Record<string, unknown>): { token?: string } => {
    const token = search["token"];
    return typeof token === "string" && /^[0-9a-f]{64}$/.test(token) ? { token } : {};
  },
  head: () => ({
    meta: [
      { title: "طلبات اشتراك محرر الأكواد — المغني" },
      { name: "description", content: "صفحة صاحب الموقع للموافقة على طلبات اشتراك محرر الأكواد أو رفضها." },
      { property: "og:title", content: "طلبات اشتراك محرر الأكواد — المغني" },
      { property: "og:description", content: "الموافقة على طلبات اشتراك محرر الأكواد أو رفضها." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
      { name: "referrer", content: "no-referrer" },
    ],
  }),
  component: RequestsPage,
});

function RequestsPage() {
  const { token } = Route.useSearch();
  return <ClientOnly fallback={<p dir="rtl" className="p-6 text-muted-foreground">جارٍ تحميل الطلبات…</p>}><CodeAccessRequests token={token} /></ClientOnly>;
}
