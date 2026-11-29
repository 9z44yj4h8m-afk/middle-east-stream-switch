import { useEffect, useState, type Dispatch, type SetStateAction } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { RotateCcw, Save, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { uploadBrandImage } from "@/lib/brand-upload";
import {
  defaultRoyalConfig,
  resolveRouteBrand,
  routeMediaId,
  RoyalConfigSchema,
  SITE_BRAND_LINKS,
  type RouteAppBrand,
  type RoyalConfig,
} from "@/lib/royal-config";
import { royalConfigQuery, siteShellModeQuery } from "@/lib/royal-config-query";
import { saveRoyalConfig } from "@/lib/royal-config.functions";

type EditorProps = {
  draft: RoyalConfig;
  setDraft: Dispatch<SetStateAction<RoyalConfig>>;
  localImages: Record<string, string>;
  setLocalImages: Dispatch<SetStateAction<Record<string, string>>>;
  uploading: boolean;
  setUploading: Dispatch<SetStateAction<boolean>>;
  onNotice: (msg: string) => void;
};

export function BrandLinksEditor({
  draft,
  setDraft,
  localImages,
  setLocalImages,
  uploading,
  setUploading,
  onNotice,
}: EditorProps) {
  const updateGlobal = (patch: Partial<RoyalConfig>) => setDraft((c) => ({ ...c, ...patch }));

  function updateRoute(path: string, patch: Partial<RouteAppBrand>, mediaEntry?: [string, string]) {
    setDraft((c) => {
      const prev = c.routeApps[path] ?? { logo: "", appName: "", shortName: "" };
      const nextEntry: RouteAppBrand = { ...prev, ...patch };
      const nextRouteApps = { ...c.routeApps };
      if (!nextEntry.logo && !nextEntry.appName && !nextEntry.shortName) {
        delete nextRouteApps[path];
      } else {
        nextRouteApps[path] = nextEntry;
      }
      const nextMedia = mediaEntry
        ? { ...c.mediaPaths, [mediaEntry[0]]: mediaEntry[1] }
        : c.mediaPaths;
      return { ...c, routeApps: nextRouteApps, mediaPaths: nextMedia };
    });
  }

  async function handleUpload(
    file: File,
    id: string,
    squareIcon: boolean,
    apply: (url: string, path: string) => void,
  ) {
    setUploading(true);
    onNotice("");
    try {
      const res = await uploadBrandImage(file, id, {
        squareIcon,
        background: draft.theme.background,
      });
      setLocalImages((c) => ({ ...c, [res.url]: res.previewUrl }));
      apply(res.url, res.path);
      onNotice("تم رفع الشعار؛ اضغط حفظ التعديلات لاعتماده في الموقعين.");
    } catch (e) {
      onNotice(e instanceof Error ? e.message : "تعذّر رفع الصورة");
    } finally {
      setUploading(false);
    }
  }

  const customCount = Object.keys(draft.routeApps).length;
  const globalFallbackIcon =
    localImages[draft.appIcon] ||
    draft.appIcon ||
    localImages[draft.logo] ||
    draft.logo ||
    "/almoghani-icon-512.png";

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-border bg-card/60 p-4 sm:p-5 space-y-4">
        <div>
          <h3 className="text-lg font-bold">الشعار واسم التطبيق العام (للموقعين وكل الروابط)</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            يُطبّق تلقائيًا على almoghani.net وعلى الرابط المنشور وعلى جميع الروابط التي ليس لها تخصيص خاص.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-1.5 text-sm">
            <span className="font-semibold">اسم التطبيق عند التثبيت</span>
            <input
              className="h-11 w-full rounded-lg border border-border bg-background px-3 text-foreground"
              value={draft.appName}
              maxLength={40}
              onChange={(e) => updateGlobal({ appName: e.target.value })}
            />
          </label>
          <label className="grid gap-1.5 text-sm">
            <span className="font-semibold">الاسم المختصر تحت الأيقونة</span>
            <input
              className="h-11 w-full rounded-lg border border-border bg-background px-3 text-foreground"
              value={draft.shortName}
              maxLength={12}
              onChange={(e) => updateGlobal({ shortName: e.target.value })}
            />
          </label>
          {(
            [
              { id: "logo", label: "شعار الصفحات العام", square: false },
              { id: "appIcon", label: "أيقونة التطبيق العامة", square: true },
            ] as const
          ).map(({ id, label, square }) => {
            const currentSrc = localImages[draft[id]] || draft[id] || globalFallbackIcon;
            return (
              <div key={id} className="grid gap-2 text-sm">
                <span className="font-semibold">{label}</span>
                <div className="flex flex-wrap items-center gap-2.5">
                  <img
                    src={currentSrc}
                    alt={label}
                    className="h-14 w-14 shrink-0 rounded-lg border border-border bg-background object-contain p-1"
                  />
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-xs font-semibold text-foreground hover:border-primary">
                    <Upload className="h-4 w-4" />
                    <span>{uploading ? "جارٍ الرفع…" : "رفع صورة"}</span>
                    <input
                      aria-label={label}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      disabled={uploading}
                      className="sr-only"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = "";
                        if (file) {
                          void handleUpload(file, id, square, (url, path) =>
                            setDraft((c) => ({
                              ...c,
                              [id]: url,
                              mediaPaths: { ...c.mediaPaths, [id]: path },
                            })),
                          );
                        }
                      }}
                    />
                  </label>
                  {draft[id] && (
                    <Button
                      type="button"
                      size="icon"
                      variant="outline"
                      aria-label={`إزالة ${label}`}
                      onClick={() => updateGlobal({ [id]: "" })}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-lg font-bold">الشعار واسم التطبيق لكل رابط بالموقعين</h3>
            <p className="text-sm text-muted-foreground">
              ارفع شعارًا أو اكتب اسم تطبيق مخصصًا لأي رابط، أو اتركه فارغًا ليتبع الشعار والاسم العام.
            </p>
          </div>
          {customCount > 0 && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                if (window.confirm("إلغاء تخصيص جميع الروابط والعودة للشعار والاسم العام؟")) {
                  updateGlobal({ routeApps: {} });
                  onNotice("أُعيدت كل الروابط للشعار والاسم العام؛ اضغط حفظ التعديلات.");
                }
              }}
            >
              <RotateCcw className="h-4 w-4" />
              تطبيق الشعار العام على الكل ({customCount})
            </Button>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {SITE_BRAND_LINKS.map(({ path, label }) => {
            const entry = draft.routeApps[path];
            const resolved = resolveRouteBrand(draft, path);
            const rawLogo = entry?.logo || "";
            const previewSrc =
              localImages[rawLogo] ||
              rawLogo ||
              localImages[resolved.appIcon] ||
              resolved.appIcon ||
              "/almoghani-icon-512.png";
            const mediaKey = routeMediaId(path);
            return (
              <article
                key={path}
                className="rounded-xl border border-border bg-card/50 p-3.5 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <h4 className="font-bold text-sm truncate">{label}</h4>
                    <span className="block text-xs text-muted-foreground truncate" dir="ltr">
                      {path}
                    </span>
                  </div>
                  <span className="shrink-0 rounded-md border border-border px-2 py-0.5 text-xs text-muted-foreground">
                    {resolved.hasRouteOverride ? "مخصص" : "عام"}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <img
                    src={previewSrc}
                    alt={`شعار ${label}`}
                    className="h-12 w-12 shrink-0 rounded-lg border border-border bg-background object-contain p-1"
                  />
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground hover:border-primary">
                    <Upload className="h-3.5 w-3.5" />
                    <span>تغيير الشعار</span>
                    <input
                      aria-label={`شعار ${label}`}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      disabled={uploading}
                      className="sr-only"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = "";
                        if (file) {
                          void handleUpload(file, mediaKey, true, (url, storagePath) =>
                            updateRoute(path, { logo: url }, [mediaKey, storagePath]),
                          );
                        }
                      }}
                    />
                  </label>
                  {entry?.logo && (
                    <Button
                      type="button"
                      size="icon"
                      variant="outline"
                      aria-label={`إزالة شعار ${label}`}
                      onClick={() => updateRoute(path, { logo: "" })}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <label className="grid gap-1 text-xs">
                    <span className="text-muted-foreground">اسم التطبيق</span>
                    <input
                      className="h-9 w-full rounded-lg border border-border bg-background px-2.5 text-sm text-foreground"
                      maxLength={40}
                      placeholder={draft.appName}
                      value={entry?.appName ?? ""}
                      onChange={(e) => updateRoute(path, { appName: e.target.value })}
                    />
                  </label>
                  <label className="grid gap-1 text-xs">
                    <span className="text-muted-foreground">الاسم المختصر</span>
                    <input
                      className="h-9 w-full rounded-lg border border-border bg-background px-2.5 text-sm text-foreground"
                      maxLength={12}
                      placeholder={draft.shortName}
                      value={entry?.shortName ?? ""}
                      onChange={(e) => updateRoute(path, { shortName: e.target.value })}
                    />
                  </label>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <p className="text-xs text-muted-foreground">
        قد تحتاج إزالة التطبيق من الشاشة الرئيسية وإعادة تثبيته من المتصفح ليظهر الشعار والاسم الجديدان على الجوال.
      </p>
    </div>
  );
}

export function StandaloneBrandLinksManager() {
  const { data, isPending } = useQuery(royalConfigQuery);
  const [draft, setDraft] = useState<RoyalConfig>(() => structuredClone(defaultRoyalConfig));
  const [saved, setSaved] = useState<RoyalConfig>(() => structuredClone(defaultRoyalConfig));
  const [localImages, setLocalImages] = useState<Record<string, string>>({});
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const client = useQueryClient();
  const router = useRouter();
  const save = useServerFn(saveRoyalConfig);

  useEffect(() => {
    if (data) {
      setDraft(structuredClone(data));
      setSaved(data);
    }
  }, [data]);

  if (isPending) return <p className="text-sm text-muted-foreground">جارٍ تحميل إعدادات الشعار…</p>;

  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);

  async function handleSave() {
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
      setNotice("تم حفظ الشعارات واسم التطبيق على الموقعين ✓");
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "تعذّر الحفظ");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" disabled={!dirty || busy || uploading} onClick={() => void handleSave()}>
          <Save className="h-4 w-4" />
          {busy ? "جارٍ الحفظ…" : "حفظ الشعارات واسم التطبيق"}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={!dirty || busy}
          onClick={() => {
            setDraft(structuredClone(saved));
            setNotice("تم إلغاء التعديلات غير المحفوظة");
          }}
        >
          <RotateCcw className="h-4 w-4" />
          تراجع
        </Button>
      </div>
      {notice && (
        <p role="status" className="rounded-lg border border-border bg-card px-3 py-2 text-sm">
          {notice}
        </p>
      )}
      <BrandLinksEditor
        draft={draft}
        setDraft={setDraft}
        localImages={localImages}
        setLocalImages={setLocalImages}
        uploading={uploading}
        setUploading={setUploading}
        onNotice={setNotice}
      />
    </div>
  );
}