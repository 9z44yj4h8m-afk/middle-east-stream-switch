import { ClientOnly, createFileRoute, useNavigate } from "@tanstack/react-router";
import { Suspense, lazy } from "react";

const DesignStudio = lazy(() => import("@/components/design-studio"));
const loading = <div dir="rtl" className="grid min-h-dvh place-items-center text-muted-foreground">جارٍ فتح الاستوديو…</div>;

export const Route = createFileRoute("/studio")({
  staticData: { sitemap: true },
  validateSearch: (search): { c?: string } => {
    const c = search["c"];
    return typeof c === "string" && /^[0-9a-f-]{36}$/i.test(c) ? { c } : {};
  },
  head: () => ({
    meta: [
      { title: "استوديو المغني — شات ذكاء اصطناعي للتصميم والبرمجة" },
      { name: "description", content: "اطلب تصميمًا أو كودًا بالعربية، ارفع صورة مرجعية أو ملفاتك، وشاهد النتيجة في معاينة حية مع سجل نسخ يمكن الرجوع إليه." },
      { property: "og:title", content: "استوديو المغني — شات ذكاء اصطناعي للتصميم والبرمجة" },
      { property: "og:description", content: "شات عربي يصمم ويبرمج من وصفك وصورك وملفاتك، بمعاينة حية وعرض للكود وسجل نسخ." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: StudioRoute,
});

function StudioRoute() {
  const { c } = Route.useSearch();
  const navigate = useNavigate({ from: "/studio" });
  return (
    <ClientOnly fallback={loading}>
      <Suspense fallback={loading}>
        <DesignStudio chatId={c ?? null} onChat={(id) => void navigate({ to: ".", search: id ? { c: id } : {}, replace: true })} />
      </Suspense>
    </ClientOnly>
  );
}
