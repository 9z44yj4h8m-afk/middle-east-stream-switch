import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Copy, Eye, Code2, ImagePlus, Monitor, Moon, Smartphone, Sun, Tablet, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  buildSiteHtml, defaultSiteOptions, normalizeSiteOptions, siteButtonOrder, siteButtons, siteColors, siteKinds, siteSectionOrder, sortSiteSections,
  type SiteBuilderOptions, type SiteButtonId, type SiteKind, type SiteSectionId,
} from "@/lib/site-builder";
import SiteBuilderPanel, { buttonShapes as shapes, resizeImage, toggleItem as toggle } from "./site-builder-panel";
import SiteBuilderPublish from "./site-builder-publish";
import { useMember } from "./member-provider";
import "./site-builder.css";

const steps = ["نوع الموقع", "اللون", "الأقسام", "الأزرار", "العنوان والشعار", "لوحة التحكم"];
const DRAFT_KEY = "almoghani-site-builder-v2";
const devices = [
  { id: "mobile", label: "جوال", width: 390, Icon: Smartphone },
  { id: "tablet", label: "تابلت", width: 768, Icon: Tablet },
  { id: "desktop", label: "كمبيوتر", width: 0, Icon: Monitor },
] as const;
type DeviceId = (typeof devices)[number]["id"];

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  }
}

