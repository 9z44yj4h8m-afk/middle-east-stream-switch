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
  Smartphone,
  Sparkles,
  Check,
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
import { BrandLinksEditor } from "./brand-links-manager";
import { EasyChannelPanel } from "./easy-channel-panel";
import { SectionEditor } from "./section-editor";
import { uploadBrandImage } from "@/lib/brand-upload";
import {
  getSiteTemplate,
  isShowcaseTemplateId,
  siteTemplates,
} from "@/lib/site-templates";
import "@/components/site-templates/site-templates.css";
const tabs = [
  { id: "overview", title: "نظرة عامة", icon: Crown },
  { id: "templates", title: "القوالب والتصميمات", icon: Sparkles },
  { id: "branding", title: "الشعارات واسم التطبيق", icon: Smartphone },
  { id: "buttons", title: "الأزرار والروابط", icon: Link2 },
  { id: "screen", title: "شاشة العرض والبث", icon: Radio },
  { id: "banners", title: "البنرات والصور", icon: Image },
  { id: "sections", title: "أقسام الموقع", icon: LayoutGrid },
  { id: "catalog", title: "القنوات والأفلام", icon: Film },
  { id: "appearance", title: "الألوان والخط والرئيسية", icon: Palette },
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

export function RoyalDashboard({ initialTemplate }: { initialTemplate?: string }) {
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
  return <RoyalDashboardEditor {...(initialTemplate ? { initialTemplate } : {})} />;
}
export function RoyalDashboardEditor({ initialTemplate, embedded = false }: { initialTemplate?: string; embedded?: boolean }) {
  const { data } = useSuspenseQuery(royalConfigQuery);
  const validInitial = isShowcaseTemplateId(initialTemplate) ? initialTemplate : null;
  const [draft, setDraft] = useState<RoyalConfig>(() => {
    const clone = structuredClone(data);
    if (validInitial) {
      const tpl = getSiteTemplate(validInitial);
      return { ...clone, templateId: tpl.id, theme: { ...tpl.theme } };
    }
    return clone;
  });
  const [saved, setSaved] = useState(data);
  const [tab, setTab] = useState<Tab>(validInitial ? "templates" : "overview");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(
    validInitial
      ? `تم تجهيز قالب «${getSiteTemplate(validInitial).name}» في المسودة — افتح تبويب المعاينة أو اضغط حفظ لاعتماده`
      : "",
  );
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
    setUploading(true);
    try {
      const res = await uploadBrandImage(file, id, {
        squareIcon: id === "appIcon",
        background: draft.theme.background,
      });
      setLocalImages((c) => ({ ...c, [res.url]: res.previewUrl }));
      onUrl(res.url, res.path);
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
                    title: kind === "buttons" ? "زر جديد" : kind === "banners" ? "بنر جديد" : "قسم جديد",
                    description: "",
                    href: "/ai",
                    image: "",
                    enabled: true,
                    icon: "crown",
                    accentColor: "",
                    placement: "below-hero",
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
                <Field label={kind === "buttons" ? "رابط الزر" : "الصفحة التي يفتحها"}>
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
    routeApps: Object.fromEntries(
      Object.entries(draft.routeApps).map(([k, v]) => [
        k,
        { ...v, logo: localImages[v.logo] ?? v.logo },
      ]),
    ),
  };
  return (
    <div className={embedded ? "royal-app" : "royal-app royal-admin"} style={royalThemeStyle(defaultRoyalConfig)} dir="rtl">
      {!embedded && <aside className="royal-sidebar">
        <RoyalLogo config={preview} />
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
      </aside>}
      <main className={embedded ? "space-y-8" : "royal-admin-main"}>
        <header className="royal-admin-top">
          <h2>{embedded ? "الرئيسية والهوية والأزرار والبنرات" : tabs.find((t) => t.id === tab)?.title}</h2>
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
        {!embedded && tab === "overview" && (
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
        {embedded ? <>{listEditor("buttons")}{listEditor("sections")}{listEditor("banners")}</> : (tab === "buttons" || tab === "sections" || tab === "banners") && listEditor(tab)}
        {tab === "templates" && (
          <section className="royal-admin-section">
            <div className="royal-toolbar">
              <div>
                <h2>قوالب وتصميمات جاهزة لموقع {draft.brand}</h2>
                <p className="royal-hint">
                  جرّب أي قالب في المسودة أو افتح المعاينة الكاملة؛ لا يتغير الموقع الحالي إلا إذا ضغطت «حفظ التعديلات».
                </p>
              </div>
              <Button asChild variant="outline">
                <Link to="/designs" target="_blank">
                  <Eye />
                  فتح معرض القوالب الكامل
                </Link>
              </Button>
            </div>
            <div className="st-admin-cards">
              <article
                className="st-admin-card"
                data-active={draft.templateId === "classic-royal"}
              >
                <div>
                  <div className="st-admin-swatches">
                    {["#090307", "#170911", "#e51d4d", "#ff91a8"].map((c) => (
                      <span key={c} style={{ background: c }} />
                    ))}
                  </div>
                  <h3 style={{ margin: "10px 0 4px", fontSize: 17, fontWeight: 800 }}>
                    التصميم الحالي (الملكي الأصلي)
                  </h3>
                  <p style={{ margin: 0, fontSize: 13, color: "var(--royal-muted)" }}>
                    يبقي صفحتك الرئيسية الحالية كما هي تمامًا دون تغيير في التخطيط.
                  </p>
                </div>
                <Button
                  variant={draft.templateId === "classic-royal" ? "default" : "outline"}
                  onClick={() => {
                    update({
                      templateId: "classic-royal",
                      theme: { ...defaultRoyalConfig.theme },
                    });
                    setNotice("تمت إعادة المسودة إلى التصميم الملكي الأصلي");
                  }}
                >
                  <Check />
                  {draft.templateId === "classic-royal" ? "مختار في المسودة" : "استعادة الأصلي"}
                </Button>
              </article>
              {siteTemplates.map((tpl) => {
                const isActive = draft.templateId === tpl.id;
                return (
                  <article className="st-admin-card" key={tpl.id} data-active={isActive}>
                    <div>
                      <div className="st-admin-swatches">
                        {tpl.swatches.map((color) => (
                          <span key={color} style={{ background: color }} />
                        ))}
                      </div>
                      <h3 style={{ margin: "10px 0 2px", fontSize: 17, fontWeight: 800 }}>
                        {tpl.number} · {tpl.name}
                      </h3>
                      <p style={{ margin: "0 0 6px", fontSize: 12, color: "var(--royal-secondary)" }}>
                        {tpl.styleLabel}
                      </p>
                      <p style={{ margin: 0, fontSize: 13, color: "var(--royal-muted)" }}>
                        {tpl.description}
                      </p>
                    </div>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      <Button
                        variant={isActive ? "default" : "outline"}
                        style={{ flex: 1 }}
                        onClick={() => {
                          update({ templateId: tpl.id, theme: { ...tpl.theme } });
                          setNotice(
                            `تم تطبيق قالب «${tpl.name}» في المسودة — افتح «المعاينة» لمشاهدته أو «حفظ التعديلات» لاعتماده`,
                          );
                        }}
                      >
                        <Check />
                        {isActive ? "مختار في المسودة" : "تجربة في المسودة"}
                      </Button>
                      <Button asChild variant="outline">
                        <Link to="/designs" search={{ template: tpl.id }} target="_blank">
                          <Eye />
                          معاينة
                        </Link>
                      </Button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}
        {(embedded || tab === "branding") && (
          <section className="royal-admin-section">
            <BrandLinksEditor
              draft={draft}
              setDraft={setDraft}
              localImages={localImages}
              setLocalImages={setLocalImages}
              uploading={uploading}
              setUploading={setUploading}
              onNotice={setNotice}
            />
          </section>
        )}
        {!embedded && tab === "sections" && (
          <details className="royal-details">
            <summary>تعديل بطاقات الصفحات السابقة</summary>
            <SectionEditor />
          </details>
        )}
        {!embedded && tab === "catalog" && <EasyChannelPanel embedded />}
        {(embedded || tab === "screen") && (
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
        {(embedded || tab === "appearance") && (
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
