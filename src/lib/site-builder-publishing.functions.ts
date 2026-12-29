import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import type { Json } from "@/integrations/supabase/types";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { normalizeSiteOptions } from "./site-builder";
import { builderSaveSchema, prepareBuilderPublication } from "./site-builder-publishing";

export const listBuilderSites = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    setResponseHeader("Cache-Control", "private, no-store");
    const { data, error } = await context.supabase.from("builder_sites")
      .select("id,slug,title,updated_at,is_published")
      .eq("user_id", context.userId).order("updated_at", { ascending: false }).order("id").limit(50);
    if (error) throw new Error("تعذّر تحميل مواقعك المنشورة. حاول مجددًا.");
    return (data ?? []).map((site) => ({ id: site.id, slug: site.slug, title: site.title, updatedAt: site.updated_at, published: site.is_published }));
  });

export const getBuilderSite = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((value) => z.object({ id: z.string().uuid() }).parse(value))
  .handler(async ({ data, context }) => {
    setResponseHeader("Cache-Control", "private, no-store");
    const { data: site, error } = await context.supabase.from("builder_sites")
      .select("id,slug,title,options,is_published").eq("id", data.id).eq("user_id", context.userId).maybeSingle();
    if (error || !site) throw new Error("الموقع غير موجود أو ليس ضمن مواقعك.");
    return { id: site.id, slug: site.slug, title: site.title, options: normalizeSiteOptions(site.options), published: site.is_published };
  });

export const saveBuilderSite = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((value) => builderSaveSchema.parse(value))
  .handler(async ({ data, context }) => {
    setResponseHeader("Cache-Control", "private, no-store");
    const site = prepareBuilderPublication(data);
    const { data: id, error } = await context.supabase.rpc("save_builder_site", {
      _id: site.id ?? "00000000-0000-0000-0000-000000000000", _title: site.title,
      _options: site.options as unknown as Json, _html: site.html,
    });
    if (error || !id) throw new Error(error?.message.includes("limit") ? "وصلت إلى 50 موقعًا محفوظًا. حدّث موقعًا موجودًا بدل إنشاء جديد." : "تعذّر حفظ الموقع ونشره. حاول مجددًا.");
    const { data: saved, error: readError } = await context.supabase.from("builder_sites").select("id,slug,title").eq("id", id).eq("user_id", context.userId).single();
    if (readError || !saved) throw new Error("تعذّر تأكيد الحفظ. أعد تحميل قائمة مواقعك.");
    return { ...saved, published: data.publish };
  });
