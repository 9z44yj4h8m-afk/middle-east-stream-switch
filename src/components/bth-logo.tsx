import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { notifyBthPublicRefresh } from "@/lib/bth-webrtc";
import { BTH_LOGO_KEY, bthLogoStyle, defaultBthLogo, logoPositions, normalizeBthLogo, type BthLogo } from "@/lib/bth-logo";

const logoQueryKey = [BTH_LOGO_KEY];
function useBroadcastLogo() {
  const query = useQuery({ queryKey: logoQueryKey, queryFn: async () => {
    const { data, error } = await supabase.from("site_settings").select("value").eq("key", BTH_LOGO_KEY).maybeSingle();
    if (error) throw error;
    return normalizeBthLogo(data?.value);
  }, staleTime: 15000, refetchInterval: 30000 });
  return query;
}
export function BthLogoOverlay() {
  const { data } = useBroadcastLogo();
  return data?.image ? <img src={data.image} alt="شعار البث" width={data.size} height={data.size} style={bthLogoStyle(data)} /> : null;
}
export function BthLogoEditor() {
  const client = useQueryClient();
  const query = useBroadcastLogo();
  const [draft, setDraft] = useState<BthLogo>({ ...defaultBthLogo });
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [reading, setReading] = useState(false);
  useEffect(() => { if (query.data) setDraft(query.data); }, [query.data]);
  const save = useMutation({ mutationFn: async () => {
    const value = normalizeBthLogo(draft);
    const { error: writeError } = await supabase.from("site_settings").upsert({ key: BTH_LOGO_KEY, value, updated_at: new Date().toISOString() });
    if (writeError) throw writeError;
    return value;
  }, onSuccess: async value => { client.setQueryData(logoQueryKey, value); setError(""); setNotice("تم حفظ شعار البث."); await notifyBthPublicRefresh(); }, onError: () => { setNotice(""); setError("تعذر حفظ الشعار؛ حاول مرة أخرى."); } });
  async function upload(file: File | undefined) {
    if (!file) return;
    setNotice(""); setError("");
    if (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 5 * 1024 * 1024) { setError("اختر صورة PNG أو JPEG أو WebP بحجم أقل من 5 ميجابايت."); return; }
    setReading(true);
    const url = URL.createObjectURL(file);
    try {
      const image = new Image(); image.src = url; await image.decode();
      const scale = Math.min(1, 256 / Math.max(image.width, image.height));
      const canvas = document.createElement("canvas"); canvas.width = Math.max(1, Math.round(image.width * scale)); canvas.height = Math.max(1, Math.round(image.height * scale));
      const ctx = canvas.getContext("2d"); if (!ctx) throw new Error("canvas");
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      const encoded = canvas.toDataURL("image/png");
      if (encoded.length > 180000) throw new Error("large");
      setDraft(prev => ({ ...prev, image: encoded }));
    } catch { setError("تعذر قراءة الصورة؛ جرّب صورة أصغر."); }
    finally { URL.revokeObjectURL(url); setReading(false); }
  }
  return <section className="bth-panel-card" aria-labelledby="bth-logo-heading">
    <div className="bth-panel-head"><div><h2 id="bth-logo-heading">شعار على بث الشاشة</h2><p>اختر الصورة ومكانها من الاتجاهات الأربع، ثم احفظ لتظهر على شاشة البث للجميع.</p></div></div>
    <form className="bth-labels-form" onSubmit={e => { e.preventDefault(); setNotice(""); save.mutate(); }}>
      <div className="bth-labels-grid">
        <label className="bth-label-field"><span>رفع صورة الشعار</span><input type="file" accept="image/png,image/jpeg,image/webp" disabled={reading || save.isPending} onChange={e => { void upload(e.target.files?.[0]); e.target.value = ""; }} /></label>
        <label className="bth-label-field"><span>مكان الشعار</span><select className="bth-label-input" value={draft.position} onChange={e => setDraft(prev => ({ ...prev, position: e.target.value as BthLogo["position"] }))}>{Object.entries(logoPositions).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
        <label className="bth-label-field"><span>حجم الشعار: {draft.size}px</span><input aria-label="حجم الشعار" type="range" min="30" max="120" value={draft.size} onChange={e => setDraft(prev => ({ ...prev, size: Number(e.target.value) }))} /></label>
        <label className="bth-label-field"><span>زوايا الشعار</span><select className="bth-label-input" value={draft.corner} onChange={e => setDraft(prev => ({ ...prev, corner: e.target.value as BthLogo["corner"] }))}><option value="rounded">زوايا دائرية</option><option value="square">زوايا حادة</option><option value="rounded-lg">زوايا دائرية كبيرة</option></select></label>
      </div>
      <div aria-label="معاينة مكان شعار البث" style={{ position: "relative", aspectRatio: "16 / 9", background: "var(--background)", border: "1px solid var(--border)", overflow: "hidden", borderRadius: 12 }}>
        {draft.image ? <img src={draft.image} alt="معاينة شعار البث" width={draft.size} height={draft.size} style={bthLogoStyle(draft)} /> : <p style={{ padding: 24 }}>ارفع صورة لمعاينة مكان الشعار</p>}
      </div>
      <p>الشعار يظهر داخل مشغّل الموقع؛ لا يُدمج في ملف الفيديو أو نافذة صورة داخل صورة.</p>
      <div className="bth-labels-footer"><button className="bth-gold-btn" type="submit" disabled={query.isPending || query.isError || reading || save.isPending}>{save.isPending ? "جارٍ الحفظ…" : "حفظ شعار البث"}</button><button className="bth-action-btn bth-action-silver" type="button" disabled={!draft.image || save.isPending} onClick={() => { setDraft(prev => ({ ...prev, image: "" })); setNotice("اضغط حفظ شعار البث لتأكيد الحذف."); }}>حذف الشعار</button></div>
      {notice && <p role="status" className="bth-studio-notice">{notice}</p>}{(error || query.isError) && <p role="alert" className="bth-form-error">{error || "تعذر تحميل إعدادات الشعار."}</p>}
    </form>
  </section>;
}
