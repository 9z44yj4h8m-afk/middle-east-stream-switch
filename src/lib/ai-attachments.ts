import { z } from "zod";

export const AI_ATTACHMENT_ACCEPT =
  "image/jpeg,image/png,image/webp,application/pdf,.txt,.md,.csv,.json,.html,.htm,.css,.js,.ts,.xml,.svg,.yaml,.yml,.sql";
const TEXT_EXTENSIONS = new Set([
  "txt",
  "md",
  "csv",
  "json",
  "html",
  "htm",
  "css",
  "js",
  "ts",
  "xml",
  "svg",
  "yaml",
  "yml",
  "sql",
]);
export const AI_ATTACHMENT_MAX_BYTES = 4 * 1024 * 1024;
export const AI_ATTACHMENT_MAX_COUNT = 3;
const supportedTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
  "text/plain",
] as const;

export const AiAttachmentSchema = z
  .object({
    name: z.string().trim().min(1).max(180),
    mediaType: z.enum(supportedTypes),
    data: z
      .string()
      .min(1)
      .max(Math.ceil(AI_ATTACHMENT_MAX_BYTES / 3) * 4 + 100),
  })
  .superRefine((file, ctx) => {
    if (file.mediaType === "text/plain") {
      if (file.data.length > 40000)
        ctx.addIssue({ code: "custom", message: "الملف النصي طويل جدًا." });
      return;
    }
    const prefix = `data:${file.mediaType};base64,`;
    if (!file.data.startsWith(prefix)) {
      ctx.addIssue({ code: "custom", message: "صيغة المرفق غير صالحة." });
      return;
    }
    const base64 = file.data.slice(prefix.length);
    if (!/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) {
      ctx.addIssue({ code: "custom", message: "بيانات المرفق غير صالحة." });
      return;
    }
    try {
      const bytes = atob(base64);
      const signatureOk =
        file.mediaType === "application/pdf"
          ? bytes.startsWith("%PDF-")
          : file.mediaType === "image/png"
            ? bytes.startsWith("\x89PNG\r\n\x1a\n")
            : file.mediaType === "image/jpeg"
              ? bytes.startsWith("\xff\xd8\xff")
              : bytes.startsWith("RIFF") && bytes.slice(8, 12) === "WEBP";
      if (!signatureOk || bytes.length > AI_ATTACHMENT_MAX_BYTES)
        ctx.addIssue({ code: "custom", message: "الملف غير صالح أو حجمه كبير." });
    } catch {
      ctx.addIssue({ code: "custom", message: "تعذّر قراءة المرفق." });
    }
  });

export const AiAttachmentsSchema = z
  .array(AiAttachmentSchema)
  .max(AI_ATTACHMENT_MAX_COUNT)
  .superRefine((files, ctx) => {
    if (files.reduce((sum, file) => sum + file.data.length, 0) > 11 * 1024 * 1024) {
      ctx.addIssue({ code: "custom", message: "الحجم الإجمالي للمرفقات كبير جدًا." });
    }
  });
export type AiAttachment = z.infer<typeof AiAttachmentSchema>;

export async function readAiAttachment(file: File): Promise<AiAttachment> {
  if (!file.size || file.size > AI_ATTACHMENT_MAX_BYTES)
    throw new Error("اختر ملفًا لا يتجاوز 4 ميجابايت.");
  const extension = file.name.split(".").pop()?.toLowerCase();
  const mediaType = TEXT_EXTENSIONS.has(extension ?? "")
    ? "text/plain"
    : file.type;
  if (!supportedTypes.some((type) => type === mediaType))
    throw new Error("المتاح: صور JPG وPNG وWebP، وPDF، وملفات نصية وبرمجية (TXT، MD، CSV، JSON، HTML، CSS، JS، SVG).");
  const data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      typeof reader.result === "string"
        ? resolve(reader.result)
        : reject(new Error("تعذّر قراءة الملف."));
    reader.onerror = () => reject(new Error("تعذّر قراءة الملف."));
    if (mediaType === "text/plain") reader.readAsText(file);
    else reader.readAsDataURL(file);
  });
  const parsed = AiAttachmentSchema.safeParse({ name: file.name, mediaType, data });
  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "تعذّر إرفاق الملف.");
  return parsed.data;
}

export function attachmentInput(file: AiAttachment) {
  if (file.mediaType.startsWith("image/"))
    return { type: "input_image" as const, image_url: file.data, detail: "auto" as const };
  if (file.mediaType === "application/pdf")
    return { type: "input_file" as const, filename: file.name, file_data: file.data };
  return { type: "input_text" as const, text: `ملف مرفق: ${file.name}\n${file.data}` };
}
