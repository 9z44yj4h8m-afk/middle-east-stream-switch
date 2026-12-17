import { createFileRoute } from "@tanstack/react-router";
import { SportSchedulePage, matchesQuery } from "@/components/sport-schedule";

export const Route = createFileRoute("/sport")({
  staticData: { sitemap: true },
  validateSearch: (search: Record<string, unknown>): { tab?: string } => typeof search["tab"] === "string" ? { tab: search["tab"] } : {},
  head: () => ({
    meta: [
      { title: "ALMOGHANI LIVE — جدول المباريات" },
      { name: "description", content: "جدول المباريات الجارية والقادمة والمنتهية والمواعيد والنتائج بتوقيت السعودية." },
      { property: "og:title", content: "ALMOGHANI LIVE — جدول المباريات" },
      { property: "og:description", content: "المباريات الجارية الآن ومواعيد القادمة ونتائج المنتهية بتوقيت السعودية." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(matchesQuery),
  errorComponent: ({ reset }) => <div dir="rtl" className="p-8 text-center"><p>تعذر تحميل جدول المباريات.</p><button onClick={reset}>إعادة المحاولة</button></div>,
  notFoundComponent: () => <p dir="rtl">جدول المباريات غير متاح.</p>,
  component: () => <SportSchedulePage />,
});
