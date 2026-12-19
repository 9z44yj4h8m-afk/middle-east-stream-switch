import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";

const page = (body: string, status: number) =>
  new Response(body, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      // Published pages are written by members: run them without access to this site's cookies or storage.
      "Content-Security-Policy": "sandbox allow-scripts allow-forms allow-modals allow-popups",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
      "Cache-Control": status === 200 ? "public, max-age=60" : "no-store",
    },
  });

export const Route = createFileRoute("/w/$slug")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async ({ params }) => {
        const missing = '<!doctype html><meta charset="utf-8"><title>الصفحة غير موجودة</title><body style="font-family:sans-serif;text-align:center;padding:48px">هذه الصفحة غير منشورة.</body>';
        if (!/^[a-z0-9]{8,16}$/.test(params.slug)) return page(missing, 404);
        const supabase = createClient(process.env["SUPABASE_URL"]!, process.env["SUPABASE_PUBLISHABLE_KEY"]!, { auth: { persistSession: false } });
        const { data } = await supabase.rpc("get_published_code_site", { _slug: params.slug });
        return typeof data === "string" && data ? page(data, 200) : page(missing, 404);
      },
    },
  },
});
