import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, Eye, LogOut, Mic, Radio, Save, Sparkles, Volume2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useMember } from "@/components/member-provider";
import { Button } from "@/components/ui/button";
import { ScheduleManager } from "@/components/admin/schedule-manager";
import { ContentManager } from "@/components/admin/content-manager";
import { SectionEditor } from "@/components/admin/section-editor";
import { AdminPasswordLogin } from "@/components/admin/password-login";
import { SiteAdminHome } from "@/components/site-admin-home";
import { EasyChannelPanel } from "@/components/admin/easy-channel-panel";
import { MovieManager } from "@/components/admin/movie-manager";
import { MicVoiceChanger } from "@/components/admin/mic-voice-changer";
import { VoicePanelEditor } from "@/components/admin/voice-panel-editor";
import { CoreLinksHub, StudioBrandingAndThemePanel } from "@/components/admin/studio-theme-panel";
import { StudioBroadcastAndTickerPanel } from "@/components/admin/studio-broadcast-panel";
import { StudioLayoutBuilderPanel } from "@/components/admin/studio-layout-panel";
import { StudioSecurityAndBackupPanel } from "@/components/admin/studio-security-backup";
import { CHAT_ADMIN_SECTIONS } from "@/components/admin/chat-tab";
import { refreshSiteContent } from "@/lib/content-updates";
import { royalThemeStyle } from "@/components/royal-home";
import {
  defaultRoyalConfig,
  resolveRouteBrand,
  RoyalConfigSchema,
  royalLogoShapeRadius,
  writeRoyalLocalCache,
  type RoyalConfig,
} from "@/lib/royal-config";
import { royalConfigQuery, siteShellModeQuery } from "@/lib/royal-config-query";
import { saveRoyalConfig } from "@/lib/royal-config.functions";

import { movies as baseMovies } from "@/lib/movies";
import { listMembers, listRoles, setMemberRole, findMemberByEmail, createMember, setMemberPassword } from "@/lib/admin.functions";
import {
  useSiteConfig, useCatalog, applyMovieConfig,
  useHiddenMovies,
  siteFonts, designColorFields, defaultTexts, defaultContacts, defaultDesign, defaultAd, defaultTicker, type SiteTexts, safeLibraryLink, safeHttpsImage, type SiteContacts, type SiteDesign, type SiteAd, type SiteTicker,
} from "@/lib/site-config";

const ADMIN_SECTIONS = [
  { id: "links", label: "الروابط الخمسة الأساسية", kind: "studio" as const },
  { id: "branding", label: "الهوية والشعارات والألوان والخطوط", kind: "studio" as const },
  { id: "broadcast", label: "شاشة البث والشريط المتحرك", kind: "studio" as const },
  { id: "layout", label: "الهيدر والهيرو والبنرات والأقسام", kind: "studio" as const },
  { id: "security", label: "رمز الدخول والنسخ الاحتياطي", kind: "studio" as const },
  { id: "voice-100", label: "إعدادات الأصوات (/100)", kind: "component" as const, content: EmbeddedVoice100 },
  { id: "mic-studio", label: "المايك وتحويل الصوت (/mic)", kind: "component" as const, content: EmbeddedMicStudio },
  { id: "sections", label: "الصور وترتيب الأقسام", kind: "component" as const, content: SectionEditor },
  { id: "channels", label: "القنوات (/live)", kind: "component" as const, content: AdminChannels },
  { id: "movies", label: "الأفلام", kind: "component" as const, content: MovieManager },
  { id: "content", label: "الإضافة الجماعية", kind: "component" as const, content: ContentManager },
  { id: "schedule", label: "مواعيد البث", kind: "component" as const, content: ScheduleManager },
  { id: "members", label: "الأعضاء والصلاحيات", kind: "component" as const, content: MembersTab },
  { id: "settings", label: "إعدادات الموقع", kind: "component" as const, content: SiteSettingsTab },
  { id: "texts", label: "النصوص والتواصل", kind: "component" as const, content: TextsTab },
  { id: "design", label: "تصميم الصفحات الإضافية", kind: "component" as const, content: DesignTab },
  { id: "ads", label: "الإعلان والشريط الإضافي", kind: "component" as const, content: AdsTab },
  { id: "overview", label: "الإحصاءات", kind: "component" as const, content: OverviewTab },
  ...CHAT_ADMIN_SECTIONS.map((section) => ({ ...section, id: `chat-${section.id}`, kind: "component" as const })),
  { id: "tools", label: "أدوات البث والذكاء", kind: "component" as const, content: ConnectedTools },
];

