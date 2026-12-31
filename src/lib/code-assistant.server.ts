import { requireApiUser } from "@/lib/auth-request.server";
import { ASSISTANT_SYSTEM_PROMPT, prepareAssistantTurns } from "@/lib/code-assistant";

const DEEPSEEK_URL = "https://api.deepseek.com/chat/completions";
const DEEPSEEK_MODEL = "deepseek-flash";
const MAX_BODY = 200_000;

const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "cache-control": "no-store" } });

/** Owner-only bridge between /ai1 and DeepSeek; the key stays on the server. */
export async function serveCodeAssistant(request: Request): Promise<Response> {
  const auth = await requireApiUser(request);
  if (!auth.ok) return auth.response;
  const { data: owner, error } = await auth.client.rpc("has_role", { _user_id: auth.userId, _role: "admin" });
  if (error) return json({ error: "تعذّر التحقق من الحساب." }, 503);
  if (!owner) return json({ error: "المساعد يعمل بحساب المالك فقط." }, 403);

  const raw = await request.text();
  if (!raw || raw.length > MAX_BODY) return json({ error: "بيانات الطلب غير صالحة" }, 400);
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ error: "بيانات الطلب غير صالحة" }, 400);
  }
  const turns = prepareAssistantTurns(body);
  if (!turns) return json({ error: "بيانات الطلب غير صالحة" }, 400);

  const key = process.env["DEEPSEEK_API_KEY"];
  if (!key) return json({ error: "المساعد غير مربوط بمفتاح DeepSeek بعد." }, 503);

  let upstream: Response;
  try {
    upstream = await fetch(DEEPSEEK_URL, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: DEEPSEEK_MODEL,
        messages: [{ role: "system", content: ASSISTANT_SYSTEM_PROMPT }, ...turns],
        temperature: 0.3,
        stream: false,
      }),
      signal: AbortSignal.timeout(45_000),
    });
  } catch {
    return json({ error: "تعذّر الاتصال بخادم DeepSeek، حاول مرة أخرى." }, 502);
  }
  if (!upstream.ok) {
    console.error(`DeepSeek request failed [${upstream.status}]: ${(await upstream.text()).slice(0, 500)}`);
    const reason =
      upstream.status === 401 ? "مفتاح DeepSeek غير صحيح." : upstream.status === 402 ? "رصيد DeepSeek غير كافٍ." : `فشل الاتصال بخادم DeepSeek (رمز الخطأ: ${upstream.status})`;
    return json({ error: reason }, 502);
  }
  const result = (await upstream.json().catch(() => null)) as { choices?: { message?: { content?: unknown } }[] } | null;
  const reply = result?.choices?.[0]?.message?.content;
  return json({ reply: typeof reply === "string" && reply ? reply : "لم يتم استلام رد من المساعد." });
}
