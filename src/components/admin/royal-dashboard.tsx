import { useState, type ReactNode } from "react";
import { Link, useRouter } from "@tanstack/react-router";
import { useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  Crown,
  Save,
  RotateCcw,
  Eye,
  LogOut,
  Palette,
  Image,
  LayoutGrid,
  Radio,
  Film,
  Link2,
  ArrowUp,
  ArrowDown,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMember } from "@/components/member-provider";
import { supabase } from "@/integrations/supabase/client";
import { royalConfigQuery, siteShellModeQuery } from "@/lib/royal-config-query";
import { saveRoyalConfig } from "@/lib/royal-config.functions";
import {
  defaultRoyalConfig,
  royalDestinations,
  RoyalConfigSchema,
  royalIcon,
  type RoyalConfig,
  type RoyalItem,
} from "@/lib/royal-config";
import { useCatalog } from "@/lib/site-config";
import { RoyalHome, RoyalLogo, royalThemeStyle } from "@/components/royal-home";
import { AdminPasswordLogin } from "./password-login";
import { EasyChannelPanel } from "./easy-channel-panel";
import { SectionEditor } from "./section-editor";
const tabs = [
  { id: "overview", title: "نظرة عامة", icon: Crown },
  { id: "buttons", title: "الأزرار والروابط", icon: Link2 },
  { id: "screen", title: "شاشة العرض والبث", icon: Radio },
  { id: "banners", title: "البنرات والصور", icon: Image },
  { id: "sections", title: "أقسام الموقع", icon: LayoutGrid },
  { id: "catalog", title: "القنوات والأفلام", icon: Film },
  { id: "appearance", title: "الهوية والألوان والتطبيق", icon: Palette },
  { id: "preview", title: "المعاينة", icon: Eye },
] as const;
type Tab = (typeof tabs)[number]["id"];
function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="royal-field">
      <span>{label}</span>
      {children}
    </label>
  );
}