export const Route = createFileRoute("/admin")({
  staticData: { sitemap: false },
  ssr: false,
  validateSearch: (s: Record<string, unknown>): { tab?: string | undefined } => ({ tab: typeof s["tab"] === "string" ? s["tab"] : undefined }),
  head: () => ({ meta: [
    { title: "لوحة التحكم — المغني" },
    { name: "description", content: "لوحة تحكم مالك موقع المغني لايف." },
    { property: "og:title", content: "لوحة التحكم — المغني" },
    { property: "og:description", content: "إدارة القنوات والأفلام والأعضاء والتصميم." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ],
  }),
  component: AdminPage,
});

const input = "h-11 w-full rounded-lg border border-border bg-card px-3 text-foreground outline-none focus:border-primary";

function AdminPage() {
  const { user, ready } = useMember();
  const { tab } = Route.useSearch();
  const { data: platform } = useQuery(royalConfigQuery);
  const queryClient = useQueryClient();
  const savePlatform = useServerFn(saveRoyalConfig);
  const [admin, setAdmin] = useState<boolean | null>(null);
  const [draft, setDraft] = useState<RoyalConfig>(() => structuredClone(platform ?? defaultRoyalConfig));
  const [saved, setSaved] = useState<RoyalConfig>(() => structuredClone(platform ?? defaultRoyalConfig));
  const [localImages, setLocalImages] = useState<Record<string, string>>({});
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!platform) return;
    setSaved(structuredClone(platform));
    setDraft((prev) => (JSON.stringify(prev) === JSON.stringify(saved) ? structuredClone(platform) : prev));
  }, [platform]);

  useEffect(() => { setAdmin(null); if (user) void supabase.rpc("claim_owner_admin").then(({ data }) => setAdmin(!!data)); }, [user]);
  useEffect(() => {
    if (admin && tab) document.getElementById(`admin-${tab}`)?.scrollIntoView({ block: "start" });
  }, [admin, tab]);

  if (!ready) return null;
  if (!user) return <AdminPasswordLogin />;
  if (admin === null) return <Center>جارٍ التحقق…</Center>;
  if (!admin) return <AdminPasswordLogin />;
  if (!tab) return <SiteAdminHome siteId="home" />;
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);
  const adminLogo = localImages[draft.logo] || resolveRouteBrand(draft, "/admin").headerLogo;

  async function handleSaveAll() {
    const parsed = RoyalConfigSchema.safeParse(draft);
    if (!parsed.success) {
      const err = `راجع الإعدادات: ${parsed.error.issues[0]?.message ?? "قيمة غير صالحة"}`;
      setNotice(err);
      toast.error(err);
      return;
    }
    setSaving(true);
    setNotice("");
    try {
      await savePlatform({ data: parsed.data });
      setSaved(parsed.data);
      queryClient.setQueryData(royalConfigQuery.queryKey, parsed.data);
      queryClient.setQueryData(siteShellModeQuery.queryKey, (prev) =>
        prev ? { ...prev, platform: parsed.data } : prev,
      );
      writeRoyalLocalCache(parsed.data);
      await refreshSiteContent(queryClient);
      setNotice("تم حفظ وتطبيق جميع التعديلات فوريًا على الروابط الخمسة ✓");
      toast.success("تم حفظ وتطبيق الكل فوريًا ✓");
    } catch (e) {
      const err = e instanceof Error ? e.message : "تعذّر حفظ الإعدادات.";
      setNotice(err);
      toast.error(err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div dir="rtl" className="royal-app min-h-screen bg-background text-foreground pb-24" style={royalThemeStyle(draft)}>
      <header className="sticky top-0 z-40 border-b border-border bg-background/90 px-4 py-3 backdrop-blur-md sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
          <Link to="/" className="flex items-center gap-2 font-bold">
            <ArrowRight className="h-5 w-5" />
            {adminLogo && (
              <img
                src={adminLogo}
                alt=""
                style={{
                  width: `${Math.min(40, draft.logoSize)}px`,
                  height: `${Math.min(40, draft.logoSize)}px`,
                  borderRadius: royalLogoShapeRadius(draft.logoShape),
                  objectFit: draft.logoShape === "free" ? "contain" : "cover",
                }}
              />
            )}
            <span>{draft.header.text || "ALMOGHANI LIVE"}</span>
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" size="sm" disabled={saving || uploading} onClick={() => void handleSaveAll()}>
              <Save className="h-4 w-4" />
              {saving ? "جارٍ الحفظ…" : dirty ? "حفظ وتطبيق الكل *" : "حفظ وتطبيق الكل"}
            </Button>
            <Button asChild size="sm" variant="outline"><Link to="/" target="_blank"><Eye className="h-4 w-4" />فتح الموقع</Link></Button>
            <Button size="sm" variant="outline" onClick={() => void supabase.auth.signOut()}><LogOut className="h-4 w-4" />خروج</Button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <div className="space-y-1">
          <h1 className="font-display text-3xl font-black text-primary">لوحة التحكم الشاملة الموحدة</h1>
          <p className="text-sm text-muted-foreground">تحكّم كامل وفوري بـ almoghani.net و/bth و/live و/100 و/mic من مكان واحد.</p>
        </div>
        {notice && <p role="status" className="mt-4 rounded-xl border border-primary/40 bg-card/80 px-4 py-2.5 text-sm font-bold text-primary">{notice}</p>}
        <Button asChild variant="outline" className="mt-4 ms-2"><Link to="/platform-admin">لوحة الهوية والموقعين</Link></Button>
        <Button asChild variant="outline" className="mt-4 ms-2"><Link to="/control">لوحة القنوات السهلة</Link></Button>
        <Button asChild className="mt-4"><Link to="/admin-chat">لوحة الشات (المستخدمين والأصوات)</Link></Button>
        <nav aria-label="أقسام لوحة التحكم" className="my-6 flex flex-wrap gap-2">
          {ADMIN_SECTIONS.map(({ id, label }) => <Button key={id} asChild size="sm" variant="outline"><a href={`#admin-${id}`}>{label}</a></Button>)}
        </nav>
        {ADMIN_SECTIONS.map((section) => (
          <section key={section.id} id={`admin-${section.id}`} aria-label={section.label} className="scroll-mt-24 space-y-6 border-t border-border py-8">
            <h2 className="font-display text-2xl font-black">{section.label}</h2>
            {section.id === "links" ? (
              <CoreLinksHub draft={draft} />
            ) : section.id === "branding" ? (
              <StudioBrandingAndThemePanel
                draft={draft}
                setDraft={setDraft}
                localImages={localImages}
                setLocalImages={setLocalImages}
                uploading={uploading}
                setUploading={setUploading}
                onNotice={setNotice}
              />
            ) : section.id === "broadcast" ? (
              <StudioBroadcastAndTickerPanel draft={draft} setDraft={setDraft} onNotice={setNotice} />
            ) : section.id === "layout" ? (
              <StudioLayoutBuilderPanel
                draft={draft}
                setDraft={setDraft}
                localImages={localImages}
                setLocalImages={setLocalImages}
                uploading={uploading}
                setUploading={setUploading}
                onNotice={setNotice}
              />
            ) : section.id === "security" ? (
              <StudioSecurityAndBackupPanel
                draft={draft}
                dirty={dirty}
                busy={saving}
                uploading={uploading}
                onSaveAll={handleSaveAll}
                onImport={(next) => setDraft(next)}
                onResetDefault={() => setNotice("تمت استعادة الإعدادات الافتراضية — اضغط «حفظ وتطبيق الكل» لتطبيقها.")}
                onLockNow={() => void supabase.auth.signOut()}
                onNotice={setNotice}
              />
            ) : section.kind === "component" ? (
              <section.content />
            ) : null}
          </section>
        ))}
      </main>
    </div>
  );
}

function useRefresh() {
  const qc = useQueryClient();
  return () => refreshSiteContent(qc);
}
function AdminChannels() { return <EasyChannelPanel embedded />; }
function EmbeddedVoice100() {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">إدارة الأصوات وإخفائها وإضافة أصوات جديدة مباشرة داخل اللوحة، مطابقة لصفحة /100.</p>
        <Button asChild size="sm" variant="outline"><Link to="/100" target="_blank"><Volume2 className="h-4 w-4" />فتح صفحة /100</Link></Button>
      </div>
      <VoicePanelEditor embedded />
    </div>
  );
}
function EmbeddedMicStudio() {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">أداة المايك وتحويل الصوت وتسجيله مطابقة لصفحة /mic.</p>
        <Button asChild size="sm" variant="outline"><Link to="/mic" target="_blank"><Mic className="h-4 w-4" />فتح صفحة /mic</Link></Button>
      </div>
      <MicVoiceChanger />
    </div>
  );
}
function ConnectedTools() {
  return <div className="flex flex-wrap gap-3">
    <Button asChild variant="outline"><Link to="/bth-dashboard"><Radio />إدارة البث الشخصي</Link></Button>
    <Button asChild variant="outline"><Link to="/admin_ai"><Sparkles />إدارة الذكاء الاصطناعي</Link></Button>
    <Button asChild variant="outline"><Link to="/100"><Volume2 />صفحة الأصوات (/100)</Link></Button>
    <Button asChild variant="outline"><Link to="/mic"><Mic />صفحة المايك (/mic)</Link></Button>
    <Button asChild variant="outline"><Link to="/22">إدارة المايك والأصوات</Link></Button>
  </div>;
}

