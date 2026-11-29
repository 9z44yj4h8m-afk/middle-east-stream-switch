import { createClient } from "@supabase/supabase-js";
import { normalizeRoyalConfig, ROYAL_SETTING_KEY } from "./royal-config";
import { BTH_APP_NAME_SETTING_KEY, normalizeBthAppName } from "./bth-app-name";
export function createPublicBrandClient() {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  const url = process.env["SUPABASE_URL"];
  if (!key || !url) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`)
          headers.delete("Authorization");
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
}
export async function readPublicBrandSettings() {
  const client = createPublicBrandClient();
  if (!client)
    return {
      platform: normalizeRoyalConfig(null),
      bth: normalizeBthAppName(null),
      customBth: false,
    };
  const { data } = await client
    .from("site_settings")
    .select("key,value")
    .in("key", [ROYAL_SETTING_KEY, BTH_APP_NAME_SETTING_KEY])
    .limit(2);
  const bth = data?.find((r) => r.key === BTH_APP_NAME_SETTING_KEY)?.value;
  return {
    platform: normalizeRoyalConfig(data?.find((r) => r.key === ROYAL_SETTING_KEY)?.value),
    bth: normalizeBthAppName(bth),
    customBth: Boolean(bth),
  };
}
