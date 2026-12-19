import { CancelledError, GatewayError, PaymentRequiredError, RateLimitError, streamResponse } from "@lovable.dev/ai-gateway";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { requireApiUser } from "@/lib/auth-request.server";
import {
  STUDIO_BUCKET, STUDIO_MAX_CHARS, STUDIO_PDF_MAX_BYTES, STUDIO_VISION_MAX_BYTES,
  mergeStudioFiles, parseStudioFiles, parseStudioOutput, studioFileKind,
} from "@/lib/design-studio";
import { STUDIO_INSTRUCTIONS } from "@/lib/design-studio.server";

const Body = z.object({
  chatId: z.string().uuid(),
  prompt: z.string().trim().min(1).max(6000),
  fileIds: z.array(z.string().uuid()).max(8).default([]),
  baseVersionId: z.string().uuid().nullish(),
});

type StudioEvent =
  | { type: "delta"; text: string }
  | { type: "done"; versionId: string | null }
  | { type: "error"; message: string };

const sse = (event: StudioEvent) => new TextEncoder().encode(`data: ${JSON.stringify(event)}\n\n`);

function errorMessageFor(err: unknown): string {
  if (err instanceof PaymentRequiredError) return "رصيد الذكاء الاصطناعي غير كافٍ حاليًا.";
  if (err instanceof RateLimitError) return "الطلبات كثيرة الآن، حاول مرة أخرى بعد ثوانٍ.";
  if (err instanceof CancelledError) return "تم إيقاف الرد.";
  if (err instanceof GatewayError) return "تعذّر إكمال الرد الآن، حاول مرة أخرى.";
  return "حدث خطأ غير متوقع، حاول مرة أخرى.";
}