function MembersTab() {
  const fetchMembers = useServerFn(listMembers);
  const fetchRoles = useServerFn(listRoles);
  const fetchByEmail = useServerFn(findMemberByEmail);
  const setRole = useServerFn(setMemberRole);
  const qc = useQueryClient();
  const members = useQuery({ queryKey: ["admin-members"], queryFn: () => fetchMembers() });
  const roles = useQuery({ queryKey: ["admin-roles"], queryFn: () => fetchRoles() });
  const [pin, setPin] = useState(""); const [msg, setMsg] = useState("");
  const [email, setEmail] = useState(""); const [roleMsg, setRoleMsg] = useState(""); const [roleBusy, setRoleBusy] = useState(false);
  const roleMap = useMemo(() => {
    const m = new Map<string, "admin" | "user">();
    for (const r of roles.data ?? []) if (r.role === "admin" || !m.has(r.user_id)) m.set(r.user_id, r.role);
    return m;
  }, [roles.data]);
  async function changeRole(userId: string, role: "admin" | "user") {
    setRoleMsg("");
    try {
      await setRole({ data: { userId, role } });
      setRoleMsg("تم حفظ الصلاحية ✓");
      void qc.invalidateQueries({ queryKey: ["admin-roles"] });
    } catch (e) { setRoleMsg(e instanceof Error && e.message ? e.message : "تعذّر الحفظ."); }
  }
  async function addByEmail(e: React.FormEvent) {
    e.preventDefault(); setRoleMsg(""); setRoleBusy(true);
    try {
      const hit = await fetchByEmail({ data: { email } });
      if (!hit) { setRoleMsg("لا يوجد حساب بهذا البريد — يجب أن يسجّل في الموقع أولًا."); return; }
      await setRole({ data: { userId: hit.userId, role: "admin" } });
      setRoleMsg("تم منحه صلاحية المشرف ✓");
      setEmail("");
      void qc.invalidateQueries({ queryKey: ["admin-roles"] });
    } catch (err) { setRoleMsg(err instanceof Error && err.message ? err.message : "تعذّر الحفظ."); }
    finally { setRoleBusy(false); }
  }
  const addMember = useServerFn(createMember);
  const changePass = useServerFn(setMemberPassword);
  const [nm, setNm] = useState({ name: "", email: "", password: "" }); const [nmMsg, setNmMsg] = useState(""); const [nmBusy, setNmBusy] = useState(false);
  const [passFor, setPassFor] = useState<string | null>(null); const [newPass, setNewPass] = useState(""); const [passMsg, setPassMsg] = useState("");
  const fmt = (d: string | null) => d ? new Date(d).toLocaleString("ar-SA", { timeZone: "Asia/Riyadh" }) : "—";
  return <div className="space-y-8">
    <form className="grid gap-3 rounded-2xl border border-border bg-card/50 p-4 sm:grid-cols-3" onSubmit={async (e) => {
      e.preventDefault(); setNmMsg(""); setNmBusy(true);
      try { await addMember({ data: nm }); setNmMsg("تمت إضافة العضو ✓ — يقدر يدخل الآن بالبريد وكلمة المرور."); setNm({ name: "", email: "", password: "" }); void members.refetch(); }
      catch (err) { setNmMsg(err instanceof Error && err.message ? err.message : "تعذّر الإضافة."); } finally { setNmBusy(false); }
    }}>
      <h2 className="font-black sm:col-span-3">إضافة عضو جديد</h2>
      <input aria-label="اسم العضو" className={input} placeholder="اسم العضو" required maxLength={40} value={nm.name} onChange={(e) => setNm({ ...nm, name: e.target.value })} />
      <input aria-label="بريد العضو" className={input} dir="ltr" type="email" placeholder="email@example.com" required value={nm.email} onChange={(e) => setNm({ ...nm, email: e.target.value })} />
      <input aria-label="كلمة مرور العضو" className={input} dir="ltr" type="text" placeholder="كلمة المرور (8 أحرف أو أكثر)" required minLength={8} maxLength={72} value={nm.password} onChange={(e) => setNm({ ...nm, password: e.target.value })} />
      <Button type="submit" disabled={nmBusy} className="sm:col-span-3">{nmBusy ? "جارٍ الإضافة…" : "إضافة العضو"}</Button>
      {nmMsg && <p role="status" className="text-sm text-muted-foreground sm:col-span-3">{nmMsg}</p>}
    </form>
    <div className="grid gap-3 rounded-2xl border border-border bg-card/50 p-4">
      <h2 className="font-black">الصلاحيات</h2>
      <p className="text-sm text-muted-foreground">اختر «مشرف» لمن يريد الدخول للوحة التحكم، أو «عضو» لمن يريد البث والمكتبة فقط.</p>
      <form className="flex flex-wrap items-end gap-3" onSubmit={addByEmail}>
        <label className="flex-1 space-y-1"><span className="text-sm font-bold">منح صلاحية مشرف بالبريد</span><input className={input} dir="ltr" type="email" placeholder="email@example.com" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <Button type="submit" disabled={roleBusy}>{roleBusy ? "جارٍ…" : "منح مشرف"}</Button>
      </form>
      {roleMsg && <p className="text-sm text-muted-foreground">{roleMsg}</p>}
    </div>
    <form className="flex flex-wrap items-end gap-3 rounded-2xl border border-border bg-card/50 p-4" onSubmit={async (e) => {
      e.preventDefault(); setMsg("");
      const { error } = await supabase.rpc("admin_set_library_pin", { p_pin: pin });
      setMsg(error ? "تعذّر تغيير الرقم." : "تم تغيير الرقم السري ✓ — كل الجلسات المفتوحة ستطلبه من جديد."); if (!error) setPin("");
    }}>
      <label className="flex-1 space-y-1"><span className="text-sm font-bold">الرقم السري الجديد للمكتبة</span><input className={input} inputMode="numeric" pattern="[0-9]{4,16}" minLength={4} maxLength={16} required value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} /></label>
      <Button type="submit">تغيير</Button>
      {msg && <p className="w-full text-sm text-muted-foreground">{msg}</p>}
    </form>
    {members.isPending ? <p className="text-muted-foreground">جارٍ التحميل…</p> : members.isError ? <p className="text-destructive">تعذّر تحميل الأعضاء.</p> :
      members.data.length === 0 ? <p className="text-muted-foreground">لا يوجد أعضاء بعد.</p> :
      <ul className="divide-y divide-border">{members.data.map((m) => {
        const r = roleMap.get(m.user_id) ?? "user";
        return <li key={m.user_id} className="flex flex-wrap items-center gap-3 py-3">
        <span className="min-w-0 flex-1"><b>{m.display_name || "عضو"}</b>{m.library_approved && <span className="ms-2 text-xs text-primary">مكتبة مفعّلة</span>}{m.suspended && <span className="ms-2 text-xs text-destructive">موقوف</span>}<span dir="ltr" className="block text-xs text-muted-foreground">{m.email}</span><span className="block text-xs text-muted-foreground">التسجيل: {fmt(m.created_at)} · آخر دخول: {fmt(m.last_login_at)}</span></span>
        <select className="h-9 rounded-lg border border-border bg-card px-2 text-sm" aria-label="الصلاحية" value={r} onChange={(e) => void changeRole(m.user_id, e.target.value === "admin" ? "admin" : "user")}><option value="user">عضو</option><option value="admin">مشرف</option></select>
        <Button size="sm" variant={m.library_approved ? "secondary" : "outline"} onClick={async () => { await supabase.rpc("admin_set_library_approved", { p_user: m.user_id, p_approved: !m.library_approved }); void members.refetch(); }}>{m.library_approved ? "إلغاء المكتبة" : "تفعيل المكتبة"}</Button>
        <Button size="sm" variant={m.suspended ? "default" : "outline"} onClick={async () => { await supabase.rpc("admin_set_member_suspended", { p_user: m.user_id, p_suspended: !m.suspended }); void members.refetch(); }}>{m.suspended ? "إعادة التفعيل" : "إيقاف"}</Button>
        <Button size="sm" variant="secondary" onClick={() => { setPassFor(passFor === m.user_id ? null : m.user_id); setNewPass(""); setPassMsg(""); }}>تغيير كلمة المرور</Button>
        {passFor === m.user_id && <form className="flex w-full flex-wrap gap-2" onSubmit={async (e) => { e.preventDefault(); setPassMsg(""); try { await changePass({ data: { userId: m.user_id, password: newPass } }); setPassMsg("تم تغيير كلمة المرور ✓"); setNewPass(""); } catch (err) { setPassMsg(err instanceof Error && err.message ? err.message : "تعذّر التغيير."); } }}>
          <input aria-label="كلمة المرور الجديدة" className={input + " flex-1"} dir="ltr" type="text" minLength={8} maxLength={72} required placeholder="كلمة المرور الجديدة" value={newPass} onChange={(e) => setNewPass(e.target.value)} />
          <Button size="sm" type="submit">حفظ</Button>
          {passMsg && <p role="status" className="w-full text-sm text-muted-foreground">{passMsg}</p>}
        </form>}
      </li>; })}</ul>}
  </div>;
}

