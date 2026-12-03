import { z } from "zod";

export const SAFE_OUTPUT_MIME_TYPES = [
  "text/plain",
  "text/markdown",
  "text/csv",
  "application/json",
  "text/html",
  "text/css",
  "application/javascript",
  "image/svg+xml",
  "application/xml",
] as const;

export type SafeOutputMimeType = (typeof SAFE_OUTPUT_MIME_TYPES)[number];

const EXT_BY_MIME: Record<SafeOutputMimeType, string> = {
  "text/plain": "txt",
  "text/markdown": "md",
  "text/csv": "csv",
  "application/json": "json",
  "text/html": "html",
  "text/css": "css",
  "application/javascript": "js",
  "image/svg+xml": "svg",
  "application/xml": "xml",
};

export type AiGeneratedFile = {
  id: string;
  name: string;
  mimeType: SafeOutputMimeType;
  content: string;
  description: string;
};

export type AiGeneratedImage = {
  id: string;
  url: string;
  filename: string;
  prompt: string;
};

export type AiGeneratedVideo = {
  id: string;
  token: string;
  status: "queued" | "in_progress" | "completed" | "failed";
  progress: number;
  prompt: string;
  aspectRatio: "16:9" | "9:16";
  error?: string;
};

export const CreateFileArgsSchema = z.object({
  filename: z.string().trim().min(1).max(120),
  mimeType: z.enum(SAFE_OUTPUT_MIME_TYPES),
  content: z.string().min(1).max(200_000),
  description: z.string().trim().max(240),
});

export const CreateImageArgsSchema = z.object({
  prompt: z.string().trim().min(3).max(2000),
  size: z.enum(["1024x1024", "1536x1024", "1024x1536"]),
  editAttachedImage: z.boolean(),
});

export const CreateVideoArgsSchema = z.object({
  prompt: z.string().trim().min(3).max(2000),
  aspectRatio: z.enum(["16:9", "9:16"]),
  useAttachedImage: z.boolean(),
});

export function sanitizeOutputFilename(raw: string, mimeType: SafeOutputMimeType): string {
  const ext = EXT_BY_MIME[mimeType];
  const stripped = raw
    .replace(/\.\.+/g, "")
    .replace(/[/\\:*?"<>|\u0000-\u001f]+/g, "-")
    .replace(/^[-.]+/, "")
    .replace(/-+/g, "-")
    .trim()
    .slice(0, 80);
  const base = stripped || `almoghani-file.${ext}`;
  const lower = base.toLowerCase();
  if (lower.endsWith(`.${ext}`)) return base;
  const withoutDot = base.replace(/\.+$/, "");
  return `${withoutDot || "almoghani-file"}.${ext}`;
}

export function buildGeneratedFile(raw: unknown, id: string): AiGeneratedFile | null {
  const parsed = CreateFileArgsSchema.safeParse(raw);
  if (!parsed.success) return null;
  const name = sanitizeOutputFilename(parsed.data.filename, parsed.data.mimeType);
  return {
    id,
    name,
    mimeType: parsed.data.mimeType,
    content: parsed.data.content,
    description: parsed.data.description,
  };
}

export const AI_CHAT_TOOLS = [
  {
    type: "function" as const,
    name: "create_file",
    strict: true,
    parameters: {
      type: "object",
      properties: {
        filename: { type: "string", description: "File name with extension, e.g. report.txt, table.csv, site.html, logo.svg, data.json" },
        mimeType: { type: "string", enum: [...SAFE_OUTPUT_MIME_TYPES] },
        content: { type: "string", description: "Complete file text content ready for download" },
        description: { type: "string", description: "Short Arabic label describing the file" },
      },
      required: ["filename", "mimeType", "content", "description"],
      additionalProperties: false,
    },
  },
  {
    type: "function" as const,
    name: "create_image",
    strict: true,
    parameters: {
      type: "object",
      properties: {
        prompt: { type: "string", description: "Detailed visual prompt describing the image to generate or the edit to apply" },
        size: { type: "string", enum: ["1024x1024", "1536x1024", "1024x1536"] },
        editAttachedImage: { type: "boolean", description: "True only when editing an image attached by the user in this turn" },
      },
      required: ["prompt", "size", "editAttachedImage"],
      additionalProperties: false,
    },
  },
  {
    type: "function" as const,
    name: "create_video",
    strict: true,
    parameters: {
      type: "object",
      properties: {
        prompt: { type: "string", description: "Detailed scene and motion prompt for generating a 6-second 720p video" },
        aspectRatio: { type: "string", enum: ["16:9", "9:16"] },
        useAttachedImage: { type: "boolean", description: "True when animating an image attached by the user in this turn" },
      },
      required: ["prompt", "aspectRatio", "useAttachedImage"],
      additionalProperties: false,
    },
  },
];

export const AI_TOOL_INSTRUCTIONS = `لديك أدوات حقيقية لإرسال ملفات وصور وفيديو للمستخدم داخل المحادثة:
- عند طلب إنشاء أو إرسال ملف (ملف نصي TXT، تقرير MD، جدول CSV، بيانات JSON، صفحة HTML، كود CSS/JS، رسم SVG، XML) استدعِ الأداة create_file بالمحتوى الكامل.
- عند طلب رسم أو تصميم أو توليد صورة، أو تعديل صورة أرفقها المستخدم، استدعِ الأداة create_image بوصف بصري دقيق (استخدم editAttachedImage: true فقط إذا أرفق المستخدم صورة وطلب تعديلها).
- عند طلب إنشاء فيديو أو تحويل صورة مرفقة إلى فيديو، استدعِ الأداة create_video بوصف حركة ومشهد واضح (استخدم useAttachedImage: true إذا أرفق المستخدم صورة لتحريكها).
لا تدّعِ إنشاء ملف أو صورة أو فيديو بدون استدعاء الأداة المناسبة. بعد نجاح الأداة اكتب ردًا عربيًا مختصرًا وواضحًا يوضح ما تم تجهيزه.`;