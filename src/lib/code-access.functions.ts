import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader, setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { cleanRequestEmail, codeAccessState, reviewLinkOrigin, type CodeAccess, type CodeRequestStatus } from "./code-access";

export type CodeRequestItem = { id: string; email: string; status: Exclude<CodeRequestStatus, "none">; createdAt: string };
const asStatus = (value: string | undefined): CodeRequestStatus => (value === "pending" || value === "approved" || value === "rejected" ? value : "none");

export const getCodeAccess = createServerFn({ method: "POST" }).handler(async (): Promise<CodeAccess> => {
  setResponseHeader("Cache-Control", "private, no-store");
  const { codeAccessSession, hashCodeToken } = await import("./code-access.server");
  const session = await codeAccessSession();
  const now = Date.now();
  const first = !session.data.device || !session.data.trialAt;
  if (first) await session.update({ device: crypto.randomUUID(), trialAt: now });
  let request: CodeRequestStatus = "none";
  if (!first && session.data.device) {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data } = await supabaseAdmin.from("code_access_requests").select("status").eq("device_hash", hashCodeToken("device", session.data.device)).maybeSingle();
    request = asStatus(data?.status);
  }
  return codeAccessState({ owner: !!session.data.owner, trialAt: first ? null : session.data.trialAt ?? null, now, request });
});

export const requestCodeAccess = createServerFn({ method: "POST" })
  .inputValidator((data) => z.object({ email: z.string().max(300), trap: z.string().max(200).optional() }).parse(data))
  .handler(async ({ data }): Promise<{ ok: true; request: CodeRequestStatus } | { ok: false; error: string }> => {
    setResponseHeader("Cache-Control", "private, no-store");
    const email = cleanRequestEmail(data.email);
    if (!email) return { ok: false, error: "اكتب بريدًا إلكترونيًا صحيحًا." };
    const { codeAccessSession, hashCodeToken } = await import("./code-access.server");
    const session = await codeAccessSession();
    if (!session.data.device) return { ok: false, error: "حدّث الصفحة ثم أعد المحاولة." };
    const deviceHash = hashCodeToken("device", session.data.device);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const existing = await supabaseAdmin.from("code_access_requests").select("status").eq("device_hash", deviceHash).maybeSingle();
    if (existing.data) return { ok: true, request: asStatus(existing.data.status) };
    const id = crypto.randomUUID();
    const token = `${crypto.randomUUID()}${crypto.randomUUID()}`.replaceAll("-", "");
    const { error } = await supabaseAdmin.from("code_access_requests").insert({ id, email, device_hash: deviceHash, decision_hash: hashCodeToken("decision", token) });
    if (error) return error.code === "23505" ? { ok: true, request: "pending" } : { ok: false, error: "تعذر إرسال الطلب. حاول مرة أخرى." };
    // Stored requests always reach the owner's list; the email is skipped for bots and during floods.
    const recent = await supabaseAdmin.from("code_access_requests").select("id", { count: "exact", head: true }).gte("created_at", new Date(Date.now() - 60 * 60 * 1000).toISOString());
    if (!data.trap && (recent.count ?? 0) <= 20) {
      const origin = reviewLinkOrigin(getRequestHeader("x-forwarded-host") ?? getRequestHeader("host"));
      const { notifyOwner } = await import("@lovable.dev/email-js");
      await notifyOwner(
        { subject: "طلب اشتراك جديد في محرر الأكواد", text: `البريد: ${email}\n\nافتح الرابط لتختار الموافقة أو الرفض:\n${origin}/code-requests?token=${token}`, replyTo: email },
        { apiKey: process.env["LOVABLE_API_KEY"], idempotencyKey: `code-access-request-${id}` },
      );
    }
    return { ok: true, request: "pending" };
  });

export const unlockCodeOwner = createServerFn({ method: "POST" })
  .inputValidator((data) => z.object({ password: z.string().min(1).max(128) }).parse(data))
  .handler(async ({ data }) => {
    setResponseHeader("Cache-Control", "private, no-store");
    const { ownerSignIn } = await import("./admin-login.server");
    const owner = await ownerSignIn(data.password.trim());
    if (!owner) return { ok: false as const };
    await owner.client.auth.signOut({ scope: "local" });
    const { codeAccessSession } = await import("./code-access.server");
    await (await codeAccessSession()).update({ owner: true });
    return { ok: true as const };
  });

const tokenSchema = z.string().regex(/^[0-9a-f]{64}$/).optional();

export const listCodeRequests = createServerFn({ method: "POST" })
  .inputValidator((data) => z.object({ token: tokenSchema }).parse(data))
  .handler(async ({ data }): Promise<{ owner: boolean; items: CodeRequestItem[] }> => {
    setResponseHeader("Cache-Control", "private, no-store");
    const { codeAccessSession, hashCodeToken } = await import("./code-access.server");
    const owner = !!(await codeAccessSession()).data.owner;
    if (!owner && !data.token) return { owner, items: [] };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const base = supabaseAdmin.from("code_access_requests").select("id,email,status,created_at");
    const { data: rows, error } = owner
      ? await base.order("created_at", { ascending: false }).order("id").limit(200)
      : await base.eq("decision_hash", hashCodeToken("decision", data.token ?? "")).limit(1);
    if (error) throw new Error("تعذر تحميل الطلبات.");
    return { owner, items: (rows ?? []).map((row) => ({ id: row.id, email: row.email, status: asStatus(row.status) as CodeRequestItem["status"], createdAt: row.created_at })) };
  });

export const decideCodeRequest = createServerFn({ method: "POST" })
  .inputValidator((data) => z.object({ id: z.string().uuid(), approve: z.boolean(), token: tokenSchema }).parse(data))
  .handler(async ({ data }) => {
    setResponseHeader("Cache-Control", "private, no-store");
    const { codeAccessSession, hashCodeToken } = await import("./code-access.server");
    const owner = !!(await codeAccessSession()).data.owner;
    if (!owner && !data.token) return { ok: false as const };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const status = data.approve ? "approved" : "rejected";
    const decidedAt = new Date().toISOString();
    let update = supabaseAdmin.from("code_access_requests").update({ status, decided_at: decidedAt }).eq("id", data.id).neq("status", status);
    if (!owner) update = update.eq("decision_hash", hashCodeToken("decision", data.token ?? ""));
    const { error } = await update;
    if (error) return { ok: false as const };
    return { ok: true as const, status };
  });