async function saveSetting(key: string, value: object) {
  return supabase.from("site_settings").upsert({ key, value: value as never, updated_at: new Date().toISOString() });
}

function SiteSettingsTab() {
  const { data } = useSiteConfig();
  const refresh = useRefresh();
  const [texts, setTexts] = useState<SiteTexts>(defaultTexts);
  const [msg, setMsg] = useState("");
  useEffect(() => { if (data) setTexts(data.texts); }, [data]);
  const img = safeHttpsImage(texts.chatImage);
  return <form className="grid gap-4" onSubmit={async (e) => {
    e.preventDefault();
    if (texts.libraryLink && safeLibraryLink(texts.libraryLink) !== texts.libraryLink) { setMsg("رابط المكتبة لازم يبدأ بـ / مثل /vip"); return; }
    if (texts.chatImage && !img) { setMsg("رابط صورة الشات لازم يبدأ بـ https://"); return; }
    const r = await saveSetting("texts", texts); setMsg(r.error ? "تعذّر الحفظ." : "تم الحفظ ✓"); void refresh();
  }}>
    <label className="block space-y-1"><span className="text-sm font-bold">اسم الموقع (يظهر في الشعار أعلى الصفحات)</span><input className={input} dir="ltr" maxLength={40} placeholder="ALMOGHANI LIVE" value={texts.siteName ?? ""} onChange={(e) => setTexts({ ...texts, siteName: e.target.value })} /></label>
    <label className="block space-y-1"><span className="text-sm font-bold">رابط زر المكتبة</span><input className={input} dir="ltr" maxLength={200} placeholder="/vip" value={texts.libraryLink ?? ""} onChange={(e) => setTexts({ ...texts, libraryLink: e.target.value.trim() })} /></label>
    <label className="block space-y-1"><span className="text-sm font-bold">صورة بطاقة الشات في الرئيسية (رابط https)</span><input className={input} dir="ltr" maxLength={1000} placeholder="https://…" value={texts.chatImage ?? ""} onChange={(e) => setTexts({ ...texts, chatImage: e.target.value.trim() })} /></label>
    {img && <img src={img} alt="معاينة صورة الشات" className="max-h-40 w-full rounded-xl object-contain" />}
    <p className="text-xs text-muted-foreground">اترك أي خانة فاضية عشان ترجع للإعداد الأصلي.</p>
    <Button type="submit">حفظ الإعدادات</Button>
    {msg && <p role="status" className="text-sm text-muted-foreground">{msg}</p>}
  </form>;
}

