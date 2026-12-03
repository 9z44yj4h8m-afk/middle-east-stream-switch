import type { Dispatch, SetStateAction } from "react";
import { ArrowDown, ArrowUp, Image, LayoutGrid, Plus, Sparkles, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { uploadBrandImage } from "@/lib/brand-upload";
import { royalDestinations, type RoyalConfig, type RoyalItem } from "@/lib/royal-config";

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
const input = "h-10 w-full rounded-xl border border-border bg-background/80 px-3 text-sm text-foreground outline-none focus:border-primary";

const ICON_OPTIONS: { value: RoyalItem["icon"]; label: string }[] = [
  { value: "crown", label: "تاج" },
  { value: "sparkles", label: "ذكاء / نجوم" },
  { value: "radio", label: "بث مباشر" },
  { value: "play", label: "تشغيل" },
  { value: "tv", label: "قنوات" },
  { value: "film", label: "أفلام" },
  { value: "book", label: "قرآن / محتوى" },
  { value: "mic", label: "مايك وصوت" },
  { value: "users", label: "أعضاء" },
  { value: "message", label: "دردشة" },
  { value: "phone", label: "تواصل" },
  { value: "star", label: "مميز" },
];

export function StudioLayoutBuilderPanel({
  draft,
  setDraft,
  localImages,
  setLocalImages,
  uploading,
  setUploading,
  onNotice,
}: Props) {
  async function handleUpload(file: File, id: string, apply: (url: string, path: string) => void) {
    setUploading(true);
    try {
      const res = await uploadBrandImage(file, id, { squareIcon: false, background: draft.theme.background });
      setLocalImages((c) => ({ ...c, [res.url]: res.previewUrl }));
      apply(res.url, res.path);
      onNotice("تم رفع الصورة؛ اضغط حفظ وتطبيق الكل لاعتمادها.");
    } catch (e) {
      onNotice(e instanceof Error ? e.message : "تعذّر رفع الصورة");
    } finally {
      setUploading(false);
    }
  }

  function mutateList(kind: "banners" | "sections", updater: (list: RoyalItem[]) => RoyalItem[]) {
    setDraft((c) => ({ ...c, [kind]: updater(c[kind]) }));
  }

  function moveItem(kind: "banners" | "sections", index: number, dir: -1 | 1) {
    mutateList(kind, (list) => {
      const next = [...list];
      const a = next[index];
      const b = next[index + dir];
      if (!a || !b) return list;
      next[index] = b;
      next[index + dir] = a;
      return next;
    });
  }

  return (
    <div className="space-y-6">
      <section className={card} aria-label="إدارة الهيدر والهيرو">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-black">التحكم في الهيدر وقسم الهيرو</h3>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-sm">
            <span className="font-semibold">نص الهيدر الرئيسي</span>
            <input className={input} maxLength={80} value={draft.header.text} onChange={(e) => setDraft((c) => ({ ...c, header: { ...c.header, text: e.target.value } }))} />
          </label>
          <label className="space-y-1 text-sm">
            <span className="font-semibold">اسم المنصة (Brand)</span>
            <input className={input} maxLength={100} value={draft.brand} onChange={(e) => setDraft((c) => ({ ...c, brand: e.target.value }))} />
          </label>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="flex items-center justify-between rounded-xl border border-border bg-background/50 p-3 text-sm">
            <span>إظهار أيقونة التواصل</span>
            <Switch dir="ltr" checked={draft.header.showSocial} onCheckedChange={(v) => setDraft((c) => ({ ...c, header: { ...c.header, showSocial: v } }))} />
          </label>
          <label className="flex items-center justify-between rounded-xl border border-border bg-background/50 p-3 text-sm">
            <span>إظهار زر الروابط</span>
            <Switch dir="ltr" checked={draft.header.showLogin} onCheckedChange={(v) => setDraft((c) => ({ ...c, header: { ...c.header, showLogin: v } }))} />
          </label>
          <label className="flex items-center justify-between rounded-xl border border-border bg-background/50 p-3 text-sm">
            <span>تثبيت الهيدر بالأعلى</span>
            <Switch dir="ltr" checked={draft.header.sticky} onCheckedChange={(v) => setDraft((c) => ({ ...c, header: { ...c.header, sticky: v } }))} />
          </label>
          <label className="flex items-center justify-between rounded-xl border border-border bg-background/50 p-3 text-sm">
            <span>هيدر شفاف زجاجي</span>
            <Switch dir="ltr" checked={draft.header.transparent} onCheckedChange={(v) => setDraft((c) => ({ ...c, header: { ...c.header, transparent: v } }))} />
          </label>
        </div>

        <div className="space-y-3 border-t border-border pt-4">
          <label className="flex items-center justify-between text-sm font-bold">
            <span>تفعيل قسم الهيرو الرئيسي</span>
            <Switch dir="ltr" checked={draft.hero.enabled} onCheckedChange={(v) => setDraft((c) => ({ ...c, hero: { ...c.hero, enabled: v } }))} />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-sm">
              <span className="font-semibold">العنوان الرئيسي للهيرو</span>
              <input className={input} maxLength={100} value={draft.heading} onChange={(e) => setDraft((c) => ({ ...c, heading: e.target.value }))} />
            </label>
            <label className="space-y-1 text-sm">
              <span className="font-semibold">العنوان الفرعي</span>
              <input className={input} maxLength={160} value={draft.subtitle} onChange={(e) => setDraft((c) => ({ ...c, subtitle: e.target.value }))} />
            </label>
            <label className="space-y-1 text-sm sm:col-span-2">
              <span className="font-semibold">وصف الهيرو</span>
              <textarea className={`${input} h-20 py-2`} maxLength={500} value={draft.description} onChange={(e) => setDraft((c) => ({ ...c, description: e.target.value }))} />
            </label>
            <label className="space-y-1 text-sm">
              <span className="font-semibold">نص الزر الرئيسي (اختياري)</span>
              <input className={input} maxLength={60} placeholder="مثال: شاهد البث الآن" value={draft.hero.primaryButtonText} onChange={(e) => setDraft((c) => ({ ...c, hero: { ...c.hero, primaryButtonText: e.target.value } }))} />
            </label>
            <label className="space-y-1 text-sm">
              <span className="font-semibold">رابط الزر الرئيسي</span>
              <select className={input} value={draft.hero.primaryButtonHref} onChange={(e) => setDraft((c) => ({ ...c, hero: { ...c.hero, primaryButtonHref: e.target.value as RoyalItem["href"] } }))}>
                {royalDestinations.map((dest) => <option key={dest} value={dest}>{dest}</option>)}
              </select>
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-border bg-background px-3 py-2 text-xs font-semibold hover:border-primary">
              <Upload className="h-4 w-4" />
              <span>{uploading ? "جارٍ الرفع…" : "رفع صورة خلفية الهيرو"}</span>
              <input type="file" accept="image/png,image/jpeg,image/webp" disabled={uploading} className="sr-only" onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) void handleUpload(file, "heroImage", (url, path) => setDraft((c) => ({ ...c, heroImage: url, mediaPaths: { ...c.mediaPaths, heroImage: path } })));
              }} />
            </label>
            {draft.heroImage && (
              <Button type="button" size="sm" variant="outline" onClick={() => setDraft((c) => ({ ...c, heroImage: "" }))}>
                <Trash2 className="h-4 w-4" />إزالة خلفية الهيرو
              </Button>
            )}
          </div>
        </div>
      </section>

      <section className={card} aria-label="إدارة البنرات الإعلانية">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Image className="h-5 w-5 text-primary" />
            <h3 className="text-lg font-black">البنرات الإعلانية ({draft.banners.length})</h3>
          </div>
          <Button type="button" size="sm" onClick={() => mutateList("banners", (list) => [...list, {
            id: `banner_${crypto.randomUUID().slice(0, 8)}`,
            title: "بنر ترويجي جديد",
            description: "",
            href: "/live",
            image: "",
            enabled: true,
            icon: "star",
            accentColor: "",
            placement: "below-hero",
          }])}>
            <Plus className="h-4 w-4" />إضافة بنر
          </Button>
        </div>
        {draft.banners.length === 0 ? (
          <p className="text-sm text-muted-foreground">لا توجد بنرات بعد؛ اضغط «إضافة بنر» لإنشاء بنر بصورة أو نص وتحديد مكان ظهوره.</p>
        ) : (
          <div className="space-y-3">
            {draft.banners.map((b, i) => (
              <article key={b.id} className="rounded-xl border border-border bg-background/60 p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="flex items-center gap-2 text-xs font-bold">
                    <Switch dir="ltr" checked={b.enabled} onCheckedChange={(v) => mutateList("banners", (l) => l.map((x) => (x.id === b.id ? { ...x, enabled: v } : x)))} />
                    <span>{b.enabled ? "ظاهر" : "مخفي"}</span>
                  </label>
                  <div className="flex gap-1.5">
                    <Button type="button" size="icon" variant="outline" aria-label="للأعلى" onClick={() => moveItem("banners", i, -1)}><ArrowUp className="h-4 w-4" /></Button>
                    <Button type="button" size="icon" variant="outline" aria-label="للأسفل" onClick={() => moveItem("banners", i, 1)}><ArrowDown className="h-4 w-4" /></Button>
                    <Button type="button" size="icon" variant="outline" aria-label="حذف البنر" onClick={() => mutateList("banners", (l) => l.filter((x) => x.id !== b.id))}><Trash2 className="h-4 w-4" /></Button>
                  </div>
                </div>
                <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                  <input className={input} placeholder="عنوان البنر" maxLength={100} value={b.title} onChange={(e) => mutateList("banners", (l) => l.map((x) => (x.id === b.id ? { ...x, title: e.target.value } : x)))} />
                  <input className={input} placeholder="وصف مختصر" maxLength={250} value={b.description} onChange={(e) => mutateList("banners", (l) => l.map((x) => (x.id === b.id ? { ...x, description: e.target.value } : x)))} />
                  <select className={input} aria-label="رابط البنر" value={b.href} onChange={(e) => mutateList("banners", (l) => l.map((x) => (x.id === b.id ? { ...x, href: e.target.value as RoyalItem["href"] } : x)))}>
                    {royalDestinations.map((dest) => <option key={dest} value={dest}>{dest}</option>)}
                  </select>
                  <select className={input} aria-label="مكان ظهور البنر" value={b.placement} onChange={(e) => mutateList("banners", (l) => l.map((x) => (x.id === b.id ? { ...x, placement: e.target.value as RoyalItem["placement"] } : x)))}>
                    <option value="top">أعلى الموقع</option>
                    <option value="below-hero">تحت الهيرو</option>
                    <option value="below-player">أسفل البث</option>
                  </select>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-semibold hover:border-primary">
                    <Upload className="h-3.5 w-3.5" />رفع صورة البنر
                    <input type="file" accept="image/png,image/jpeg,image/webp" disabled={uploading} className="sr-only" onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = "";
                      if (file) void handleUpload(file, `banner_${b.id.slice(0, 20)}`, (url, path) => setDraft((c) => ({
                        ...c,
                        banners: c.banners.map((x) => (x.id === b.id ? { ...x, image: url } : x)),
                        mediaPaths: { ...c.mediaPaths, [`banner_${b.id.slice(0, 20)}`]: path },
                      })));
                    }} />
                  </label>
                  {(localImages[b.image] || b.image) && (
                    <img src={localImages[b.image] || b.image} alt="" className="h-10 w-20 rounded border border-border object-cover" />
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className={card} aria-label="إدارة الأقسام وترتيبها">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <LayoutGrid className="h-5 w-5 text-primary" />
            <h3 className="text-lg font-black">إدارة الأقسام وترتيبها ({draft.sections.length})</h3>
          </div>
          <Button type="button" size="sm" onClick={() => mutateList("sections", (list) => [...list, {
            id: `sec_${crypto.randomUUID().slice(0, 8)}`,
            title: "قسم جديد",
            description: "وصف مختصر للقسم",
            href: "/live",
            image: "",
            enabled: true,
            icon: "crown",
            accentColor: "",
            placement: "below-hero",
          }])}>
            <Plus className="h-4 w-4" />إضافة قسم جديد
          </Button>
        </div>
        <div className="space-y-3">
          {draft.sections.map((s, i) => (
            <article key={s.id} className="rounded-xl border border-border bg-background/60 p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="flex items-center gap-2 text-xs font-bold">
                  <Switch dir="ltr" checked={s.enabled} onCheckedChange={(v) => mutateList("sections", (l) => l.map((x) => (x.id === s.id ? { ...x, enabled: v } : x)))} />
                  <span>{s.enabled ? "ظاهر" : "مخفي مؤقتًا"}</span>
                </label>
                <div className="flex gap-1.5">
                  <Button type="button" size="icon" variant="outline" aria-label="تحريك للأعلى" onClick={() => moveItem("sections", i, -1)}><ArrowUp className="h-4 w-4" /></Button>
                  <Button type="button" size="icon" variant="outline" aria-label="تحريك للأسفل" onClick={() => moveItem("sections", i, 1)}><ArrowDown className="h-4 w-4" /></Button>
                  <Button type="button" size="icon" variant="outline" aria-label="حذف القسم" onClick={() => mutateList("sections", (l) => l.filter((x) => x.id !== s.id))}><Trash2 className="h-4 w-4" /></Button>
                </div>
              </div>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
                <input className={input} placeholder="عنوان القسم" maxLength={100} value={s.title} onChange={(e) => mutateList("sections", (l) => l.map((x) => (x.id === s.id ? { ...x, title: e.target.value } : x)))} />
                <input className={input} placeholder="الوصف أو المحتوى" maxLength={250} value={s.description} onChange={(e) => mutateList("sections", (l) => l.map((x) => (x.id === s.id ? { ...x, description: e.target.value } : x)))} />
                <select className={input} aria-label="الأيقونة" value={s.icon} onChange={(e) => mutateList("sections", (l) => l.map((x) => (x.id === s.id ? { ...x, icon: e.target.value as RoyalItem["icon"] } : x)))}>
                  {ICON_OPTIONS.map((ic) => <option key={ic.value} value={ic.value}>{ic.label}</option>)}
                </select>
                <select className={input} aria-label="الرابط" value={s.href} onChange={(e) => mutateList("sections", (l) => l.map((x) => (x.id === s.id ? { ...x, href: e.target.value as RoyalItem["href"] } : x)))}>
                  {royalDestinations.map((dest) => <option key={dest} value={dest}>{dest}</option>)}
                </select>
                <label className="flex items-center justify-between rounded-xl border border-border bg-background/80 px-2.5 text-xs">
                  <span>لون التمييز</span>
                  <input type="color" aria-label="لون تمييز القسم" value={s.accentColor || draft.theme.primary} onChange={(e) => mutateList("sections", (l) => l.map((x) => (x.id === s.id ? { ...x, accentColor: e.target.value } : x)))} className="h-8 w-10 cursor-pointer rounded bg-transparent" />
                </label>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}