// Signed-in members only: every read and write below runs under the caller's own row-level access.
export const Route = createFileRoute("/api/public/studio-chat")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      POST: async ({ request }) => {
        const auth = await requireApiUser(request);
        if (!auth.ok) return auth.response;
        const db = auth.client;
        const parsed = Body.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return Response.json({ error: "طلب غير صالح." }, { status: 400 });
        const { chatId, prompt, fileIds, baseVersionId } = parsed.data;

        const { data: chat } = await db.from("studio_chats").select("id,title").eq("id", chatId).maybeSingle();
        if (!chat) return Response.json({ error: "المحادثة غير موجودة." }, { status: 404 });

        const [history, base, latest, files] = await Promise.all([
          db.from("studio_messages").select("role,content").eq("chat_id", chatId).order("created_at", { ascending: false }).limit(10),
          baseVersionId
            ? db.from("studio_versions").select("number,files").eq("chat_id", chatId).eq("id", baseVersionId).maybeSingle()
            : db.from("studio_versions").select("number,files").eq("chat_id", chatId).order("number", { ascending: false }).limit(1).maybeSingle(),
          db.from("studio_versions").select("number").eq("chat_id", chatId).order("number", { ascending: false }).limit(1).maybeSingle(),
          fileIds.length ? db.from("studio_files").select("id,name,size,mime,path,summary").in("id", fileIds) : Promise.resolve({ data: [], error: null }),
        ]);
        if (history.error || base.error || latest.error || files.error) return Response.json({ error: "تعذّر قراءة المحادثة." }, { status: 503 });

        const saved = await db.from("studio_messages").insert({ chat_id: chatId, user_id: auth.userId, role: "user", content: prompt, file_ids: (files.data ?? []).map((file) => file.id) });
        if (saved.error) return Response.json({ error: "تعذّر حفظ الرسالة." }, { status: 503 });

        const baseFiles = parseStudioFiles(base.data?.files);
        const media: ({ type: "input_image"; image_url: string; detail: "high" } | { type: "input_file"; filename: string; file_url: string })[] = [];
        const notes: string[] = [];
        for (const file of files.data ?? []) {
          const kind = studioFileKind(file.name, file.mime);
          const size = Number(file.size);
          notes.push(file.summary || `الملف: ${file.name}`);
          if ((kind === "image" && size <= STUDIO_VISION_MAX_BYTES) || (kind === "pdf" && size <= STUDIO_PDF_MAX_BYTES)) {
            const signed = await db.storage.from(STUDIO_BUCKET).createSignedUrl(file.path, 900);
            if (signed.data) media.push(kind === "image" ? { type: "input_image", image_url: signed.data.signedUrl, detail: "high" } : { type: "input_file", filename: file.name, file_url: signed.data.signedUrl });
          }
        }
        const project = baseFiles.length
          ? `Current project files (version ${base.data?.number ?? "?"}):\n${baseFiles.map((file) => `--- ${file.path} ---\n${file.content}`).join("\n\n")}`.slice(0, STUDIO_MAX_CHARS)
          : "There are no project files yet.";
        const text = `${project}\n\n${notes.length ? `Attached files:\n${notes.join("\n\n")}\n\n` : ""}Request:\n${prompt}`;

        const input = [
          ...(history.data ?? []).reverse().filter((m) => m.content.trim()).map((m) =>
            m.role === "assistant"
              ? { role: "assistant" as const, content: [{ type: "output_text" as const, text: m.content.slice(0, 4000) }] }
              : { role: "user" as const, content: [{ type: "input_text" as const, text: m.content.slice(0, 4000) }] }),
          { role: "user" as const, content: [{ type: "input_text" as const, text }, ...media] },
        ];

        let stream: Awaited<ReturnType<typeof streamResponse<"openai/gpt-6-astra">>>;
        try {
          stream = await streamResponse({ model: "openai/gpt-6-astra", instructions: STUDIO_INSTRUCTIONS, input, reasoning: { effort: "medium" } }, { signal: request.signal });
        } catch (err) {
          if (err instanceof GatewayError) console.error("studio chat", err.code, err.httpStatus);
          return Response.json({ error: errorMessageFor(err) }, { status: err instanceof PaymentRequiredError ? 402 : err instanceof RateLimitError ? 429 : 502 });
        }

        const body = new ReadableStream<Uint8Array>({
          async start(controller) {
            try {
              let raw = "";
              for await (const event of stream) {
                if (event.type === "response.output_text.delta" && event.delta) {
                  raw += event.delta;
                  controller.enqueue(sse({ type: "delta", text: event.delta }));
                }
              }
              const output = parseStudioOutput(raw);
              const changed = output.files.filter((file) => file.complete || file.content.trim());
              let versionId: string | null = null;
              if (changed.length) {
                const version = await db.from("studio_versions").insert({
                  chat_id: chatId, user_id: auth.userId, number: (latest.data?.number ?? 0) + 1,
                  title: prompt.slice(0, 80), files: mergeStudioFiles(baseFiles, changed),
                }).select("id").single();
                if (version.error) throw version.error;
                versionId = version.data.id;
              }
              const reply = output.reply || (changed.length ? "تم تجهيز النسخة." : "لم يصل رد مفهوم، حاول مرة أخرى.");
              const message = await db.from("studio_messages").insert({ chat_id: chatId, user_id: auth.userId, role: "assistant", content: reply, version_id: versionId });
              if (message.error) throw message.error;
              await db.from("studio_chats").update({ updated_at: new Date().toISOString(), ...(chat.title === "محادثة جديدة" && output.title ? { title: output.title } : {}) }).eq("id", chatId);
              controller.enqueue(sse({ type: "done", versionId }));
            } catch (err) {
              if (err instanceof GatewayError) console.error("studio chat stream", err.code, err.httpStatus);
              else if (!request.signal.aborted) console.error("studio chat stream", err);
              if (!(err instanceof CancelledError) && !request.signal.aborted) controller.enqueue(sse({ type: "error", message: errorMessageFor(err) }));
            } finally {
              controller.close();
            }
          },
        });
        return new Response(body, { headers: { "content-type": "text/event-stream; charset=utf-8", "cache-control": "no-cache, no-transform" } });
      },
    },
  },
});
