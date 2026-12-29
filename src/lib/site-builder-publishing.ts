import { z } from "zod";
import { buildSiteHtml, normalizeSiteOptions, siteKinds } from "./site-builder";

export const builderSaveSchema = z.object({
  id: z.string().uuid().nullable(),
  options: z.record(z.string(), z.unknown()).refine((value) => new TextEncoder().encode(JSON.stringify(value)).length <= 1_000_000, "التصميم كبير جدًا للنشر. قلّل حجم الصور."),
  publish: z.boolean(),
});
export function prepareBuilderPublication(input: z.infer<typeof builderSaveSchema>) {
  const data = builderSaveSchema.parse(input);
  const options = normalizeSiteOptions(data.options);
  const title = options.title.trim().slice(0, 60) || siteKinds[options.kind].label;
  const html = data.publish ? buildSiteHtml(options) : "";
  if (new TextEncoder().encode(html).length > 1_200_000) throw new Error("التصميم كبير جدًا للنشر. قلّل حجم الصور.");
  return { id: data.id, options, title, html };
}
export function builderSiteUrl(slug: string) {
  if (!/^[a-f0-9]{16}$/.test(slug)) throw new Error("رابط الموقع غير صالح.");
  return `https://almoghani.net/sites/${slug}`;
}
export function builderPageResponse(html: string | null, failed = false) {
  const missing = '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>الموقع غير متاح</title><body style="font-family:system-ui;text-align:center;padding:48px"><h1>الموقع غير متاح</h1><p>هذا الموقع غير منشور أو أُلغي نشره.</p></body></html>';
  const unavailable = '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>تعذّر تحميل الموقع</title><body style="font-family:system-ui;text-align:center;padding:48px">تعذّر تحميل الموقع حاليًا. حاول مجددًا.</body></html>';
  return new Response(failed ? unavailable : html || missing, {
    status: failed ? 503 : html ? 200 : 404,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Security-Policy": "sandbox allow-scripts allow-forms allow-popups; base-uri 'none'; object-src 'none'",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
