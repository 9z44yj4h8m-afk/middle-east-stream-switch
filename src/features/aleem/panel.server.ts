import { createHash, timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/integrations/supabase/types";
import dashboardHtml from "./dashboard.html?raw";
import { ALEEM_STATE_ROW_ID, parseAleemState } from "./storage";

export function matchesAleemPin(input: string, expected: string): boolean {
  const cleanInput = input.trim();
  const cleanExpected = expected.trim();
  if (!cleanInput || !cleanExpected) return false;
  const a = createHash("sha256").update(cleanInput, "utf8").digest();
  const b = createHash("sha256").update(cleanExpected, "utf8").digest();
  return timingSafeEqual(a, b);
}

export function getAleemDashboardHtml(): string {
  return dashboardHtml;
}

function createPublicAleemClient() {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  const url = process.env["SUPABASE_URL"];
  if (!key || !url) return null;
  return createClient<Database>(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(
          typeof Request !== "undefined" && input instanceof Request ? input.headers : undefined,
        );
        if (init?.headers) {
          new Headers(init.headers).forEach((value, name) => headers.set(name, value));
        }
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) {
          headers.delete("Authorization");
        }
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
}

export async function readAleemSiteState(): Promise<string | null> {
  const client = createPublicAleemClient();
  if (!client) return null;
  const { data, error } = await client
    .from("aleem_site_state")
    .select("state")
    .eq("id", ALEEM_STATE_ROW_ID)
    .maybeSingle();
  if (error) {
    console.error("[Aleem] Failed to read site state:", error.message);
    return null;
  }
  if (!data?.state) return null;
  const serialized = JSON.stringify(data.state);
  return parseAleemState(serialized) ? serialized : null;
}

export async function writeAleemSiteState(
  stateJson: string,
): Promise<{ ok: true } | { ok: false; error: "invalid" | "too_large" | "save_failed" }> {
  if (typeof stateJson !== "string" || stateJson.length === 0) {
    return { ok: false, error: "invalid" };
  }
  if (stateJson.length > 4_000_000) {
    return { ok: false, error: "too_large" };
  }
  const parsed = parseAleemState(stateJson);
  if (!parsed) {
    return { ok: false, error: "invalid" };
  }
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { error } = await supabaseAdmin.from("aleem_site_state").upsert(
    {
      id: ALEEM_STATE_ROW_ID,
      state: parsed as NonNullable<Json>,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "id" },
  );
  if (error) {
    console.error("[Aleem] Failed to save site state:", error.message);
    return { ok: false, error: "save_failed" };
  }
  return { ok: true };
}