export function RoyalDashboard() {
  const { user, ready } = useMember();
  const role = useQuery({
    queryKey: ["royal-owner", user?.id],
    enabled: Boolean(user),
    queryFn: async () => {
      if (!user) return false;
      const { data, error } = await supabase.rpc("has_role", { _user_id: user.id, _role: "admin" });
      if (error) throw error;
      return data === true;
    },
  });
  if (!ready || (user && role.isPending))
    return (
      <div className="royal-admin-gate" role="status">
        جارٍ التحقق…
      </div>
    );
  if (!user || !role.data)
    return (
      <div className="royal-admin-gate">
        <AdminPasswordLogin />
        {role.isError && <p role="alert">تعذّر التحقق من صلاحية الدخول</p>}
      </div>
    );
  return <RoyalDashboardEditor />;
}
function RoyalDashboardEditor() {
  const { data } = useSuspenseQuery(royalConfigQuery);
  const [draft, setDraft] = useState<RoyalConfig>(() => structuredClone(data));
  const [saved, setSaved] = useState(data);
  const [tab, setTab] = useState<Tab>("overview");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [uploading, setUploading] = useState(false);
  const [localImages, setLocalImages] = useState<Record<string, string>>({});
  const client = useQueryClient();
  const router = useRouter();
  const save = useServerFn(saveRoyalConfig);
  const channels = useCatalog();
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);
  const update = (patch: Partial<RoyalConfig>) => setDraft((c) => ({ ...c, ...patch }));
  async function publish() {
    const parsed = RoyalConfigSchema.safeParse(draft);
    if (!parsed.success) {
      setNotice(`راجع البيانات: ${parsed.error.issues[0]?.message ?? "قيمة غير صالحة"}`);
      return;
    }
    setBusy(true);
    setNotice("");
    try {
      await save({ data: parsed.data });
      setSaved(parsed.data);
      client.setQueryData(royalConfigQuery.queryKey, parsed.data);
      await client.invalidateQueries({ queryKey: siteShellModeQuery.queryKey });
      await router.invalidate();
      setNotice("تم حفظ التعديلات على الموقع");
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "تعذّر الحفظ");
    } finally {
      setBusy(false);
    }
  }
  async function upload(file: File, id: string, onUrl: (url: string, path: string) => void) {
    if (
      !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
      file.size > 5 * 1024 * 1024
    ) {
      setNotice("اختر صورة PNG أو JPG أو WebP لا تتجاوز 5 ميجابايت");
      return;
    }
    setUploading(true);
    try {
      if (id === "appIcon") {
        const image = await createImageBitmap(file);
        const canvas = document.createElement("canvas");
        canvas.width = 512;
        canvas.height = 512;
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("تعذّر تجهيز الأيقونة");
        const size = Math.min(512 / image.width, 512 / image.height);
        ctx.fillStyle = draft.theme.background;
        ctx.fillRect(0, 0, 512, 512);
        ctx.drawImage(
          image,
          (512 - image.width * size) / 2,
          (512 - image.height * size) / 2,
          image.width * size,
          image.height * size,
        );
        const blob = await new Promise<Blob>((resolve, reject) =>
          canvas.toBlob(
            (b) => (b ? resolve(b) : reject(new Error("تعذّر تجهيز الأيقونة"))),
            "image/png",
          ),
        );
        file = new File([blob], "icon.png", { type: "image/png" });
        image.close();
      }
      const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
      const path = `brand/${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage
        .from("site-brand-media")
        .upload(path, file, { upsert: false });
      if (error) throw new Error("تعذّر رفع الصورة");
      const url = `/api/public/brand-media?id=${id}&v=${Date.now()}`;
      const local = URL.createObjectURL(file);
      setLocalImages((c) => ({ ...c, [url]: local }));
      onUrl(url, path);
      setNotice("تم رفع الصورة؛ اضغط حفظ التعديلات لاعتمادها");
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "تعذّر رفع الصورة");
    } finally {
      setUploading(false);
    }
  }
  const imageField = (label: string, id: "logo" | "appIcon" | "heroImage") => (
    <Field label={label}>
      <div className="royal-upload">
        <img src={localImages[draft[id]] ?? (draft[id] || royalIcon(draft))} alt={label} />
        <input
          aria-label={label}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          disabled={uploading}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file)
              void upload(file, id, (url, path) =>
                setDraft((c) => ({ ...c, [id]: url, mediaPaths: { ...c.mediaPaths, [id]: path } })),
              );
          }}
        />
        <Button
          size="icon"
          variant="outline"
          aria-label={`إزالة ${label}`}
          title={`إزالة ${label}`}
          onClick={() => update({ [id]: "" })}
        >
          <Trash2 />
        </Button>
      </div>
    </Field>
  );
  function listEditor(kind: "buttons" | "sections" | "banners") {
    const entries = draft[kind];
    const change = (id: string, patch: Partial<RoyalItem>) =>
      update({ [kind]: entries.map((x) => (x.id === id ? { ...x, ...patch } : x)) });
    const move = (index: number, dir: number) => {
      const next = [...entries];
      const entry = next[index];
      const other = next[index + dir];
      if (!entry || !other) return;
      next[index] = other;
      next[index + dir] = entry;
      update({ [kind]: next });
    };
    return (
      <section className="royal-admin-section">
        <div className="royal-toolbar">
          <h2>{tabs.find((t) => t.id === kind)?.title}</h2>
          <Button
            onClick={() =>
              update({
                [kind]: [
                  ...entries,
                  {
                    id: crypto.randomUUID(),
                    title: "قسم جديد",
                    description: "",
                    href: "/ai",
                    image: "",
                    enabled: true,
                  },
                ],
              })
            }
          >
            <Plus />
            إضافة
          </Button>
        </div>
        <div className="royal-editor-list">
          {entries.map((entry, index) => (
            <article className="royal-editor-item" key={entry.id}>
              <div className="royal-form-grid">
                <Field label="العنوان">
                  <input
                    value={entry.title}
                    maxLength={100}
                    onChange={(e) => change(entry.id, { title: e.target.value })}
                  />
                </Field>
                <Field label="الصفحة التي يفتحها">
                  <select
                    value={entry.href}
                    onChange={(e) =>
                      change(entry.id, { href: e.target.value as RoyalItem["href"] })
                    }
                  >
                    {royalDestinations.map((href) => (
                      <option key={href} value={href}>
                        {href}
                      </option>
                    ))}
                  </select>
                </Field>
                {kind !== "buttons" && (
                  <>
                    <Field label="الوصف">
                      <input
                        value={entry.description}
                        maxLength={250}
                        onChange={(e) => change(entry.id, { description: e.target.value })}
                      />
                    </Field>
                    <Field label="الصورة">
                      <div className="royal-upload">
                        {entry.image && (
                          <img src={localImages[entry.image] ?? entry.image} alt={entry.title} />
                        )}
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          disabled={uploading}
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f)
                              void upload(f, entry.id, (url, path) =>
                                setDraft((c) => ({
                                  ...c,
                                  [kind]: c[kind].map((x) =>
                                    x.id === entry.id ? { ...x, image: url } : x,
                                  ),
                                  mediaPaths: { ...c.mediaPaths, [entry.id]: path },
                                })),
                              );
                          }}
                        />
                      </div>
                    </Field>
                  </>
                )}
              </div>
              <div className="royal-toolbar">
                <label className="royal-check">
                  <input
                    type="checkbox"
                    checked={entry.enabled}
                    onChange={(e) => change(entry.id, { enabled: e.target.checked })}
                  />
                  ظاهر في الموقع
                </label>
                <div className="royal-icon-actions">
                  <Button
                    size="icon"
                    variant="outline"
                    aria-label="نقل للأعلى"
                    title="نقل للأعلى"
                    disabled={index === 0}
                    onClick={() => move(index, -1)}
                  >
                    <ArrowUp />
                  </Button>
                  <Button
                    size="icon"
                    variant="outline"
                    aria-label="نقل للأسفل"
                    title="نقل للأسفل"
                    disabled={index === entries.length - 1}
                    onClick={() => move(index, 1)}
                  >
                    <ArrowDown />
                  </Button>
                  <Button
                    size="icon"
                    variant="outline"
                    aria-label="حذف"
                    title="حذف"
                    onClick={() => {
                      if (window.confirm("حذف هذا العنصر؟"))
                        update({ [kind]: entries.filter((x) => x.id !== entry.id) });
                    }}
                  >
                    <Trash2 />
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    );
  }
  const preview: RoyalConfig = {
    ...draft,
    logo: localImages[draft.logo] ?? draft.logo,
    appIcon: localImages[draft.appIcon] ?? draft.appIcon,
    heroImage: localImages[draft.heroImage] ?? draft.heroImage,
    sections: draft.sections.map((s) => ({ ...s, image: localImages[s.image] ?? s.image })),
    banners: draft.banners.map((s) => ({ ...s, image: localImages[s.image] ?? s.image })),
  };
  return (
    <div className="royal-app royal-admin" style={royalThemeStyle(defaultRoyalConfig)} dir="rtl">
      <aside className="royal-sidebar">
        <RoyalLogo config={draft} />
        <nav aria-label="أقسام لوحة التحكم">
          {tabs.map((t) => (
            <Button
              key={t.id}
              variant="ghost"
              aria-current={tab === t.id ? "page" : undefined}
              onClick={() => setTab(t.id)}
            >
              <t.icon />
              {t.title}
            </Button>
          ))}
        </nav>
        <Button variant="outline" onClick={() => void supabase.auth.signOut()}>
          <LogOut />
          تسجيل الخروج
        </Button>
      </aside>
      <main className="royal-admin-main">
        <header className="royal-admin-top">
          <h1>{tabs.find((t) => t.id === tab)?.title}</h1>
          <div>
            <Button asChild variant="outline">
              <Link to="/" target="_blank">
                <Eye />
                فتح الموقع
              </Link>
            </Button>
            <Button
              variant="outline"
              disabled={!dirty || busy}
              onClick={() => {
                setDraft(structuredClone(saved));
                setNotice("تم إلغاء التعديلات غير المحفوظة");
              }}
            >
              <RotateCcw />
              تراجع
            </Button>
            <Button disabled={!dirty || busy || uploading} onClick={() => void publish()}>
              <Save />
              {busy ? "جارٍ الحفظ…" : "حفظ التعديلات"}
            </Button>
          </div>
        </header>
        {notice && (
          <p className="royal-notice" role="status">
            {notice}
          </p>
        )}
        {tab === "overview" && (
          <>
            <section className="royal-overview">
              <Crown />
              <h2>مركز تحكم {draft.brand}</h2>
              <p>{dirty ? "توجد تعديلات غير محفوظة" : "التعديلات محفوظة"}</p>
            </section>
            <div className="royal-stats">
              {[
                ["الأزرار الظاهرة", draft.buttons.filter((x) => x.enabled).length],
                ["الأقسام الظاهرة", draft.sections.filter((x) => x.enabled).length],
                ["البنرات", draft.banners.length],
                ["القنوات", channels.length],
              ].map(([label, count]) => (
                <article key={label}>
                  <span>{label}</span>
                  <b>{count}</b>
                </article>
              ))}
            </div>
            <div className="royal-quick">
              {tabs.slice(1).map((t) => (
                <Button key={t.id} variant="outline" onClick={() => setTab(t.id)}>
                  <t.icon />
                  {t.title}
                </Button>
              ))}
              <Button asChild variant="outline">
                <Link to="/bth-dashboard">لوحة البث</Link>
              </Button>
              <Button asChild variant="outline">
                <Link to="/22">لوحة الأصوات</Link>
              </Button>
            </div>
          </>
        )}
        {(tab === "buttons" || tab === "sections" || tab === "banners") && listEditor(tab)}
        {tab === "sections" && (
          <details className="royal-details">
            <summary>تعديل بطاقات الصفحات السابقة</summary>
            <SectionEditor />
          </details>
        )}
        {tab === "catalog" && <EasyChannelPanel embedded />}
        {tab === "screen" && (
          <section className="royal-admin-section">
            <div className="royal-form-grid">
              <Field label="عنوان شاشة العرض">
                <input
                  value={draft.fallback.title}
                  maxLength={100}
                  onChange={(e) =>
                    update({ fallback: { ...draft.fallback, title: e.target.value } })
                  }
                />
              </Field>
              <Field label="القناة المعروضة">
                <select
                  value={draft.fallback.channelId}
                  onChange={(e) =>
                    update({ fallback: { ...draft.fallback, channelId: e.target.value } })
                  }
                >
                  <option value="">رسالة دون بث</option>
                  {channels.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="رسالة الشاشة">
                <textarea
                  value={draft.fallback.message}
                  maxLength={500}
                  onChange={(e) =>
                    update({ fallback: { ...draft.fallback, message: e.target.value } })
                  }
                />
              </Field>
            </div>
            <Button asChild>
              <Link to="/bth-dashboard">
                <Radio />
                بدء الشاشة وبث الجمهور
              </Link>
            </Button>
          </section>
        )}
        {tab === "appearance" && (
          <section className="royal-admin-section">
            <h2>الموقع والتطبيق</h2>
            <div className="royal-form-grid">
              <Field label="اسم الموقع">
                <input
                  value={draft.brand}
                  maxLength={100}
                  onChange={(e) => update({ brand: e.target.value })}
                />
              </Field>
              <Field label="العبارة أسفل الشعار">
                <input
                  value={draft.subtitle}
                  maxLength={160}
                  onChange={(e) => update({ subtitle: e.target.value })}
                />
              </Field>
              <Field label="اسم التطبيق عند التنزيل">
                <input
                  value={draft.appName}
                  maxLength={40}
                  onChange={(e) => update({ appName: e.target.value })}
                />
              </Field>
              <Field label="اسم الأيقونة المختصر">
                <input
                  value={draft.shortName}
                  maxLength={12}
                  onChange={(e) => update({ shortName: e.target.value })}
                />
              </Field>
              {imageField("شعار الموقع", "logo")}
              {imageField("أيقونة التطبيق", "appIcon")}
              {imageField("صورة أعلى الرئيسية", "heroImage")}
              <Field label="عنوان الرئيسية">
                <input
                  value={draft.heading}
                  maxLength={100}
                  onChange={(e) => update({ heading: e.target.value })}
                />
              </Field>
              <Field label="وصف الرئيسية">
                <textarea
                  value={draft.description}
                  maxLength={500}
                  onChange={(e) => update({ description: e.target.value })}
                />
              </Field>
            </div>
            <h2>الألوان والخط</h2>
            <div className="royal-colors">
              {(
                [
                  ["background", "الخلفية"],
                  ["panel", "البطاقات"],
                  ["primary", "الأزرار"],
                  ["secondary", "اللمسات"],
                  ["text", "الخط"],
                  ["muted", "النص الثانوي"],
                  ["border", "الحدود"],
                ] as const
              ).map(([key, label]) => (
                <Field key={key} label={label}>
                  <input
                    type="color"
                    value={draft.theme[key]}
                    onChange={(e) => update({ theme: { ...draft.theme, [key]: e.target.value } })}
                  />
                </Field>
              ))}
            </div>
            <div className="royal-form-grid">
              <Field label="نوع الخط">
                <select
                  value={draft.theme.font}
                  onChange={(e) =>
                    update({
                      theme: {
                        ...draft.theme,
                        font: e.target.value as RoyalConfig["theme"]["font"],
                      },
                    })
                  }
                >
                  {["IBM Plex Sans Arabic", "Cairo", "Tajawal"].map((f) => (
                    <option key={f}>{f}</option>
                  ))}
                </select>
              </Field>
              <Field label="استدارة الحواف">
                <input
                  type="range"
                  min={0}
                  max={24}
                  value={draft.theme.radius}
                  onChange={(e) =>
                    update({ theme: { ...draft.theme, radius: Number(e.target.value) } })
                  }
                />
              </Field>
            </div>
            <p className="royal-hint">
              قد تحتاج إزالة التطبيق وإضافته من المتصفح مجددًا لتظهر الأيقونة والاسم الجديدان.
            </p>
          </section>
        )}
        {tab === "preview" && (
          <section className="royal-preview">
            <RoyalHome preview={preview} />
          </section>
        )}
      </main>
    </div>
  );
}
