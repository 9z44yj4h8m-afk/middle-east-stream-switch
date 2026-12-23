import { useRef, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, Check, Image as ImageIcon, ImagePlus, LayoutList, MousePointerClick, PanelTop, Plus, Radio, Share2, Shapes, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  MAX_CUSTOM_ITEMS, isSiteSection, parseSiteLive, siteButtonOrder, siteButtons, siteColors, siteExtraOrder, siteExtras, siteFonts, siteKinds,
  siteSectionOrder, siteSocialHref, siteSocialOrder, siteSocials,
  type SiteBannerSize, type SiteBannerStyle, type SiteBuilderOptions, type SiteButtonShape, type SiteCardStyle, type SiteFont,
  type SiteHeaderStyle, type SiteSectionRef, type SiteShape,
} from "@/lib/site-builder";

export async function resizeImage(file: File, max: number, type: "image/png" | "image/jpeg"): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL(type, 0.72);
}

export function toggleItem<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}

export const buttonShapes: Array<{ id: SiteButtonShape; label: string }> = [
  { id: "rounded", label: "زوايا ناعمة" }, { id: "pill", label: "دائري" }, { id: "square", label: "حاد" },
];
const headerStyles: Array<{ id: SiteHeaderStyle; label: string }> = [
  { id: "classic", label: "عادي" }, { id: "center", label: "في الوسط" }, { id: "color", label: "ملوّن" },
];
const bannerStyles: Array<{ id: SiteBannerStyle; label: string }> = [
  { id: "gradient", label: "تدرّج" }, { id: "solid", label: "لون كامل" }, { id: "image", label: "صورة" }, { id: "split", label: "نص وشكل" },
];
const bannerSizes: Array<{ id: SiteBannerSize; label: string }> = [
  { id: "small", label: "صغير" }, { id: "medium", label: "متوسط" }, { id: "full", label: "ملء الشاشة" },
];
const shapes: Array<{ id: SiteShape; label: string }> = [
  { id: "none", label: "بدون" }, { id: "wave", label: "موجة" }, { id: "circles", label: "دوائر" },
  { id: "dots", label: "نقاط" }, { id: "grid", label: "شبكة" }, { id: "diagonal", label: "قطع مائل" },
];
const cardStyles: Array<{ id: SiteCardStyle; label: string }> = [
  { id: "soft", label: "ناعمة" }, { id: "shadow", label: "بظل" }, { id: "outline", label: "بإطار" }, { id: "accent", label: "بخط علوي" },
];
const tabs = [
  { id: "header", label: "الهيدر", Icon: PanelTop },
  { id: "banner", label: "البنر", Icon: ImageIcon },
  { id: "sections", label: "الأقسام", Icon: LayoutList },
  { id: "buttons", label: "الأزرار", Icon: MousePointerClick },
  { id: "live", label: "البث المباشر", Icon: Radio },
  { id: "social", label: "مواقع التواصل", Icon: Share2 },
  { id: "shapes", label: "الأشكال والألوان", Icon: Shapes },
  { id: "extras", label: "الإضافات", Icon: Sparkles },
] as const;
type TabId = (typeof tabs)[number]["id"];

function Radios<T extends string>({ label, value, items, onChange }: { label: string; value: T; items: Array<{ id: T; label: string }>; onChange: (value: T) => void }) {
  return (
    <>
      <h3 className="sb-sub">{label}</h3>
      <div className="sb-row" role="radiogroup" aria-label={label}>
        {items.map((item) => (
          <button key={item.id} type="button" role="radio" aria-checked={value === item.id} className="sb-choice" onClick={() => onChange(item.id)}>{item.label}</button>
        ))}
      </div>
    </>
  );
}

function Toggle({ checked, onChange, children }: { checked: boolean; onChange: (value: boolean) => void; children: ReactNode }) {
  return (
    <button type="button" role="checkbox" aria-checked={checked} className="sb-choice" onClick={() => onChange(!checked)}>
      <span className="sb-box">{checked && <Check size={14} />}</span>
      {children}
    </button>
  );
}

interface Props {
  options: SiteBuilderOptions;
  set: (patch: Partial<SiteBuilderOptions>) => void;
}

