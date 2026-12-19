import { ClientOnly, createFileRoute } from "@tanstack/react-router";
import { Suspense, lazy } from "react";
import { CodeAccessGate } from "@/components/code-access-gate";

const CodeStudio = lazy(() => import("@/components/code-studio"));
const loading = <div dir="rtl" className="grid min-h-[60dvh] place-items-center text-muted-foreground">جارٍ فتح محرر الأكواد…</div>;

export const Route = createFileRoute("/code")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "محرر الأكواد — المغني" },
      { name: "description", content: "اكتب HTML وCSS وJavaScript وشاهد صفحتك مباشرة، مع حفظ المشاريع وتصديرها ونشرها ومساعد برمجي ذكي." },
      { property: "og:title", content: "محرر الأكواد — المغني" },
      { property: "og:description", content: "محرر أكواد بمعاينة مباشرة، ملفات ومجلدات، حفظ ونشر وتصدير ZIP ومساعد ذكي." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <ClientOnly fallback={loading}>
      <Suspense fallback={loading}>
        <CodeAccessGate><CodeStudio /></CodeAccessGate>
      </Suspense>
    </ClientOnly>
  ),
});
