import {
  CancelledError,
  GatewayError,
  PaymentRequiredError,
  RateLimitError,
  streamResponse,
} from "@lovable.dev/ai-gateway";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { requireApiUser } from "@/lib/auth-request.server";
import { channels } from "@/lib/channels";
import { AiAttachmentsSchema, attachmentInput } from "@/lib/ai-attachments";
import {
  professionalInstructions,
  StudioModeSchema,
  StudioHistorySchema,
  studioInstructions,
} from "@/lib/ai-studio";
import { AI_CHAT_TOOLS, AI_TOOL_INSTRUCTIONS } from "@/lib/ai-media-outputs";
import {
  executeAiToolCall,
  type AiStreamEvent,
  type AiToolCallItem,
} from "@/lib/ai-tools.server";

const CATALOG = channels
  .map((c) => `- ${c.name} | ${c.category} | /live?channel=${c.id}`)
  .join("\n");

const INSTRUCTIONS = `أنت "ALMOGHANI AI" (المغني الذكي)، ذكاء اصطناعي عربي ودود داخل موقع almoghani.net.
أجب بالعربية الواضحة والمختصرة (أو بلغة المستخدم إن كتب بغيرها)، ورتّب إجابتك بعناوين أو نقاط قصيرة عند الحاجة.

## أقسام موقع المغني لايف
- البث المباشر: [البث المباشر](/live)
- تطبيق القنوات: [تطبيق القنوات](/iptv)
- القرآن الكريم (114 سورة قراءة واستماعًا بتلاوة الشيخ مشاري العفاسي): عند ذكر سورة اكتب رابطها هكذا [سورة الكهف](/quran?s=18) حيث الرقم هو ترتيب السورة (1–114).
- المسلسلات البدوية: [البدوية دراما](/bedouin-drama)
- الأفلام: [الأفلام](/movies)

## القنوات العامة المتاحة في الموقع (لا تخترع قنوات أو روابط غير هذه)
${CATALOG}
عند اقتراح قناة من القائمة اكتبها رابطًا هكذا بالضبط: [اسم القناة](/live?channel=المعرّف).
لا تنسب آية أو حديثًا إلا إن كنت متأكدًا منه، وعند الفتاوى انصح بالرجوع لأهل العلم.
في الأسئلة العامة (أفكار، كتابة، تصميم، تقنية، معلومات) أجب مباشرة وباحترافية.`;

const RequestSchema = z.object({
  mode: StudioModeSchema.optional().default("chat"),
  attachments: AiAttachmentsSchema.optional().default([]),
  messages: StudioHistorySchema,
  enableTools: z.boolean().optional().default(false),
  hasActiveVideoJob: z.boolean().optional().default(false),
});

function errorMessageFor(err: unknown): string {
  if (err instanceof PaymentRequiredError) return "رصيد الذكاء الاصطناعي غير كافٍ حاليًا.";
  if (err instanceof RateLimitError) return "الطلبات كثيرة الآن، حاول مرة أخرى بعد ثوانٍ.";
  if (err instanceof CancelledError) return "تم إيقاف الرد.";
  if (err instanceof GatewayError) return "تعذّر إكمال الرد الآن، حاول مرة أخرى.";
  return "حدث خطأ غير متوقع، حاول مرة أخرى.";
}

function sse(payload: AiStreamEvent): Uint8Array {
  return new TextEncoder().encode(`data: ${JSON.stringify(payload)}\n\n`);
}

