import { createServerFn } from "@tanstack/react-start";
import { readPublicBrandSettings } from "./royal-config.server";
import { ROYAL_SETTING_KEY, RoyalConfigSchema, type RoyalConfig } from "./royal-config";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { isRoyalDesignHost } from "./royal-host";

export const getRoyalConfig = createServerFn({ method: "GET" }).handler(async () => {
  return (await readPublicBrandSettings()).platform;
});

export type SiteShellMode = {
  isRoyalHost: boolean;
  platform: RoyalConfig;
  customBthAppName: { name: string; shortName: string } | null;
};

export const getSiteShellMode = createServerFn({ method: "GET" }).handler(
  async (): Promise<SiteShellMode> => {
    const { getRequestHeader, getRequestHost } = await import("@tanstack/react-start/server");
    const host =
      getRequestHeader("x-forwarded-host") ??
      getRequestHeader("host") ??
      getRequestHost({ xForwardedHost: true });
    const settings = await readPublicBrandSettings();
    return {
      isRoyalHost: isRoyalDesignHost(host),
      platform: settings.platform,
      customBthAppName: settings.customBth ? settings.bth : null,
    };
  },
);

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