export default function SiteBuilder() {
  const [step, setStep] = useState(0);
  const [siteId, setSiteId] = useState<string | null>(null);
  const { user } = useMember();
  useEffect(() => { setSiteId(null); }, [user?.id]);
  const [options, setOptions] = useState<SiteBuilderOptions>(defaultSiteOptions);
  const [view, setView] = useState<"preview" | "code">("preview");
  const [device, setDevice] = useState<DeviceId>("mobile");
  const [copied, setCopied] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const stepsRef = useRef<HTMLOListElement>(null);
  useEffect(() => {
    stepsRef.current?.querySelector('[aria-current="step"]')?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [step]);
  // The design stays on this device so the control panel keeps the visitor's work after a reload.
  const [restored, setRestored] = useState(false);
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(DRAFT_KEY);
      if (saved) setOptions(normalizeSiteOptions(JSON.parse(saved)));
    } catch { /* a damaged or blocked draft starts a fresh design */ }
    setRestored(true);
  }, []);
  useEffect(() => {
    if (!restored) return;
    try {
      window.localStorage.setItem(DRAFT_KEY, JSON.stringify(options));
    } catch { /* storage full or blocked: the design still works for this visit */ }
  }, [options, restored]);
  const set = (patch: Partial<SiteBuilderOptions>) => setOptions((prev) => ({ ...prev, ...patch }));
  const html = useMemo(() => buildSiteHtml(options), [options]);
  const previewHtml = useMemo(() => buildSiteHtml(options, { preview: true }), [options]);
  const kind = siteKinds[options.kind];
  const last = step === steps.length - 1;
  const frameWidth = devices.find((d) => d.id === device)?.width ?? 0;
  const needsPhone = options.buttons.includes("whatsapp") || options.buttons.includes("call");

  const onLogo = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 8 * 1024 * 1024) {
      toast.error("اختر صورة شعار أصغر من 8 ميجابايت.");
      return;
    }
    try {
      set({ logo: await resizeImage(file, 160, "image/png") });
    } catch {
      toast.error("تعذّر قراءة صورة الشعار. جرّب صورة أخرى.");
    }
  };

  const onCopy = async () => {
    if (await copyText(html)) {
      setCopied(true);
      toast.success("تم نسخ الكود");
      window.setTimeout(() => setCopied(false), 2000);
    } else toast.error("تعذّر النسخ. انسخ الكود يدويًا من تبويب الكود.");
  };

  return (
    <div className={last ? "sb-page sb-wide" : "sb-page"}>
      <header className="sb-head">
        <h1>صمم موقعك في ثواني</h1>
        <p>اختر نوع موقعك ولونه وأقسامه وأزراره، ثم تحكّم بكامل موقعك من لوحة التحكم: الهيدر والبنر والبث المباشر ومواقع التواصل والأشكال والإضافات، وانسخ الكود أو انشره برابط خاص. التصميم بدون تسجيل؛ النشر يحتاج حسابًا.</p>
      </header>

      <ol ref={stepsRef} className="sb-steps" aria-label="خطوات التصميم">
        {steps.map((label, i) => (
          <li key={label}>
            <button type="button" className="sb-step" data-state={i === step ? "active" : i < step ? "done" : "todo"} aria-current={i === step ? "step" : undefined} onClick={() => setStep(i)}>
              <span className="sb-step-num">{i < step ? <Check size={14} /> : i + 1}</span>
              <span className="sb-step-label">{label}</span>
            </button>
          </li>
        ))}
      </ol>

      <section className="sb-card" aria-labelledby="sb-step-title">
        <h2 id="sb-step-title">{steps[step]}</h2>

        {step === 0 && (
          <div className="sb-grid" role="radiogroup" aria-label="نوع الموقع">
            {(Object.keys(siteKinds) as SiteKind[]).map((id) => (
              <button key={id} type="button" role="radio" aria-checked={options.kind === id} className="sb-choice sb-kind" onClick={() => { const defaults = siteKinds[id].defaults; set(defaults ? { kind: id, sections: defaults } : { kind: id }); }}>
                <span className="sb-kind-icon" aria-hidden="true">{siteKinds[id].icon}</span>
                <strong>{siteKinds[id].label}</strong>
              </button>
            ))}
          </div>
        )}

        {step === 1 && (
          <>
            <div className="sb-swatches" role="radiogroup" aria-label="لون الموقع">
              {siteColors.map((c) => (
                <button key={c.value} type="button" role="radio" aria-checked={options.color.toLowerCase() === c.value} aria-label={c.name} title={c.name} className="sb-swatch" style={{ background: c.value }} onClick={() => set({ color: c.value })}>
                  {options.color.toLowerCase() === c.value && <Check size={18} />}
                </button>
              ))}
            </div>
            <label className="sb-field sb-inline">
              <span>لون آخر من اختيارك</span>
              <input type="color" value={options.color} onChange={(e) => set({ color: e.target.value })} />
            </label>
            <div className="sb-row" role="radiogroup" aria-label="خلفية الموقع">
              <button type="button" role="radio" aria-checked={!options.dark} className="sb-choice" onClick={() => set({ dark: false })}><Sun size={18} /> خلفية فاتحة</button>
              <button type="button" role="radio" aria-checked={options.dark} className="sb-choice" onClick={() => set({ dark: true })}><Moon size={18} /> خلفية داكنة</button>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <p className="sb-hint">اختر الأقسام التي تريدها في موقعك.</p>
            <div className="sb-grid">
              {siteSectionOrder.map((id: SiteSectionId) => (
                <button key={id} type="button" role="checkbox" aria-checked={options.sections.includes(id)} className="sb-choice" onClick={() => set({ sections: sortSiteSections(toggle(options.sections, id)) })}>
                  <span className="sb-box">{options.sections.includes(id) && <Check size={14} />}</span>
                  {kind.titles[id]}
                </button>
              ))}
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <p className="sb-hint">اختر الأزرار التي تظهر في أعلى الموقع.</p>
            <div className="sb-grid">
              {siteButtonOrder.map((id: SiteButtonId) => (
                <button key={id} type="button" role="checkbox" aria-checked={options.buttons.includes(id)} className="sb-choice" onClick={() => set({ buttons: toggle(options.buttons, id) })}>
                  <span className="sb-box">{options.buttons.includes(id) && <Check size={14} />}</span>
                  {siteButtons[id]}
                </button>
              ))}
            </div>
            {needsPhone && (
              <label className="sb-field">
                <span>رقم الجوال مع مفتاح الدولة</span>
                <input type="tel" inputMode="numeric" dir="ltr" placeholder="9665XXXXXXXX" value={options.phone} onChange={(e) => set({ phone: e.target.value.replace(/\D/g, "").slice(0, 15) })} />
              </label>
            )}
            <h3 className="sb-sub">شكل الأزرار</h3>
            <div className="sb-row" role="radiogroup" aria-label="شكل الأزرار">
              {shapes.map((s) => (
                <button key={s.id} type="button" role="radio" aria-checked={options.buttonShape === s.id} className="sb-choice" onClick={() => set({ buttonShape: s.id })}>{s.label}</button>
              ))}
            </div>
          </>
        )}

        {step === 4 && (
          <>
            <label className="sb-field">
              <span>عنوان الموقع</span>
              <input type="text" maxLength={60} placeholder="مثال: شركة النخبة" value={options.title} onChange={(e) => set({ title: e.target.value })} />
            </label>
            <label className="sb-field">
              <span>وصف قصير تحت العنوان</span>
              <input type="text" maxLength={140} placeholder={kind.tagline} value={options.tagline} onChange={(e) => set({ tagline: e.target.value })} />
            </label>
            <div className="sb-field">
              <span>الشعار</span>
              <div className="sb-logo">
                {options.logo ? <img src={options.logo} alt="الشعار المختار" /> : <span className="sb-logo-empty"><ImagePlus size={22} /></span>}
                <button type="button" className="sb-btn sb-ghost" onClick={() => fileRef.current?.click()}>{options.logo ? "تغيير الشعار" : "رفع الشعار"}</button>
                {options.logo && <button type="button" className="sb-btn sb-ghost" onClick={() => set({ logo: "" })}><Trash2 size={16} /> حذف الشعار</button>}
                <input ref={fileRef} type="file" accept="image/*" hidden aria-label="ملف الشعار" onChange={(e) => { void onLogo(e.target.files?.[0]); e.target.value = ""; }} />
              </div>
              <small className="sb-hint">بدون شعار يظهر أول حرف من العنوان.</small>
            </div>
          </>
        )}

        {last && (
          <div className="sb-studio">
            <SiteBuilderPanel options={options} set={set} />
            <div className="sb-output">
            <SiteBuilderPublish options={options} siteId={siteId} onSiteId={setSiteId} onLoad={setOptions} />
            <div className="sb-toolbar">
              <div className="sb-tabs" role="tablist" aria-label="طريقة العرض">
                <button type="button" role="tab" aria-selected={view === "preview"} onClick={() => setView("preview")}><Eye size={16} /> المعاينة</button>
                <button type="button" role="tab" aria-selected={view === "code"} onClick={() => setView("code")}><Code2 size={16} /> الكود</button>
              </div>
              <button type="button" className="sb-btn" onClick={() => void onCopy()}>{copied ? <Check size={16} /> : <Copy size={16} />} {copied ? "تم النسخ" : "نسخ الكود"}</button>
            </div>
            {view === "preview" ? (
              <>
                <div className="sb-devices" role="radiogroup" aria-label="مقاس المعاينة">
                  {devices.map(({ id, label, Icon }) => (
                    <button key={id} type="button" role="radio" aria-checked={device === id} onClick={() => setDevice(id)}><Icon size={16} /> {label}</button>
                  ))}
                </div>
                <div className="sb-frame-wrap">
                  <iframe title="معاينة موقعك" className="sb-frame" sandbox="" srcDoc={previewHtml} style={frameWidth ? { width: frameWidth } : undefined} />
                </div>
              </>
            ) : (
              <pre className="sb-code" dir="ltr" tabIndex={0}><code>{html}</code></pre>
            )}
            </div>
          </div>
        )}
      </section>

      <div className="sb-nav">
        <button type="button" className="sb-btn sb-ghost" disabled={step === 0} onClick={() => setStep((s) => Math.max(0, s - 1))}><ChevronRight size={18} className="sb-flip" /> السابق</button>
        {last
          ? <button type="button" className="sb-btn sb-ghost" onClick={() => { setOptions(defaultSiteOptions); setSiteId(null); setStep(0); }}>تصميم موقع جديد</button>
          : <button type="button" className="sb-btn" onClick={() => setStep((s) => Math.min(steps.length - 1, s + 1))}>{step === steps.length - 2 ? "افتح لوحة التحكم والمعاينة" : "التالي"} <ChevronLeft size={18} className="sb-flip" /></button>}
      </div>
    </div>
  );
}
