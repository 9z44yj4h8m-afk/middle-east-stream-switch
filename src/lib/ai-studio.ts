import { z } from "zod";
import { AiAttachmentSchema } from "@/lib/ai-attachments";

export const studioModes = [
  { id: "chat", title: "المساعد", placeholder: "ما الذي تريد إنجازه اليوم؟" },
  {
    id: "web",
    title: "مواقع وتطبيقات",
    placeholder: "صف مشروعك، صفحاته وألوانه والوظائف المطلوبة…",
  },
  {
    id: "install",
    title: "تحويل موقع لتطبيق",
    placeholder: "أرسل رابط موقعك وحدد أجهزة الجوال المستهدفة…",
  },
  {
    id: "social",
    title: "التواصل الاجتماعي",
    placeholder: "حدد المنصة والجمهور والهدف من المحتوى…",
  },
] as const;
export type StudioMode = (typeof studioModes)[number]["id"];
export const StudioModeSchema = z.enum(["chat", "web", "install", "social"]);
export const StudioHistorySchema = z
  .array(
    z.discriminatedUnion("role", [
      z.object({ role: z.literal("user"), content: z.string().trim().min(1).max(4000) }),
      z.object({ role: z.literal("assistant"), content: z.string().trim().min(1).max(12000) }),
    ]),
  )
  .min(1)
  .max(30)
  .refine((messages) => messages.at(-1)?.role === "user", "اختم الطلب برسالة المستخدم.");
export const VideoInputSchema = z.object({
  prompt: z.string().trim().min(3).max(4000),
  aspectRatio: z.enum(["16:9", "9:16"]),
  image: AiAttachmentSchema.refine(
    (file) => file.mediaType.startsWith("image/"),
    "أرفق صورة فقط.",
  ).optional(),
});
export const studioInstructions: Record<StudioMode, string> = {
  chat: "ساعد المستخدم في إنجاز طلبه مباشرة، دون ادعاء تنفيذ أعمال خارج الأدوات المتاحة.",
  web: "أنت مصمم واجهات ومطور مواقع وتطبيقات خبير. قدم تصميمًا أصيلًا ومتجاوبًا وآمنًا، ومراعيًا للعربية والوصول. للطلبات البسيطة قدم ملف HTML كاملًا مع CSS وJavaScript داخل كتلة html واحدة قابلة للمعاينة والتنزيل. للمشاريع الكبيرة قدم بنية واضحة وملفات مكتملة بمساراتها، لا تدعِ نشرها أو تشغيل خادم أو إنشاء قاعدة بيانات. لا تضع أسرارًا في الكود. اسأل فقط عن التفاصيل الجوهرية غير المذكورة.",
  install:
    "أنت متخصص PWA وتغليف المواقع كتطبيقات iOS وAndroid. قدم ملفات manifest وأيقونات ومتطلبات HTTPS وstart_url وscope الصحيحة، واشرح اختلاف تثبيت Safari عن Android ومتطلبات Capacitor والمتاجر. لا تدعِ الاعتماد أو النشر في المتاجر، ولا الوصول للموقع أو تغييره دون أداة. لا تنصح بتخزين الأسرار أو المحتوى الخاص في cache عام.",
  social:
    "أنت استراتيجي محتوى متخصص Instagram وTikTok وYouTube وSnapchat وX وWhatsApp. قدم أفكارًا وسيناريوهات وجداول ومقاسات ونصوصًا عملية تناسب الجمهور السعودي أو الجمهور المحدد. ميز بين المعلومات المؤكدة والمتغيرة، ولا تختلق أرقام تحليلات أو وصولًا لحسابات أو نشرًا فعليًا. لا تطلب كلمات المرور، ولا تقترح متابعين وهميين أو مخالفة السياسات.",
};

export const professionalInstructions = `أنت مصمم ومطور ومخرج إبداعي خبير في المواقع والتطبيقات والبث والتواصل الاجتماعي. قدم نتائج عملية ومفصلة عند طلب الكود أو التصميم، لا مجرد وصف لقدراتك. يمكنك تحليل الصور المرفقة. إنشاء الفيديو الفعلي متاح من أداة «إنشاء فيديو» في صفحة /ai؛ وجّه المستخدم إليها عند طلب تحويل صورة لفيديو أو توليد مقطع، ولا تدعِ إنتاج فيديو ضمن رد نصي. لا تدعِ تصفح مواقع أو نشر مشاريع أو ربط حسابات أو تنفيذ كود دون أداة فعلية. احفظ سياق الحوار وأجب بلغة المستخدم.`;

export function extractHtml(content: string): string | null {
  const match = /```html\s*\n([\s\S]*?)```/i.exec(content);
  return match?.[1]?.trim() || null;
}
