import { createHmac, timingSafeEqual } from "node:crypto";
import type { Json } from "@/integrations/supabase/types";
import { ALEEM1_ROW_ID, parseAleem1State, sanitizeAleem1State, type Aleem1LeadInput } from "./storage";

export type Aleem1Lead = { id: string; name: string; phone: string; interest: string; city: string; msg: string; createdAt: string };

function digest(pin: string, secret: string): Buffer {
  return createHmac("sha256", secret).update(pin.trim(), "utf8").digest();
}

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

/** The owner's own PIN once they set one; until then the existing Aleem panel PIN. */
export async function matchesAleem1Pin(input: string, secret: string, fallbackPin: string | undefined): Promise<boolean> {
  const pin = input.trim();
  if (!pin) return false;
  const db = await admin();
  const { data, error } = await db.from("aleem1_site").select("pin_hash").eq("id", ALEEM1_ROW_ID).maybeSingle();
  if (error) {
    console.error("[Aleem1] Failed to read PIN:", error.message);
    return false;
  }
  const actual = digest(pin, secret);
  if (data?.pin_hash) {
    const saved = Buffer.from(data.pin_hash, "hex");
    return saved.length === actual.length && timingSafeEqual(saved, actual);
  }
  if (!fallbackPin?.trim()) return false;
  return timingSafeEqual(digest(fallbackPin, secret), actual);
}

export async function setAleem1Pin(pin: string, secret: string): Promise<boolean> {
  const db = await admin();
  const { error } = await db
    .from("aleem1_site")
    .upsert({ id: ALEEM1_ROW_ID, pin_hash: digest(pin, secret).toString("hex") }, { onConflict: "id" });
  if (error) console.error("[Aleem1] Failed to save PIN:", error.message);
  return !error;
}

/** Public site state only; the PIN column is never selected here. */
export async function readAleem1State(): Promise<string | null> {
  const db = await admin();
  const { data, error } = await db.from("aleem1_site").select("state").eq("id", ALEEM1_ROW_ID).maybeSingle();
  if (error) {
    console.error("[Aleem1] Failed to read site state:", error.message);
    return null;
  }
  const clean = data?.state ? sanitizeAleem1State(data.state) : null;
  return clean ? JSON.stringify(clean) : null;
}

/** Private: call only after the PIN session is verified. */
export async function writeAleem1State(value: string): Promise<{ ok: true } | { ok: false; error: "invalid" | "save_failed" }> {
  const clean = parseAleem1State(value);
  if (!clean) return { ok: false, error: "invalid" };
  const db = await admin();
  const { error } = await db
    .from("aleem1_site")
    .upsert({ id: ALEEM1_ROW_ID, state: clean as Json, updated_at: new Date().toISOString() }, { onConflict: "id" });
  if (error) {
    console.error("[Aleem1] Failed to save site state:", error.message);
    return { ok: false, error: "save_failed" };
  }
  return { ok: true };
}

export async function addAleem1Lead(lead: Aleem1LeadInput): Promise<boolean> {
  const db = await admin();
  const { error } = await db.from("aleem1_leads").insert(lead);
  if (error) console.error("[Aleem1] Failed to record lead:", error.message);
  return !error;
}

/** Private: call only after the PIN session is verified. */
export async function listAleem1Leads(): Promise<Aleem1Lead[]> {
  const db = await admin();
  const { data, error } = await db
    .from("aleem1_leads")
    .select("id, name, phone, interest, city, msg, created_at")
    .order("created_at", { ascending: false })
    .limit(300);
  if (error) {
    console.error("[Aleem1] Failed to read leads:", error.message);
    return [];
  }
  return (data ?? []).map((row) => ({ id: row.id, name: row.name, phone: row.phone, interest: row.interest, city: row.city, msg: row.msg, createdAt: row.created_at }));
}

/** Private: call only after the PIN session is verified. */
export async function deleteAleem1Lead(leadId: string): Promise<boolean> {
  const db = await admin();
  const { error } = await db.from("aleem1_leads").delete().eq("id", leadId);
  if (error) console.error("[Aleem1] Failed to delete lead:", error.message);
  return !error;
}