function TextsTab() {
  const { data } = useSiteConfig();
  const refresh = useRefresh();
  const [texts, setTexts] = useState<SiteTexts>(defaultTexts);
  const [contacts, setContacts] = useState<SiteContacts>(defaultContacts);
  const [msg, setMsg] = useState("");
  useEffect(() => { if (data) { setTexts(data.texts); setContacts(data.contacts); } }, [data]);
  const field = (label: string, value: string, set: (v: string) => void, ltr = false) => <label className="block space-y-1"><span className="text-sm font-bold">{label}</span><input className={input} dir={ltr ? "ltr" : undefined} value={value} onChange={(e) => set(e.target.value.slice(0, 120))} /></label>;
  return <form className="grid gap-4" onSubmit={async (e) => { e.preventDefault(); const a = await saveSetting("texts", texts); const b = await saveSetting("contacts", contacts); setMsg(a.error || b.error ? "تعذّر الحفظ." : "تم الحفظ ✓"); void refresh(); }}>
    <h2 className="font-black">نصوص الرئيسية</h2>
    {field("عنوان البنر", texts.bannerTitle, (v) => setTexts({ ...texts, bannerTitle: v }), true)}
    {field("السطر تحت العنوان", texts.bannerSubtitle, (v) => setTexts({ ...texts, bannerSubtitle: v }))}
    {field("عبارة المكتبة الخاصة", texts.proLabel, (v) => setTexts({ ...texts, proLabel: v }), true)}
    <h2 className="mt-4 font-black">حسابات التواصل</h2>
    {field("واتساب", contacts.whatsapp, (v) => setContacts({ ...contacts, whatsapp: v }), true)}
    {field("البريد", contacts.email, (v) => setContacts({ ...contacts, email: v }), true)}
    {field("سناب شات (اسم المستخدم)", contacts.snapchat, (v) => setContacts({ ...contacts, snapchat: v }), true)}
    {field("إكس (اسم المستخدم)", contacts.x, (v) => setContacts({ ...contacts, x: v }), true)}
    {field("انستقرام (اسم المستخدم)", contacts.instagram, (v) => setContacts({ ...contacts, instagram: v }), true)}
    <Button type="submit">حفظ</Button>
    {msg && <p className="text-sm text-muted-foreground">{msg}</p>}
  </form>;
}

