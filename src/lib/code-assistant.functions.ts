import { createServerFn } from "@tanstack/react-start";
import { GatewayError, PaymentRequiredError, RateLimitError, streamResponse } from "@lovable.dev/ai-gateway";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { normalizePath } from "./code-project";

const inputSchema = z.object({
  prompt: z.string().trim().min(1).max(2000),
  active: z.string().max(400),
  files: z.array(z.object({ path: z.string().max(400), content: z.string().max(200_000) })).max(60),
});

const INSTRUCTIONS = `You are the coding assistant inside a browser code editor for static websites made of HTML, CSS and JavaScript files.
Write or fix code as the user asks. Reply in the language the user wrote in.
Return "reply": a short plain explanation of what you did, without code blocks.
Return "files": every file you created or changed, each with its relative path and its COMPLETE new content. Return an empty list when you only answer a question.
Use only .html, .css and .js files with relative paths. Link stylesheets with <link rel="stylesheet"> and scripts with <script src>. No build tools, frameworks that need compiling, or server code.`;

export type CodeAssistantResult = { ok: true; reply: string; files: { path: string; content: string }[] } | { ok: false; error: string };

export const askCodeAssistant = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => inputSchema.parse(data))
  .handler(async ({ data }): Promise<CodeAssistantResult> => {
    if (data.files.reduce((sum, file) => sum + file.content.length, 0) > 300_000) return { ok: false, error: "المشروع كبير جدًا على المساعد. احذف بعض الملفات ثم حاول." };
    const project = data.files.map((file) => `--- ${file.path} ---\n${file.content}`).join("\n\n");
    try {
      const stream = await streamResponse({
        model: "openai/gpt-6-astra",
        instructions: INSTRUCTIONS,
        input: [{ role: "user", content: [{ type: "input_text", text: `Open file: ${data.active}\n\nProject files:\n${project}\n\nRequest:\n${data.prompt}` }] }],
        reasoning: { effort: "low" },
        text: {
          format: {
            type: "json_schema",
            name: "code_changes",
            strict: true,
            schema: {
              type: "object",
              properties: {
                reply: { type: "string" },
                files: {
                  type: "array",
                  items: { type: "object", properties: { path: { type: "string" }, content: { type: "string" } }, required: ["path", "content"], additionalProperties: false },
                },
              },
              required: ["reply", "files"],
              additionalProperties: false,
            },
          },
        },
      });
      let text = "";
      for await (const event of stream) if (event.type === "response.output_text.delta" && event.delta) text += event.delta;
      const parsed = z.object({ reply: z.string(), files: z.array(z.object({ path: z.string(), content: z.string() })) }).safeParse(JSON.parse(text));
      if (!parsed.success) return { ok: false, error: "لم يصل رد مفهوم من المساعد. حاول مرة أخرى." };
      const files = parsed.data.files.flatMap((file) => {
        const path = normalizePath(file.path);
        return path ? [{ path, content: file.content }] : [];
      });
      return { ok: true, reply: parsed.data.reply, files };
    } catch (error) {
      if (error instanceof PaymentRequiredError) return { ok: false, error: "رصيد الذكاء الاصطناعي انتهى. أضف رصيدًا ثم حاول." };
      if (error instanceof RateLimitError) return { ok: false, error: "المساعد مشغول الآن. انتظر قليلًا ثم حاول." };
      if (error instanceof GatewayError) console.error("code assistant", error.code, error.httpStatus);
      else console.error("code assistant", error);
      return { ok: false, error: "تعذر الوصول إلى المساعد الآن. حاول مرة أخرى." };
    }
  });