export default function SiteBuilderPanel({ options, set }: Props) {
  const [tab, setTab] = useState<TabId>("header");
  const bannerRef = useRef<HTMLInputElement>(null);
  const kind = siteKinds[options.kind];
  const live = parseSiteLive(options.liveUrl);
  const hasSection = (ref: SiteSectionRef) => options.sections.includes(ref);
  const sectionName = (ref: SiteSectionRef) =>
    isSiteSection(ref) ? options.sectionTitles[ref]?.trim() || kind.titles[ref] : options.customSections.find((s) => s.id === ref)?.title || "قسم خاص";
  const phoneField = (
    <label className="sb-field">
      <span>رقم الجوال مع مفتاح الدولة</span>
      <input type="tel" inputMode="numeric" dir="ltr" placeholder="9665XXXXXXXX" value={options.phone} onChange={(e) => set({ phone: e.target.value.replace(/\D/g, "").slice(0, 15) })} />
    </label>
  );

  const move = (index: number, by: number) => {
    const next = [...options.sections];
    const a = next[index];
    const b = next[index + by];
    if (!a || !b) return;
    next[index] = b;
    next[index + by] = a;
    set({ sections: next });
  };
  const removeSection = (ref: SiteSectionRef) =>
    set({ sections: options.sections.filter((x) => x !== ref), customSections: options.customSections.filter((s) => s.id !== ref) });
  const addCustomSection = () => {
    const id: SiteSectionRef = `custom-${Date.now().toString(36)}`;
    set({ sections: [...options.sections, id], customSections: [...options.customSections, { id, title: "قسم جديد", text: "" }] });
  };
  const editCustom = (id: string, patch: { title?: string; text?: string }) =>
    set({ customSections: options.customSections.map((s) => (s.id === id ? { ...s, ...patch } : s)) });
  const editButton = (index: number, patch: { label?: string; url?: string }) =>
    set({ customButtons: options.customButtons.map((b, i) => (i === index ? { ...b, ...patch } : b)) });

  const onBanner = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 12 * 1024 * 1024) {
      toast.error("اختر صورة أصغر من 12 ميجابايت.");
      return;
    }
    try {
      set({ bannerImage: await resizeImage(file, 1280, "image/jpeg"), bannerStyle: "image" });
    } catch {
      toast.error("تعذّر قراءة الصورة. جرّب صورة أخرى.");
    }
  };

  return (
    <div className="sb-panel">
      <div className="sb-panel-tabs" role="tablist" aria-label="أقسام لوحة التحكم">
        {tabs.map(({ id, label, Icon }) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}><Icon size={16} /> {label}</button>
        ))}
      </div>

      <div className="sb-panel-body" role="tabpanel">
        {tab === "header" && (
          <>
            <Radios label="شكل الهيدر" value={options.headerStyle} items={headerStyles} onChange={(headerStyle) => set({ headerStyle })} />
            <h3 className="sb-sub">محتوى الهيدر</h3>
            <div className="sb-grid">
              <Toggle checked={options.headerSticky} onChange={(headerSticky) => set({ headerSticky })}>يبقى ثابتًا أعلى الصفحة</Toggle>
              <Toggle checked={options.headerNav} onChange={(headerNav) => set({ headerNav })}>روابط الأقسام</Toggle>
              <Toggle checked={options.headerCta} onChange={(headerCta) => set({ headerCta })}>زر في الهيدر</Toggle>
            </div>
            <label className="sb-field">
              <span>عنوان الموقع</span>
              <input type="text" maxLength={60} placeholder="مثال: شركة النخبة" value={options.title} onChange={(e) => set({ title: e.target.value })} />
            </label>
          </>
        )}

        {tab === "banner" && (
          <>
            <Radios label="شكل البنر" value={options.bannerStyle} items={bannerStyles} onChange={(bannerStyle) => set({ bannerStyle })} />
            {options.bannerStyle === "image" && (
              <div className="sb-field">
                <span>صورة البنر</span>
                <div className="sb-logo">
                  {options.bannerImage ? <img src={options.bannerImage} alt="صورة البنر المختارة" /> : <span className="sb-logo-empty"><ImagePlus size={22} /></span>}
                  <button type="button" className="sb-btn sb-ghost" onClick={() => bannerRef.current?.click()}>{options.bannerImage ? "تغيير صورة البنر" : "رفع صورة البنر"}</button>
                  {options.bannerImage && <button type="button" className="sb-btn sb-ghost" onClick={() => set({ bannerImage: "" })}><Trash2 size={16} /> حذف الصورة</button>}
                  <input ref={bannerRef} type="file" accept="image/*" hidden aria-label="ملف صورة البنر" onChange={(e) => { void onBanner(e.target.files?.[0]); e.target.value = ""; }} />
                </div>
              </div>
            )}
            <Radios label="ارتفاع البنر" value={options.bannerSize} items={bannerSizes} onChange={(bannerSize) => set({ bannerSize })} />
            <Radios label="مكان النص" value={options.bannerCenter ? "center" : "side"} items={[{ id: "center", label: "في الوسط" }, { id: "side", label: "على الجانب" }]} onChange={(v) => set({ bannerCenter: v === "center" })} />
            <label className="sb-field">
              <span>وصف قصير تحت العنوان</span>
              <input type="text" maxLength={140} placeholder={kind.tagline} value={options.tagline} onChange={(e) => set({ tagline: e.target.value })} />
            </label>
          </>
        )}

        {tab === "sections" && (
          <>
            <p className="sb-hint">رتّب أقسام موقعك، غيّر أسماءها، أو احذف ما لا تريده.</p>
            <ul className="sb-list">
              {options.sections.map((ref, i) => {
                const name = sectionName(ref);
                const custom = options.customSections.find((s) => s.id === ref);
                return (
                  <li key={ref} className="sb-item">
                    <div className="sb-item-head">
                      {isSiteSection(ref)
                        ? <input type="text" maxLength={60} aria-label={`اسم قسم ${kind.titles[ref]}`} placeholder={kind.titles[ref]} value={options.sectionTitles[ref] ?? ""} onChange={(e) => set({ sectionTitles: { ...options.sectionTitles, [ref]: e.target.value } })} />
                        : <input type="text" maxLength={60} aria-label="عنوان القسم الخاص" placeholder="عنوان القسم" value={custom?.title ?? ""} onChange={(e) => editCustom(ref, { title: e.target.value })} />}
                      <button type="button" className="sb-icon" aria-label={`تحريك ${name} للأعلى`} disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp size={16} /></button>
                      <button type="button" className="sb-icon" aria-label={`تحريك ${name} للأسفل`} disabled={i === options.sections.length - 1} onClick={() => move(i, 1)}><ArrowDown size={16} /></button>
                      <button type="button" className="sb-icon" aria-label={`حذف ${name}`} onClick={() => removeSection(ref)}><Trash2 size={16} /></button>
                    </div>
                    {custom && <textarea rows={3} maxLength={1200} aria-label="نص القسم الخاص" placeholder="اكتب نص هذا القسم" value={custom.text} onChange={(e) => editCustom(ref, { text: e.target.value })} />}
                    {ref === "about" && <textarea rows={3} maxLength={600} aria-label="نص قسم من نحن" placeholder={kind.about} value={options.aboutText} onChange={(e) => set({ aboutText: e.target.value })} />}
                  </li>
                );
              })}
            </ul>
            <h3 className="sb-sub">إضافة قسم جاهز</h3>
            <div className="sb-chips">
              {siteSectionOrder.filter((id) => !hasSection(id)).map((id) => (
                <button key={id} type="button" className="sb-chip" onClick={() => set({ sections: [...options.sections, id] })}><Plus size={14} /> {kind.titles[id]}</button>
              ))}
            </div>
            <button type="button" className="sb-btn sb-ghost sb-add" disabled={options.customSections.length >= MAX_CUSTOM_ITEMS} onClick={addCustomSection}><Plus size={16} /> إضافة قسم خاص بنصك</button>
          </>
        )}

        {tab === "buttons" && (
          <>
            <h3 className="sb-sub">أزرار جاهزة</h3>
            <div className="sb-grid">
              {siteButtonOrder.map((id) => (
                <Toggle key={id} checked={options.buttons.includes(id)} onChange={() => set({ buttons: toggleItem(options.buttons, id) })}>{siteButtons[id]}</Toggle>
              ))}
            </div>
            {(options.buttons.includes("whatsapp") || options.buttons.includes("call")) && phoneField}
            <h3 className="sb-sub">أزرار من عندك</h3>
            <ul className="sb-list">
              {options.customButtons.map((button, i) => (
                <li key={i} className="sb-item">
                  <div className="sb-item-head">
                    <input type="text" maxLength={40} aria-label={`اسم الزر ${i + 1}`} placeholder="اسم الزر" value={button.label} onChange={(e) => editButton(i, { label: e.target.value })} />
                    <button type="button" className="sb-icon" aria-label={`حذف الزر ${i + 1}`} onClick={() => set({ customButtons: options.customButtons.filter((_, x) => x !== i) })}><Trash2 size={16} /></button>
                  </div>
                  <input type="url" dir="ltr" maxLength={300} aria-label={`رابط الزر ${i + 1}`} placeholder="https://example.com" value={button.url} onChange={(e) => editButton(i, { url: e.target.value })} />
                </li>
              ))}
            </ul>
            <button type="button" className="sb-btn sb-ghost sb-add" disabled={options.customButtons.length >= MAX_CUSTOM_ITEMS} onClick={() => set({ customButtons: [...options.customButtons, { label: "زر جديد", url: "" }] })}><Plus size={16} /> إضافة زر</button>
            <Radios label="شكل الأزرار" value={options.buttonShape} items={buttonShapes} onChange={(buttonShape) => set({ buttonShape })} />
          </>
        )}

        {tab === "live" && (
          <>
            <p className="sb-hint">الصق رابط بثك. بث يوتيوب وكيك يشتغل داخل موقعك، وأي موقع بث آخر يفتح من زر «شاهد البث المباشر».</p>
            <label className="sb-field">
              <span>رابط البث المباشر</span>
              <input type="url" dir="ltr" maxLength={300} placeholder="https://www.youtube.com/watch?v=..." value={options.liveUrl} onChange={(e) => set({ liveUrl: e.target.value })} />
            </label>
            {options.liveUrl.trim() !== "" && (
              <p className="sb-hint sb-status" role="status">
                {!live ? "الرابط غير صحيح. يجب أن يبدأ بـ https://" : live.type === "youtube" ? "تم التعرف على بث يوتيوب." : live.type === "kick" ? "تم التعرف على بث كيك." : "سيفتح هذا الرابط من زر في موقعك."}
              </p>
            )}
            <div className="sb-grid sb-gap">
              <Toggle checked={hasSection("live")} onChange={() => set({ sections: hasSection("live") ? options.sections.filter((x) => x !== "live") : ["live", ...options.sections] })}>قسم البث المباشر</Toggle>
              <Toggle checked={hasSection("schedule")} onChange={() => set({ sections: toggleItem(options.sections, "schedule") })}>{kind.titles.schedule}</Toggle>
              <Toggle checked={options.extras.includes("liveBadge")} onChange={() => set({ extras: toggleItem(options.extras, "liveBadge") })}>{siteExtras.liveBadge}</Toggle>
            </div>
          </>
        )}

        {tab === "social" && (
          <>
            <p className="sb-hint">اكتب اسم حسابك أو الصق رابطه. تظهر حساباتك أسفل الموقع.</p>
            <div className="sb-socials">
              {siteSocialOrder.map((id) => {
                const value = options.socials[id] ?? "";
                const bad = value.trim() !== "" && !siteSocialHref(id, value);
                return (
                  <label key={id} className="sb-field">
                    <span>{siteSocials[id].label}</span>
                    <input type="text" dir="ltr" maxLength={200} placeholder="username" aria-invalid={bad} value={value} onChange={(e) => set({ socials: { ...options.socials, [id]: e.target.value } })} />
                    {bad && <small className="sb-error">اكتب اسم الحساب فقط أو رابطًا يبدأ بـ https://</small>}
                  </label>
                );
              })}
            </div>
            <div className="sb-grid sb-gap">
              <Toggle checked={hasSection("social")} onChange={() => set({ sections: toggleItem(options.sections, "social") })}>قسم كبير لحساباتنا</Toggle>
            </div>
          </>
        )}

        {tab === "shapes" && (
          <>
            <Radios label="شكل زخرفة البنر" value={options.shape} items={shapes} onChange={(shape) => set({ shape })} />
            <Radios label="شكل البطاقات" value={options.cardStyle} items={cardStyles} onChange={(cardStyle) => set({ cardStyle })} />
            <Radios label="شكل الأزرار" value={options.buttonShape} items={buttonShapes} onChange={(buttonShape) => set({ buttonShape })} />
            <Radios<SiteFont> label="الخط" value={options.font} items={siteFonts.map((id) => ({ id, label: id }))} onChange={(font) => set({ font })} />
            <h3 className="sb-sub">اللون</h3>
            <div className="sb-swatches" role="radiogroup" aria-label="لون الموقع">
              {siteColors.map((c) => (
                <button key={c.value} type="button" role="radio" aria-checked={options.color.toLowerCase() === c.value} aria-label={c.name} title={c.name} className="sb-swatch" style={{ background: c.value }} onClick={() => set({ color: c.value })}>
                  {options.color.toLowerCase() === c.value && <Check size={18} />}
                </button>
              ))}
              <input type="color" className="sb-swatch-input" aria-label="لون آخر من اختيارك" value={options.color} onChange={(e) => set({ color: e.target.value })} />
            </div>
            <div className="sb-grid sb-gap">
              <Toggle checked={options.dark} onChange={(dark) => set({ dark })}>خلفية داكنة</Toggle>
            </div>
          </>
        )}

        {tab === "extras" && (
          <>
            <p className="sb-hint">اختر الإضافات التي تريدها في موقعك.</p>
            <div className="sb-grid sb-wide-grid">
              {siteExtraOrder.map((id) => (
                <Toggle key={id} checked={options.extras.includes(id)} onChange={() => set({ extras: toggleItem(options.extras, id) })}>{siteExtras[id]}</Toggle>
              ))}
            </div>
            {options.extras.includes("announce") && (
              <label className="sb-field">
                <span>نص شريط الإعلان</span>
                <input type="text" maxLength={160} placeholder="أهلًا بكم في موقعنا" value={options.announce} onChange={(e) => set({ announce: e.target.value })} />
              </label>
            )}
            {options.extras.includes("floatWhatsapp") && phoneField}
          </>
        )}
      </div>
    </div>
  );
}