function DesignTab() {
  const { data } = useSiteConfig();
  const refresh = useRefresh();
  const [design, setDesign] = useState<SiteDesign>(defaultDesign);
  const [msg, setMsg] = useState("");
  useEffect(() => { if (data) setDesign(data.design); }, [data]);
  const save = async (d: SiteDesign) => { const r = await saveSetting("design", d); setMsg(r.error ? "تعذّر الحفظ." : "تم الحفظ ✓"); void refresh(); };
  return <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); void save(design); }}>
    <label className="flex items-center gap-3"><input type="color" value={design.primary || "#9333ea"} onChange={(e) => setDesign({ ...design, primary: e.target.value })} className="h-12 w-16 rounded" /><span className="font-bold">اللون الرئيسي</span></label>
    <label className="flex items-center gap-3"><input type="color" value={design.accent || "#22d3ee"} onChange={(e) => setDesign({ ...design, accent: e.target.value })} className="h-12 w-16 rounded" /><span className="font-bold">اللون الثانوي</span></label>
    <div className="grid gap-3 sm:grid-cols-2">{designColorFields.map((f) => <label key={f.key} className="flex items-center gap-3"><input type="color" value={design.colors?.[f.key] || f.def} onChange={(e) => setDesign({ ...design, colors: { ...design.colors, [f.key]: e.target.value } })} className="h-12 w-16 rounded" /><span className="font-bold">{f.label}</span></label>)}</div>
    <label className="block space-y-1"><span className="text-sm font-bold">استدارة الزوايا: {design.radius ?? "افتراضي"}{design.radius !== undefined && "px"}</span><input type="range" min={0} max={32} step={2} value={design.radius ?? 12} onChange={(e) => setDesign({ ...design, radius: Number(e.target.value) })} className="w-full" /></label>
    <label className="block space-y-1"><span className="text-sm font-bold">خط النصوص</span><select className={input} value={design.fontBody ?? ""} onChange={(e) => setDesign({ ...design, fontBody: e.target.value })}><option value="">الافتراضي</option>{siteFonts.map((f) => <option key={f} value={f} style={{ fontFamily: f }}>{f}</option>)}</select></label>
    <label className="block space-y-1"><span className="text-sm font-bold">خط العناوين</span><select className={input} value={design.fontHeading ?? ""} onChange={(e) => setDesign({ ...design, fontHeading: e.target.value })}><option value="">الافتراضي</option>{siteFonts.map((f) => <option key={f} value={f} style={{ fontFamily: f }}>{f}</option>)}</select></label>
    <label className="block space-y-1"><span className="text-sm font-bold">حجم الخط: {design.fontScale ?? 100}%</span><input type="range" min={85} max={130} step={5} value={design.fontScale ?? 100} onChange={(e) => setDesign({ ...design, fontScale: Number(e.target.value) })} className="w-full" /></label>
    <p className="rounded-xl border border-border p-4" style={{ fontFamily: design.fontBody || undefined }}><b style={{ fontFamily: design.fontHeading || undefined }}>معاينة العنوان</b><br />هذا مثال على شكل النص في الموقع.</p>
    <label className="block space-y-1"><span className="text-sm font-bold">صورة خلفية البنر (رابط https)</span><input className={input} dir="ltr" placeholder="https://…" value={design.background} onChange={(e) => setDesign({ ...design, background: e.target.value.trim() })} /></label>
    {design.background.startsWith("https://") && <img src={design.background} alt="معاينة الخلفية" className="h-40 w-full rounded-xl object-cover" />}
    <div className="flex gap-2"><Button type="submit">حفظ</Button><Button type="button" variant="outline" onClick={() => { setDesign(defaultDesign); void save(defaultDesign); }}>إرجاع التصميم الأصلي</Button></div>
    {msg && <p className="text-sm text-muted-foreground">{msg}</p>}
  </form>;
}

