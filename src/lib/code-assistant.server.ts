import { GatewayError, PaymentRequiredError, RateLimitError, streamResponse } from "@lovable.dev/ai-gateway";
import { requireApiUser } from "@/lib/auth-request.server";
import { ASSISTANT_SYSTEM_PROMPT, prepareAssistantTurns } from "@/lib/code-assistant";

const MAX_BODY = 200_000;

const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "cache-control": "no-store" } });

/** Owner-only bridge between /ai1 and the built-in AI; the model call stays on the server. */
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

  try {
    const stream = await streamResponse({
      model: "openai/gpt-6-astra",
      instructions: ASSISTANT_SYSTEM_PROMPT,
      input: turns.map((turn) => ({ role: turn.role, content: turn.content })),
      reasoning: { effort: "low" },
    });
    let reply = "";
    for await (const event of stream) if (event.type === "response.output_text.delta" && event.delta) reply += event.delta;
    return json({ reply: reply || "لم يتم استلام رد من المساعد." });
  } catch (error) {
    if (error instanceof PaymentRequiredError) return json({ error: "رصيد الذكاء الاصطناعي انتهى. أضف رصيدًا ثم حاول." }, 502);
    if (error instanceof RateLimitError) return json({ error: "المساعد مشغول الآن. انتظر قليلًا ثم حاول." }, 502);
    if (error instanceof GatewayError) console.error("owner assistant", error.code, error.httpStatus);
    else console.error("owner assistant", error);
    return json({ error: "تعذّر الوصول إلى المساعد الآن، حاول مرة أخرى." }, 502);
  }
}
