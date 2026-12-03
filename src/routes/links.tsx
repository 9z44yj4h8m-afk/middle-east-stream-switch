import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useMember } from "@/components/member-provider";
import { AdminPasswordLogin } from "@/components/admin/password-login";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/links")({
  staticData: { sitemap: false },
  ssr: false,
  head: () => ({ meta: [
    { title: "اختصار الروابط — ALMOGHANI" },
    { name: "description", content: "اختصر روابطك على نطاق almoghani.net." },
    { property: "og:title", content: "اختصار الروابط — ALMOGHANI" },
    { property: "og:description", content: "روابط قصيرة باسم موقع المغني." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex,nofollow" },
  ] }),
  component: LinksPage,
});

type Row = { id: string; code: string; target_url: string; clicks: number };
const BASE = "https://almoghani.net/s/";
const randomCode = () => Math.random().toString(36).slice(2, 8);

function LinksPage() {
  const { user, ready } = useMember();
  const [checked, setChecked] = useState<{ userId: string; admin: boolean } | null>(null);
  useEffect(() => {
    let active = true;
    if (user) void supabase.rpc("has_role", { _user_id: user.id, _role: "admin" }).then(({ data, error }) => { if (active) setChecked({ userId: user.id, admin: !error && data === true }); });
    return () => { active = false; };
  }, [user]);
  if (!ready || (user && checked?.userId !== user.id)) return <div className="owner-panel grid min-h-dvh place-items-center" role="status">جارٍ التحقق…</div>;
  if (!user || !checked?.admin) return <div className="owner-panel min-h-dvh"><AdminPasswordLogin /></div>;
  return <Shortener />;
}

function Shortener() {
  const [rows, setRows] = useState<Row[]>([]);
  const [url, setUrl] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const load = async () => {
    const { data } = await supabase.from("short_links").select("id,code,target_url,clicks").order("created_at", { ascending: false });
    setRows(data ?? []);
  };
  useEffect(() => { void load(); }, []);
  const copy = (c: string) => { void navigator.clipboard.writeText(BASE + c); toast.success("تم نسخ الرابط"); };
  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    let target = url.trim();
    if (!/^https?:\/\//i.test(target)) target = "https://" + target;
    const c = code.trim() || randomCode();
    if (!/^[A-Za-z0-9_-]{2,40}$/.test(c)) { toast.error("الاسم المختصر: حروف إنجليزية وأرقام فقط"); return; }
    setBusy(true);
    const { error } = await supabase.from("short_links").insert({ code: c, target_url: target });
    setBusy(false);
    if (error) { toast.error(error.code === "23505" ? "هذا الاسم مستخدم، اختر غيره" : "تعذر الحفظ، تأكد من الرابط"); return; }
    setUrl(""); setCode(""); copy(c); void load();
  };
  const remove = async (id: string) => { await supabase.from("short_links").delete().eq("id", id); void load(); };
  return (
    <main dir="rtl" className="owner-panel min-h-dvh p-4">
      <div className="mx-auto max-w-2xl space-y-5">
        <h1 className="text-2xl font-bold text-primary">اختصار الروابط</h1>
        <form onSubmit={add} className="space-y-3 rounded-xl border border-primary/40 bg-card p-4">
          <label className="block text-sm">الرابط الطويل
            <input aria-label="الرابط الطويل" required value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://..." dir="ltr" className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2" />
          </label>
          <label className="block text-sm">الاسم المختصر (اختياري)
            <div dir="ltr" className="mt-1 flex items-center rounded-md border border-input bg-background">
              <span className="shrink-0 px-2 text-xs text-muted-foreground">almoghani.net/s/</span>
              <input aria-label="الاسم المختصر" value={code} onChange={(e) => setCode(e.target.value)} className="min-w-0 flex-1 bg-transparent px-2 py-2 outline-hidden" />
            </div>
          </label>
          <button disabled={busy} className="w-full rounded-md bg-primary px-4 py-2 font-bold text-primary-foreground">اختصر وانسخ</button>
        </form>
        <ul className="space-y-2">
          {rows.map((r) => (
            <li key={r.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 rounded-lg border border-border bg-card p-3">
              <div className="min-w-0" dir="ltr">
                <div className="truncate font-bold text-primary">almoghani.net/s/{r.code}</div>
                <div className="truncate text-xs text-muted-foreground">{r.target_url}</div>
                <div className="text-xs text-muted-foreground" dir="rtl">الزيارات: {r.clicks}</div>
              </div>
              <div className="flex shrink-0 gap-2 self-center">
                <button onClick={() => copy(r.code)} className="rounded-md border border-primary px-3 py-1 text-sm">نسخ</button>
                <button onClick={() => void remove(r.id)} className="rounded-md border border-destructive px-3 py-1 text-sm text-destructive">حذف</button>
              </div>
            </li>
          ))}
          {rows.length === 0 && <li className="text-center text-sm text-muted-foreground">لا توجد روابط بعد</li>}
        </ul>
      </div>
    </main>
  );
}