function Center({ children }: { children: React.ReactNode }) {
  return <div dir="rtl" className="grid min-h-screen place-items-center bg-background p-6 text-center text-foreground">{children}</div>;
}

function OverviewTab() {
  const { data } = useSiteConfig();
  const catalog = useCatalog();
  const fetchMembers = useServerFn(listMembers);
  const members = useQuery({ queryKey: ["admin-members"], queryFn: () => fetchMembers() });
  const chat = useQuery({ queryKey: ["admin-chat-count"], queryFn: async () => (await supabase.from("chat_messages").select("id", { count: "exact", head: true })).count ?? 0 });
  const hiddenList = useHiddenMovies().data ?? [];
  const stats = [
    ["القنوات الظاهرة", catalog.length],
    ["القنوات المضافة", data?.customChannels.length ?? 0],
    ["الأفلام", applyMovieConfig(baseMovies.filter((movie) => !(hiddenList.includes(movie.id))), data).length],
    ["الأعضاء", members.data?.length ?? "…"],
    ["الأعضاء الموقوفون", members.data?.filter((m) => m.suspended).length ?? "…"],
    ["رسائل الدردشة", chat.data ?? "…"],
  ] as const;
  return <div className="space-y-6">
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{stats.map(([l, v]) => <div key={l} className="rounded-2xl border border-border bg-card/50 p-4"><p className="text-sm text-muted-foreground">{l}</p><p className="mt-1 text-3xl font-black">{v}</p></div>)}</div>
    <div className="flex flex-wrap gap-2">
      <Button asChild variant="outline"><Link to="/">الرئيسية</Link></Button>
      <Button asChild variant="outline"><Link to="/movies">الأفلام</Link></Button>
      <Button asChild variant="outline"><Link to="/live-chat">الدردشة</Link></Button>
      <Button asChild variant="outline"><Link to="/vip">المكتبة</Link></Button>
    </div>
  </div>;
}