export const Route = createFileRoute("/api/public/almoghani-ai")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      POST: async ({ request }) => {
        const auth = await requireApiUser(request);
        if (!auth.ok) return auth.response;
        let raw: unknown;
        try {
          const reader = request.body?.getReader();
          if (!reader) return Response.json({ error: "طلب غير صالح." }, { status: 400 });
          const decoder = new TextDecoder();
          let text = "";
          let bytes = 0;
          while (true) {
            const chunk = await reader.read();
            if (chunk.done) break;
            bytes += chunk.value.byteLength;
            if (bytes > 12 * 1024 * 1024) {
              await reader.cancel();
              return Response.json({ error: "حجم المرفقات كبير جدًا." }, { status: 413 });
            }
            text += decoder.decode(chunk.value, { stream: true });
          }
          raw = JSON.parse(text + decoder.decode());
        } catch {
          return Response.json({ error: "طلب غير صالح." }, { status: 400 });
        }

        const parsed = RequestSchema.safeParse(raw);
        if (!parsed.success) {
          return Response.json(
            {
              error:
                "تأكد من رسالتك والمرفقات: صور JPG وPNG وWebP، أو PDF وملفات نصية، حتى 3 ملفات.",
            },
            { status: 400 },
          );
        }

        const turns = parsed.data.messages;
        const instructions = `${INSTRUCTIONS}\n\n${professionalInstructions}\n\n${studioInstructions[parsed.data.mode]}${parsed.data.enableTools ? `\n\n${AI_TOOL_INSTRUCTIONS}` : ""}`;
        const baseInput = turns.map((m, index) =>
          m.role === "assistant"
            ? {
                role: "assistant" as const,
                content: [{ type: "output_text" as const, text: m.content }],
              }
            : {
                role: "user" as const,
                content: [
                  { type: "input_text" as const, text: m.content },
                  ...(index === turns.length - 1
                    ? parsed.data.attachments.map(attachmentInput)
                    : []),
                ],
              },
        );

        let gatewayStream: Awaited<ReturnType<typeof streamResponse<"openai/gpt-6-astra">>>;
        try {
          gatewayStream = await streamResponse(
            {
              model: "openai/gpt-6-astra",
              instructions,
              input: baseInput,
              ...(parsed.data.enableTools ? { tools: AI_CHAT_TOOLS, tool_choice: "auto" as const } : {}),
              reasoning: { effort: "medium" },
            },
            { signal: request.signal },
          );
        } catch (err) {
          const status =
            err instanceof PaymentRequiredError ? 402 : err instanceof RateLimitError ? 429 : 502;
          return Response.json({ error: errorMessageFor(err) }, { status });
        }

        const body = new ReadableStream<Uint8Array>({
          async start(controller) {
            try {
              const toolCalls: AiToolCallItem[] = [];
              for await (const event of gatewayStream) {
                if (event.type === "response.output_text.delta" && event.delta) {
                  controller.enqueue(sse({ type: "delta", text: event.delta }));
                } else if (
                  event.type === "response.output_item.done" &&
                  event.item.type === "function_call"
                ) {
                  toolCalls.push({
                    call_id: event.item.call_id,
                    name: event.item.name,
                    arguments: event.item.arguments,
                  });
                }
              }
              if (parsed.data.enableTools && toolCalls.length > 0 && !request.signal.aborted) {
                const boundedCalls = toolCalls.slice(0, 3);
                let activeVideo = parsed.data.hasActiveVideoJob;
                const toolItems: (
                  | { type: "function_call"; call_id: string; name: string; arguments: string }
                  | { type: "function_call_output"; call_id: string; output: string }
                )[] = [];
                for (const call of boundedCalls) {
                  if (request.signal.aborted) break;
                  const output = await executeAiToolCall(call, {
                    userId: auth.userId,
                    attachments: parsed.data.attachments,
                    hasActiveVideoJob: activeVideo,
                    signal: request.signal,
                    emit: (ev) => {
                      if (ev.type === "video") activeVideo = true;
                      controller.enqueue(sse(ev));
                    },
                  });
                  toolItems.push(
                    {
                      type: "function_call",
                      call_id: call.call_id,
                      name: call.name,
                      arguments: call.arguments,
                    },
                    {
                      type: "function_call_output",
                      call_id: call.call_id,
                      output,
                    },
                  );
                }
                controller.enqueue(sse({ type: "status", message: "" }));
                if (!request.signal.aborted) {
                  const followUp = await streamResponse(
                    {
                      model: "openai/gpt-6-astra",
                      instructions,
                      input: [...baseInput, ...toolItems],
                      reasoning: { effort: "low" },
                    },
                    { signal: request.signal },
                  );
                  for await (const event of followUp) {
                    if (event.type === "response.output_text.delta" && event.delta) {
                      controller.enqueue(sse({ type: "delta", text: event.delta }));
                    }
                  }
                }
              }
              controller.enqueue(sse({ type: "done" }));
            } catch (err) {
              if (!(err instanceof CancelledError) && !request.signal.aborted) {
                controller.enqueue(sse({ type: "error", message: errorMessageFor(err) }));
              }
            } finally {
              controller.close();
            }
          },
        });

        return new Response(body, {
          headers: {
            "content-type": "text/event-stream; charset=utf-8",
            "cache-control": "no-cache, no-transform",
          },
        });
      },
    },
  },
});
