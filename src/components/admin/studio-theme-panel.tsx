import type { Dispatch, SetStateAction } from "react";
import { Link } from "@tanstack/react-router";
import { ExternalLink, Globe, Palette, Type } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BrandLinksEditor } from "@/components/admin/brand-links-manager";
import {
  CORE_SITE_LINKS,
  ROYAL_THEME_PRESETS,
  royalLogoShapeRadius,
  type RoyalConfig,
} from "@/lib/royal-config";

type Props = {
  draft: RoyalConfig;
  setDraft: Dispatch<SetStateAction<RoyalConfig>>;
  localImages: Record<string, string>;
  setLocalImages: Dispatch<SetStateAction<Record<string, string>>>;
  uploading: boolean;
  setUploading: Dispatch<SetStateAction<boolean>>;
  onNotice: (msg: string) => void;
};

const card = "rounded-2xl border border-border bg-card/65 p-4 sm:p-5 space-y-4 backdrop-blur-md";
const input = "h-11 w-full rounded-xl border border-border bg-background/80 px-3 text-sm text-foreground outline-none focus:border-primary";

const COLOR_FIELDS: { key: keyof RoyalConfig["theme"]; label: string }[] = [
  { key: "background", label: "الخلفية الرئيسية" },
  { key: "panel", label: "البطاقات الزجاجية" },
  { key: "primary", label: "الأزرار والعناصر الأساسية" },
  { key: "secondary", label: "التوهج والتمييز" },
  { key: "border", label: "لون الحدود" },
  { key: "text", label: "لون الخط الرئيسي" },
  { key: "muted", label: "لون النصوص الفرعية" },
];

export function CoreLinksHub({ draft }: { draft: RoyalConfig }) {
  return (
    <section className={card} aria-label="الروابط الخمسة الأساسية">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Globe className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-black">الروابط الخمسة الأساسية المربوطة باللوحة</h3>
        </div>
        <span className="text-xs text-muted-foreground">كل تعديل في الألوان والشعار والشريط يُطبّق عليها فورًا</span>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {CORE_SITE_LINKS.map((item) => {
          const routeBrand = draft.routeApps[item.path];
          const customTitle = routeBrand?.appName || draft.appName;
          return (
            <article key={item.path} className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-background/60 p-3.5">
              <div className="space-y-1">
                <h4 className="font-bold text-sm text-foreground">{item.label}</h4>
                <p dir="ltr" className="truncate text-xs font-semibold text-primary">{item.domainUrl}</p>
                <p className="text-xs text-muted-foreground leading-relaxed">{item.description}</p>
                <p className="text-[11px] text-muted-foreground">اسم التطبيق: <strong className="text-foreground">{customTitle}</strong></p>
              </div>
              <Button asChild size="sm" variant="outline" className="w-full">
                <Link to={item.path} target="_blank">
                  <ExternalLink className="h-3.5 w-3.5" />
                  فتح الصفحة
                </Link>
              </Button>
            </article>
          );
        })}
      </div>
    </section>
  );
}