function AdsTab() {
  const { data } = useSiteConfig();
  const refresh = useRefresh();
  const [ad, setAd] = useState<SiteAd>(defaultAd);
  const [ticker, setTicker] = useState<SiteTicker>(defaultTicker);
  const [msg, setMsg] = useState("");
  useEffect(() => { if (data) { setAd(data.ad); setTicker(data.ticker); } }, [data]);
  return <form className="grid gap-4" onSubmit={async (e) => { e.preventDefault(); const a = await saveSetting("ad", ad); const b = await saveSetting("ticker", ticker); setMsg(a.error || b.error ? "تعذّر الحفظ." : "تم الحفظ ✓"); void refresh(); }}>
    <h2 className="font-black">إعلان الصفحة الرئيسية</h2>
    <label className="flex items-center gap-2"><input type="checkbox" checked={ad.enabled} onChange={(e) => setAd({ ...ad, enabled: e.target.checked })} /> إظهار الإعلان</label>
    <label className="block space-y-1"><span className="text-sm font-bold">رابط صورة الإعلان (https — اتركه فارغًا لصورة الأفلام الحالية)</span><input className={input} dir="ltr" value={ad.image} onChange={(e) => setAd({ ...ad, image: e.target.value.trim() })} /></label>
    <label className="block space-y-1"><span className="text-sm font-bold">عند الضغط يفتح (مثل /movies أو رابط كامل)</span><input className={input} dir="ltr" value={ad.link} onChange={(e) => setAd({ ...ad, link: e.target.value.trim() })} /></label>
    <h2 className="mt-4 font-black">شريط العاجل</h2>
    <label className="flex items-center gap-2"><input type="checkbox" checked={ticker.enabled} onChange={(e) => setTicker({ ...ticker, enabled: e.target.checked })} /> إظهار شريط العاجل</label>
    <textarea className={`${input} h-24 py-2`} maxLength={300} value={ticker.text} onChange={(e) => setTicker({ ...ticker, text: e.target.value })} />
    <Button type="submit">حفظ</Button>
    {msg && <p className="text-sm text-muted-foreground">{msg}</p>}
  </form>;
}


