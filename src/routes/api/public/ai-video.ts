import {
  generateVideo,
  getVideo,
  downloadVideo,
  GatewayError,
  PaymentRequiredError,
  PermissionDeniedError,
  RateLimitError,
} from "@lovable.dev/ai-gateway";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth-request.server";
import { VideoInputSchema } from "@/lib/ai-studio";
import { signVideoToken, verifyVideoToken } from "@/lib/ai-video-token.server";

const RequestSchema = z.discriminatedUnion("action", [
  VideoInputSchema.extend({ action: z.literal("generate") }),
  z.object({ action: z.enum(["status", "download"]), token: z.string().min(1).max(2000) }),
]);
const JobSchema = z.object({
  status: z.enum(["queued", "in_progress", "completed", "failed"]),
  progress: z.number().optional(),
});

export const Route = createFileRoute("/api/public/ai-video")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      POST: async ({ request }) => {
        const auth = await requireApiUser(request);
        if (!auth.ok) return auth.response;
        const secret = process.env["SITE_GATE_SECRET"];
        if (!secret)
          return Response.json({ error: "خدمة الفيديو غير مهيأة بعد." }, { status: 503 });
        let raw: unknown;
        try {
          const reader = request.body?.getReader();
          if (!reader) throw new Error();
          let text = "";
          let size = 0;
          const decoder = new TextDecoder();
          while (true) {
            const chunk = await reader.read();
            if (chunk.done) break;
            size += chunk.value.byteLength;
            if (size > 6 * 1024 * 1024) {
              await reader.cancel();
              return Response.json({ error: "حجم الصورة كبير جدًا." }, { status: 413 });
            }
            text += decoder.decode(chunk.value, { stream: true });
          }
          raw = JSON.parse(text + decoder.decode());
        } catch {
          return Response.json({ error: "طلب غير صالح." }, { status: 400 });
        }
        const parsed = RequestSchema.safeParse(raw);
        if (!parsed.success)
          return Response.json(
            { error: "اكتب وصفًا واضحًا وأرفق صورة JPG أو PNG أو WebP فقط." },
            { status: 400 },
          );
        try {
          const data = parsed.data;
          if (data.action === "generate") {
            const job = await generateVideo(
              {
                model: "google/gemini-omni-1.1-flash",
                input: data.image
                  ? [
                      { type: "text", text: data.prompt },
                      {
                        type: "image",
                        mime_type: data.image.mediaType,
                        data: data.image.data.split(",")[1] ?? "",
                      },
                    ]
                  : data.prompt,
                response_format: {
                  type: "video",
                  duration: "6s",
                  resolution: "720p",
                  aspect_ratio: data.aspectRatio,
                },
              },
              { signal: request.signal },
            );
            if (job.status === "failed")
              return Response.json(
                { error: "لم تتمكن خدمة الفيديو من تنفيذ الطلب. لم يُنشأ مقطع." },
                { status: 422 },
              );
            return Response.json(
              {
                token: await signVideoToken(auth.userId, job.id, secret),
                status: job.status,
                progress: job.progress,
              },
              { headers: { "cache-control": "no-store" } },
            );
          }
          let jobId: string;
          try {
            jobId = await verifyVideoToken(data.token, auth.userId, secret);
          } catch {
            return Response.json(
              { error: "الفيديو غير متاح لهذا الحساب أو انتهت صلاحيته." },
              { status: 403 },
            );
          }
          if (data.action === "download") {
            const binary = await downloadVideo(jobId);
            return new Response(binary.body, {
              headers: {
                "content-type": "video/mp4",
                "content-disposition": 'attachment; filename="almoghani-video.mp4"',
                "cache-control": "private, no-store",
              },
            });
          }
          const job = JobSchema.parse(await getVideo(jobId));
          return Response.json(
            {
              status: job.status,
              progress: job.progress ?? 0,
              ...(job.status === "failed"
                ? { error: "تعذّر إنشاء الفيديو. جرّب طلبًا جديدًا إذا رغبت." }
                : {}),
            },
            { headers: { "cache-control": "no-store" } },
          );
        } catch (err) {
          const status =
            err instanceof PaymentRequiredError
              ? 402
              : err instanceof PermissionDeniedError
                ? 403
                : err instanceof RateLimitError
                  ? 429
                  : 502;
          const error =
            status === 402
              ? "رصيد إنشاء الفيديو غير كافٍ."
              : status === 403
                ? "خدمة الفيديو غير مسموحة حاليًا لهذا الحساب."
                : status === 429
                  ? "خدمة الفيديو مشغولة؛ حاول لاحقًا."
                  : "تعذّر إكمال الطلب؛ لا تُعد الإرسال تلقائيًا، فقد يكون إنشاء الفيديو قد بدأ بالفعل.";
          if (err instanceof GatewayError) console.error("AI video failure", err.code, err.ids);
          return Response.json({ error }, { status });
        }
      },
    },
  },
});
