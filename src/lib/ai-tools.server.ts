import {
  CancelledError,
  editImage,
  GatewayError,
  generateImage,
  generateVideo,
  PaymentRequiredError,
  PermissionDeniedError,
  RateLimitError,
} from "@lovable.dev/ai-gateway";
import type { AiAttachment } from "@/lib/ai-attachments";
import {
  buildGeneratedFile,
  CreateImageArgsSchema,
  CreateVideoArgsSchema,
  type AiGeneratedFile,
  type AiGeneratedImage,
  type AiGeneratedVideo,
} from "@/lib/ai-media-outputs";
import { signVideoToken } from "@/lib/ai-video-token.server";

export type AiStreamEvent =
  | { type: "delta"; text: string }
  | { type: "status"; message: string }
  | { type: "file"; file: AiGeneratedFile }
  | { type: "image"; image: AiGeneratedImage }
  | { type: "video"; video: AiGeneratedVideo }
  | { type: "done" }
  | { type: "error"; message: string };

export type AiToolCallItem = {
  call_id: string;
  name: string;
  arguments: string;
};

export type AiToolContext = {
  userId: string;
  attachments: AiAttachment[];
  hasActiveVideoJob: boolean;
  signal: AbortSignal;
  emit: (event: AiStreamEvent) => void;
};

function dataUrlToBlob(dataUrl: string, mediaType: string): Blob {
  const base64 = dataUrl.split(",")[1] ?? "";
  const raw = atob(base64);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) bytes[i] = raw.charCodeAt(i);
  return new Blob([bytes], { type: mediaType });
}

function toolErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof PaymentRequiredError) return "رصيد الذكاء الاصطناعي غير كافٍ حاليًا.";
  if (err instanceof PermissionDeniedError) return "هذه الخدمة غير مسموحة حاليًا لهذا الحساب.";
  if (err instanceof RateLimitError) return "الطلبات كثيرة الآن، حاول مرة أخرى بعد قليل.";
  if (err instanceof CancelledError) return "تم إيقاف الطلب.";
  if (err instanceof GatewayError) return fallback;
  return fallback;
}

export async function executeAiToolCall(call: AiToolCallItem, ctx: AiToolContext): Promise<string> {
  let args: unknown;
  try {
    args = JSON.parse(call.arguments);
  } catch {
    return JSON.stringify({ ok: false, error: "بيانات الأداة غير صالحة." });
  }

  const id = `out-${crypto.randomUUID().slice(0, 8)}`;
  const attachedImage = ctx.attachments.find((file) => file.mediaType.startsWith("image/"));

  if (call.name === "create_file") {
    const file = buildGeneratedFile(args, id);
    if (!file) return JSON.stringify({ ok: false, error: "تعذّر تجهيز الملف المطلوب." });
    ctx.emit({ type: "file", file });
    return JSON.stringify({
      ok: true,
      filename: file.name,
      mimeType: file.mimeType,
      bytes: new TextEncoder().encode(file.content).byteLength,
    });
  }

  if (call.name === "create_image") {
    const parsed = CreateImageArgsSchema.safeParse(args);
    if (!parsed.success) return JSON.stringify({ ok: false, error: "وصف الصورة غير صالح." });
    const editing = parsed.data.editAttachedImage && !!attachedImage;
    ctx.emit({ type: "status", message: editing ? "جارٍ تعديل الصورة…" : "جارٍ إنشاء الصورة…" });
    try {
      const response = editing && attachedImage
        ? await editImage(
            {
              model: "openai/gpt-image-2.5-sunburst",
              image: dataUrlToBlob(attachedImage.data, attachedImage.mediaType),
              prompt: parsed.data.prompt,
              size: parsed.data.size,
              output_format: "png",
              quality: "medium",
            },
            { signal: ctx.signal },
          )
        : await generateImage(
            {
              model: "openai/gpt-image-2.5-sunburst",
              prompt: parsed.data.prompt,
              size: parsed.data.size,
              output_format: "png",
              quality: "medium",
            },
            { signal: ctx.signal },
          );
      const item = response.data?.[0];
      const url = item?.b64_json ? `data:image/png;base64,${item.b64_json}` : item?.url;
      if (!url) return JSON.stringify({ ok: false, error: "لم يتم إرجاع صورة من الخدمة." });
      const image: AiGeneratedImage = {
        id,
        url,
        filename: `almoghani-image-${id.slice(-4)}.png`,
        prompt: parsed.data.prompt,
      };
      ctx.emit({ type: "image", image });
      return JSON.stringify({ ok: true, filename: image.filename, edited: editing });
    } catch (err) {
      if (err instanceof GatewayError) console.error("AI image tool error", err.code, err.ids);
      return JSON.stringify({ ok: false, error: toolErrorMessage(err, "تعذّر إنشاء الصورة الآن.") });
    }
  }

  if (call.name === "create_video") {
    const parsed = CreateVideoArgsSchema.safeParse(args);
    if (!parsed.success) return JSON.stringify({ ok: false, error: "وصف الفيديو غير صالح." });
    if (ctx.hasActiveVideoJob) {
      return JSON.stringify({
        ok: false,
        error: "يوجد فيديو قيد الإنشاء بالفعل، انتظر اكتماله قبل بدء فيديو جديد.",
      });
    }
    const secret = process.env["SITE_GATE_SECRET"];
    if (!secret) return JSON.stringify({ ok: false, error: "خدمة الفيديو غير مهيأة حاليًا." });
    ctx.emit({ type: "status", message: "جارٍ بدء إنشاء الفيديو…" });
    try {
      const useImage = parsed.data.useAttachedImage && !!attachedImage;
      const job = await generateVideo(
        {
          model: "google/gemini-omni-1.1-flash",
          input: useImage && attachedImage
            ? [
                { type: "text", text: parsed.data.prompt },
                {
                  type: "image",
                  mime_type: attachedImage.mediaType,
                  data: attachedImage.data.split(",")[1] ?? "",
                },
              ]
            : parsed.data.prompt,
          response_format: {
            type: "video",
            duration: "6s",
            resolution: "720p",
            aspect_ratio: parsed.data.aspectRatio,
          },
        },
        { signal: ctx.signal },
      );
      if (job.status === "failed") {
        return JSON.stringify({ ok: false, error: "تعذّر بدء إنشاء الفيديو." });
      }
      const token = await signVideoToken(ctx.userId, job.id, secret);
      const video: AiGeneratedVideo = {
        id,
        token,
        status: job.status,
        progress: job.progress ?? 0,
        prompt: parsed.data.prompt,
        aspectRatio: parsed.data.aspectRatio,
      };
      ctx.emit({ type: "video", video });
      return JSON.stringify({ ok: true, status: job.status, aspectRatio: parsed.data.aspectRatio });
    } catch (err) {
      if (err instanceof GatewayError) console.error("AI video tool error", err.code, err.ids);
      return JSON.stringify({
        ok: false,
        error: toolErrorMessage(err, "تعذّر بدء إنشاء الفيديو؛ لا تُعد الإرسال تلقائيًا."),
      });
    }
  }

  return JSON.stringify({ ok: false, error: "أداة غير معروفة." });
}