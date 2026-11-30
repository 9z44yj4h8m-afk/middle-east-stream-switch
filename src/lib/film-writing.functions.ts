import { createServerFn } from "@tanstack/react-start";
import { generateResponse, GatewayError, PaymentRequiredError, RateLimitError } from "@lovable.dev/ai-gateway";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { filmWritingInput, filmWritingOutput, filmWritingInstructions, filmWritingPrompt } from "./film-writing";

export const suggestFilmDescription = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => filmWritingInput.parse(input))
  .handler(async ({ data, context }) => {
    const role = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (role.error || role.data !== true) throw new Error("هذه الأداة للمالك فقط.");
    try {
      const response = await generateResponse({
        model: "openai/gpt-6-astra",
        instructions: filmWritingInstructions,
        input: [{ role: "user", content: [{ type: "input_text", text: filmWritingPrompt(data) }] }],
        reasoning: { effort: "low" },
        text: { format: { type: "json_schema", name: "film_description", strict: true, schema: {
          type: "object", properties: { description: { type: "string" } }, required: ["description"], additionalProperties: false,
        } } },
      });
      if (response.status !== "completed") throw new Error("لم يكتمل الاقتراح؛ بقي وصفك كما هو.");
      let text = "";
      for (const item of response.output ?? []) {
        if (item.type !== "message") continue;
        for (const content of item.content) {
          if (content.type === "refusal") throw new Error("تعذّر تقديم اقتراح لهذا النص؛ بقي وصفك كما هو.");
          if (content.type === "output_text") text += content.text;
        }
      }
      return filmWritingOutput.parse(JSON.parse(text));
    } catch (error) {
      if (error instanceof PaymentRequiredError) throw new Error("رصيد الذكاء غير كافٍ؛ بقي وصفك كما هو.");
      if (error instanceof RateLimitError) throw new Error("الأداة مشغولة الآن؛ انتظر قليلًا قبل المحاولة.");
      if (error instanceof GatewayError) throw new Error("تعذّر إكمال الاقتراح؛ بقي وصفك كما هو ولم تُعد المحاولة تلقائيًا.");
      throw new Error("تعذّر تقديم اقتراح صالح؛ بقي وصفك كما هو.");
    }
  });