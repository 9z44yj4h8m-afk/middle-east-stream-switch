import { createServerFn } from "@tanstack/react-start";
import { readPublicBrandSettings } from "./royal-config.server";
import { ROYAL_SETTING_KEY } from "./royal-config";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { RoyalConfigSchema } from "./royal-config";

export const getRoyalConfig = createServerFn({ method: "GET" }).handler(async () => {
  return (await readPublicBrandSettings()).platform;
});

export const saveRoyalConfig = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => RoyalConfigSchema.parse(data))
  .handler(async ({ data, context }) => {
    const { data: owner, error: roleError } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (roleError || !owner) throw new Error("هذه اللوحة للمالك فقط");
    const { error } = await context.supabase
      .from("site_settings")
      .upsert({ key: ROYAL_SETTING_KEY, value: data, updated_at: new Date().toISOString() });
    if (error) throw new Error("تعذّر حفظ الإعدادات");
    return { saved: true };
  });
