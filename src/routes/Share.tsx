import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/Share")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "مشاركة الشاشة — المغني" },
      { name: "description", content: "واجهة مشاركة الشاشة المرفقة، مع تبويبي المضيف والضيف وطلب الموافقة." },
      { property: "og:title", content: "مشاركة الشاشة — المغني" },
      { property: "og:description", content: "واجهة مشاركة الشاشة المرفقة، مع تبويبي المضيف والضيف وطلب الموافقة." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SharePage,
});

function SharePage() {
  return (
    <iframe
      src="/share-page.html"
      title="نظام التحكم عن بُعد"
      allow="display-capture 'self'"
      className="fixed inset-0 h-full w-full border-0 bg-background"
      style={{ height: "100dvh", zIndex: 50 }}
    />
  );
}