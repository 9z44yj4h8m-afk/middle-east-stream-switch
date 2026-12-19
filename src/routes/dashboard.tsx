import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useMember } from "@/components/member-provider";
import { AdminPasswordLogin } from "@/components/admin/password-login";
import { OwnerHub } from "@/components/owner-hub";
import { supabase } from "@/integrations/supabase/client";

const title = "لوحة التحكم الموحدة — المغني";
const description = "لوحة واحدة للمالك تجمع لوحات الرئيسية والبث والقنوات والأصوات ومحرر الأكواد ومشاركة الشاشة.";

export const Route = createFileRoute("/dashboard")({
  staticData: { sitemap: false },
  ssr: false,
  validateSearch: (search: Record<string, unknown>): { s?: string; p?: string } => ({
    ...(typeof search["s"] === "string" ? { s: search["s"] } : {}),
    ...(typeof search["p"] === "string" ? { p: search["p"] } : {}),
  }),
  head: () => ({ meta: [
    { title },
    { name: "description", content: description },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex,nofollow" },
  ] }),
  component: DashboardPage,
});

function DashboardPage() {
  const { s, p } = Route.useSearch();
  const { user, ready } = useMember();
  const [checked, setChecked] = useState<{ userId: string; admin: boolean } | null>(null);
  useEffect(() => {
    let active = true;
    if (user) void supabase.rpc("has_role", { _user_id: user.id, _role: "admin" }).then(({ data, error }) => { if (active) setChecked({ userId: user.id, admin: !error && data === true }); });
    return () => { active = false; };
  }, [user]);
  if (!ready || (user && checked?.userId !== user.id)) return <div className="owner-panel grid min-h-dvh place-items-center" role="status">جارٍ التحقق…</div>;
  if (!user || !checked?.admin) return <div className="owner-panel min-h-dvh"><AdminPasswordLogin /></div>;
  return <OwnerHub sectionId={s} panelId={p} />;
}
