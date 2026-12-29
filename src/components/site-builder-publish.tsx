import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Copy, ExternalLink, Globe, Loader2, Pencil, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { useMember } from "./member-provider";
import type { SiteBuilderOptions } from "@/lib/site-builder";
import { builderSiteUrl } from "@/lib/site-builder-publishing";
import { getBuilderSite, listBuilderSites, saveBuilderSite } from "@/lib/site-builder-publishing.functions";

export default function SiteBuilderPublish({ options, siteId, onSiteId, onLoad }: {
  options: SiteBuilderOptions; siteId: string | null; onSiteId: (id: string | null) => void; onLoad: (options: SiteBuilderOptions) => void;
}) {
  const { user, ready } = useMember();
  const queryClient = useQueryClient();
  const list = useServerFn(listBuilderSites);
  const save = useServerFn(saveBuilderSite);
  const load = useServerFn(getBuilderSite);
  const [confirm, setConfirm] = useState<"publish" | "unpublish" | null>(null);
  const [copied, setCopied] = useState(false);
  const key = ["builder-sites", user?.id] as const;
  const sites = useQuery({ queryKey: key, queryFn: () => list(), enabled: ready && !!user });
  const selected = sites.data?.find((site) => site.id === siteId);
  const saveMutation = useMutation({
    mutationFn: save,
    onSuccess: (site) => {
      if (!user) return;
      onSiteId(site.id);
      setConfirm(null);
      toast.success(site.published ? "تم نشر موقعك وحفظه. الرابط جاهز للمشاركة." : "أُلغي النشر وتوقف الرابط. تصميمك محفوظ.");
      void queryClient.invalidateQueries({ queryKey: key });
    },
  });
  const loadMutation = useMutation({
    mutationFn: load,
    onSuccess: (site) => { onSiteId(site.id); onLoad(site.options); setConfirm(null); toast.success("تم فتح تصميمك المحفوظ للتعديل."); },
  });
  const busy = saveMutation.isPending || loadMutation.isPending;
  const url = selected ? builderSiteUrl(selected.slug) : "";
  const error = saveMutation.error ?? loadMutation.error;
  return <section className="sb-publish" aria-label="نشر الموقع">
    <div className="sb-publish-heading"><Globe size={22} /><div><h3>انشر موقعك برابط خاص</h3><p className="sb-hint">رابط مستقل داخل almoghani.net. تعديلاتك تظهر للزوار بعد الضغط على «تحديث الموقع المنشور».</p></div></div>
    {!ready ? <p role="status">جارٍ التحقق من الحساب…</p> : !user ? <>
      <p className="sb-hint">التصميم والمعاينة ونسخ الكود بدون تسجيل. سجّل الدخول للنشر وحفظ مواقعك باسمك. النشر لا يستخدم الذكاء ولا يخصم رصيد ذكاء.</p>
      <Link className="sb-btn" to="/auth" target="_blank" rel="noopener">تسجيل الدخول للنشر</Link>
    </> : <>
      <p className="sb-hint">النشر لا يستخدم الذكاء. يُحفظ الموقع ضمن مساحة موقع المغني؛ بحد 50 موقعًا لكل حساب.</p>
      {selected && <p className="sb-hint">الموقع الحالي: <strong>{selected.title}</strong> — {selected.published ? "منشور" : "غير منشور"}</p>}
      {url && <>
        <label className="sb-field"><span>رابط موقعك</span><input type="url" dir="ltr" readOnly value={url} /></label>
        <div className="sb-row">
          {selected?.published && <a className="sb-btn sb-ghost" href={url} target="_blank" rel="noopener noreferrer"><ExternalLink size={16} /> فتح الموقع المنشور</a>}
          <button className="sb-btn sb-ghost" type="button" onClick={async () => { try { await navigator.clipboard.writeText(url); setCopied(true); toast.success("تم نسخ رابط الموقع"); } catch { toast.error("تعذّر النسخ. انسخ الرابط من الخانة."); } }}>{copied ? <Check size={16} /> : <Copy size={16} />} نسخ رابط الموقع</button>
        </div>
      </>}
      <div className="sb-row">
        <button className="sb-btn" type="button" disabled={busy || sites.isPending || sites.isError} onClick={() => { saveMutation.reset(); loadMutation.reset(); setConfirm("publish"); }}>
          {saveMutation.isPending ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />} {selected?.published ? "تحديث الموقع المنشور" : "نشر الموقع"}
        </button>
        {selected?.published && <button className="sb-btn sb-ghost" type="button" disabled={busy} onClick={() => { saveMutation.reset(); setConfirm("unpublish"); }}><X size={16} /> إلغاء النشر</button>}
      </div>
      {confirm && <div className="sb-publish-confirm" role="group" aria-label="تأكيد النشر">
        <p>{confirm === "publish" ? "سيظهر عنوان موقعك وصوره ونصوصه وروابطه لأي شخص يفتح الرابط. تأكد أنها مناسبة للنشر ولا تحتوي على بيانات خاصة." : "سيتوقف رابط الموقع عن العرض للجميع، ويبقى التصميم محفوظًا في حسابك."}</p>
        <div className="sb-row">
          <button className="sb-btn" type="button" disabled={busy} onClick={() => saveMutation.mutate({ data: { id: siteId, options: { ...options }, publish: confirm === "publish" } })}>{busy ? "جارٍ الحفظ…" : confirm === "publish" ? "تأكيد ونشر للجميع" : "تأكيد إلغاء النشر"}</button>
          <button className="sb-btn sb-ghost" type="button" disabled={busy} onClick={() => setConfirm(null)}>رجوع</button>
        </div>
      </div>}
      {error && <p className="sb-error" role="alert">{error instanceof Error && !error.message.includes("Unauthorized") ? error.message : "تعذّر إتمام العملية. تحقق من تسجيل الدخول وحاول مجددًا."}</p>}
      <h4 className="sb-sub">مواقعي المحفوظة</h4>
      {sites.isPending && <p role="status">جارٍ تحميل مواقعك…</p>}
      {sites.isError && <><p className="sb-error" role="alert">تعذّر تحميل مواقعك.</p><button type="button" className="sb-btn sb-ghost" onClick={() => void sites.refetch()}>إعادة المحاولة</button></>}
      {sites.isSuccess && !sites.data.length && <p className="sb-hint">لم تنشر موقعًا بعد. صمّم موقعك ثم اضغط «نشر الموقع».</p>}
      <div className="sb-list">
        {sites.data?.map((site) => <div className="sb-saved-site" key={site.id}>
          <div><strong dir="auto">{site.title}</strong><small>{site.published ? "منشور" : "غير منشور"}</small></div>
          <button className="sb-btn sb-ghost" type="button" disabled={busy} onClick={() => { if (window.confirm("فتح الموقع المحفوظ سيستبدل التعديلات الحالية في المعاينة. هل تريد المتابعة؟")) loadMutation.mutate({ data: { id: site.id } }); }}><Pencil size={16} /> تعديل {site.title}</button>
        </div>)}
      </div>
    </>}
  </section>;
}