export function StudioBrandingAndThemePanel({
  draft,
  setDraft,
  localImages,
  setLocalImages,
  uploading,
  setUploading,
  onNotice,
}: Props) {
  const updateTheme = (patch: Partial<RoyalConfig["theme"]>) =>
    setDraft((c) => ({ ...c, theme: { ...c.theme, ...patch } }));

  return (
    <div className="space-y-6">
      <section className={card}>
        <h3 className="text-lg font-black">حجم وشكل شعار الهيدر</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-2 text-sm">
            <span className="flex items-center justify-between font-semibold">
              <span>حجم الشعار</span>
              <span dir="ltr" className="text-primary">{draft.logoSize}px</span>
            </span>
            <input
              type="range"
              min={28}
              max={96}
              step={2}
              value={draft.logoSize}
              onChange={(e) => setDraft((c) => ({ ...c, logoSize: Number(e.target.value) }))}
              className="w-full accent-primary"
            />
          </label>
          <div className="space-y-2 text-sm">
            <span className="block font-semibold">شكل الشعار</span>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: "circle", label: "دائري" },
                  { id: "rounded", label: "مربع ناعم" },
                  { id: "free", label: "حر" },
                ] as const
              ).map((shape) => (
                <Button
                  key={shape.id}
                  type="button"
                  size="sm"
                  variant={draft.logoShape === shape.id ? "default" : "outline"}
                  onClick={() => setDraft((c) => ({ ...c, logoShape: shape.id }))}
                >
                  {shape.label}
                </Button>
              ))}
            </div>
          </div>
        </div>
        {(localImages[draft.logo] || draft.logo) && (
          <div className="flex items-center gap-3 rounded-xl border border-border bg-background/50 p-3">
            <img
              src={localImages[draft.logo] || draft.logo}
              alt="معاينة الشعار"
              style={{
                width: `${draft.logoSize}px`,
                height: `${draft.logoSize}px`,
                borderRadius: royalLogoShapeRadius(draft.logoShape),
                objectFit: draft.logoShape === "free" ? "contain" : "cover",
              }}
            />
            <span className="text-xs text-muted-foreground">معاينة فورية لحجم وشكل الشعار في الهيدر</span>
          </div>
        )}
      </section>

      <BrandLinksEditor
        draft={draft}
        setDraft={setDraft}
        localImages={localImages}
        setLocalImages={setLocalImages}
        uploading={uploading}
        setUploading={setUploading}
        onNotice={onNotice}
      />

      <section className={card} aria-label="محرك الألوان والخطوط">
        <div className="flex items-center gap-2">
          <Palette className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-black">محرك الألوان والقوالب الجاهزة</h3>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {ROYAL_THEME_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                updateTheme(preset.theme);
                onNotice(`تم اختيار قالب «${preset.label}» — اضغط حفظ وتطبيق الكل لاعتماده للزوار`);
              }}
              className="flex flex-col gap-2.5 rounded-xl border border-border bg-background/60 p-3 text-right transition hover:border-primary"
            >
              <div className="flex gap-1.5">
                {preset.swatches.map((hex) => (
                  <span key={hex} className="h-5 w-5 rounded-full border border-border" style={{ background: hex }} />
                ))}
              </div>
              <span className="text-sm font-bold text-foreground">{preset.label}</span>
            </button>
          ))}
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {COLOR_FIELDS.map(({ key, label }) => (
            <label key={key} className="flex items-center justify-between gap-2 rounded-xl border border-border bg-background/50 px-3 py-2 text-sm">
              <span className="font-semibold">{label}</span>
              <input
                type="color"
                aria-label={label}
                value={String(draft.theme[key])}
                onChange={(e) => updateTheme({ [key]: e.target.value })}
                className="h-9 w-12 cursor-pointer rounded border-0 bg-transparent"
              />
            </label>
          ))}
        </div>

        <div className="grid gap-4 border-t border-border pt-4 sm:grid-cols-3">
          <label className="space-y-1.5 text-sm">
            <span className="flex items-center gap-1.5 font-semibold"><Type className="h-4 w-4 text-primary" />نوع الخط العربي</span>
            <select
              className={input}
              aria-label="نوع الخط العربي"
              value={draft.theme.font}
              onChange={(e) => updateTheme({ font: e.target.value as RoyalConfig["theme"]["font"] })}
            >
              <option value="Cairo">Cairo</option>
              <option value="IBM Plex Sans Arabic">IBM Plex Sans Arabic</option>
              <option value="Tajawal">Tajawal</option>
            </select>
          </label>

          <div className="space-y-1.5 text-sm">
            <span className="block font-semibold">مقياس حجم الخط</span>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: "sm", label: "صغير" },
                  { id: "md", label: "متوسط" },
                  { id: "lg", label: "كبير" },
                ] as const
              ).map((size) => (
                <Button
                  key={size.id}
                  type="button"
                  size="sm"
                  variant={draft.theme.fontScale === size.id ? "default" : "outline"}
                  onClick={() => updateTheme({ fontScale: size.id })}
                >
                  {size.label}
                </Button>
              ))}
            </div>
          </div>

          <label className="space-y-2 text-sm">
            <span className="flex items-center justify-between font-semibold">
              <span>استدارة الزوايا</span>
              <span dir="ltr" className="text-primary">{draft.theme.radius}px</span>
            </span>
            <input
              type="range"
              min={0}
              max={24}
              step={2}
              value={draft.theme.radius}
              onChange={(e) => updateTheme({ radius: Number(e.target.value) })}
              className="w-full accent-primary"
            />
          </label>
        </div>
      </section>
    </div>
  );
}