import type { RoyalConfig } from "./royal-config";

export const SITE_TEMPLATE_IDS = [
  "classic-royal",
  "shahid-cinema",
  "royal-flagship",
  "gold-studio",
  "vision-glass",
  "gulf-superapp",
] as const;

export type SiteTemplateId = (typeof SITE_TEMPLATE_IDS)[number];
export type ShowcaseTemplateId = Exclude<SiteTemplateId, "classic-royal">;

export interface SiteTemplateDefinition {
  id: ShowcaseTemplateId;
  number: string;
  name: string;
  subtitle: string;
  styleLabel: string;
  description: string;
  highlights: readonly [string, string, string];
  swatches: readonly [string, string, string, string];
  theme: RoyalConfig["theme"];
}

export const siteTemplates: readonly SiteTemplateDefinition[] = [
  {
    id: "shahid-cinema",
    number: "01",
    name: "شاهد سينما",
    subtitle: "أسلوب منصات البث العالمية",
    styleLabel: "سينمائي · Netflix / Shahid",
    description:
      "واجهة عريضة ببانر سينمائي بارز وصفوف أفقية فخمة للقنوات السعودية والخليجية والمسلسلات البدوية والأفلام مع شريط علوي زجاجي.",
    highlights: ["بانر سينمائي ضخم", "صفوف أفقية للمحتوى", "تشغيل مباشر سريع"],
    swatches: ["#07080d", "#131624", "#e50914", "#f8fafc"],
    theme: {
      background: "#07080d",
      panel: "#131624",
      primary: "#e50914",
      secondary: "#ff6b72",
      text: "#f8fafc",
      muted: "#a8b0c3",
      border: "#252b40",
      font: "Cairo",
      fontScale: "md",
      radius: 12,
    },
  },
  {
    id: "royal-flagship",
    number: "02",
    name: "الملكي المطوّر",
    subtitle: "هوية المغني العنابية بحلّة فاخرة",
    styleLabel: "ملكي · عنابي وفضي",
    description:
      "تطوير فاخر لهويتك العنابية وشعار التاج، يجمع شاشة البث المباشر بجانب العنوان الملكي مع بطاقات بارزة لأقسام المنصة.",
    highlights: ["شعار التاج الملكي", "شاشة معاينة حية", "بطاقات أقسام فاخرة"],
    swatches: ["#090307", "#1a0a13", "#e51d4d", "#ff91a8"],
    theme: {
      background: "#090307",
      panel: "#1a0a13",
      primary: "#e51d4d",
      secondary: "#ff91a8",
      text: "#f6eef1",
      muted: "#bfa9b2",
      border: "#6e2d45",
      font: "IBM Plex Sans Arabic",
      fontScale: "md",
      radius: 14,
    },
  },
  {
    id: "gold-studio",
    number: "03",
    name: "الاستوديو الذهبي",
    subtitle: "مركز بث وتلفزيون مباشر",
    styleLabel: "بث مباشر · أسود وذهبي",
    description:
      "تصميم استوديو بث فاخر يضع الشاشة المباشرة وقائمة القنوات السريعة في صدارة الصفحة بتبويبات فورية ولمسات ذهبية راقية.",
    highlights: ["شاشة وقنوات جنبًا لجنب", "تصفية سريعة بالتصنيف", "فخامة الأسود والذهبي"],
    swatches: ["#070706", "#15130d", "#d4af37", "#f5d67b"],
    theme: {
      background: "#070706",
      panel: "#15130d",
      primary: "#d4af37",
      secondary: "#f5d67b",
      text: "#faf6ee",
      muted: "#b8ae99",
      border: "#4a3d1c",
      font: "Cairo",
      fontScale: "md",
      radius: 10,
    },
  },
  {
    id: "vision-glass",
    number: "04",
    name: "أفق الزجاج",
    subtitle: "واجهة زجاجية هادئة وحديثة",
    styleLabel: "زجاجي · Apple TV+ / OSN+",
    description:
      "أزرق ليلي عميق مع بطاقات زجاجية شفافة وشريط تنقل عائم وشبكة عرض واسعة تبرز صور الأفلام والمسلسلات بوضوح عالٍ.",
    highlights: ["شريط تنقل زجاجي عائم", "شبكة عرض متوازنة", "ألوان ليلية مريحة"],
    swatches: ["#050914", "#0f182e", "#38bdf8", "#e2e8f0"],
    theme: {
      background: "#050914",
      panel: "#0f182e",
      primary: "#38bdf8",
      secondary: "#93c5fd",
      text: "#f8fafc",
      muted: "#9db0cc",
      border: "#223457",
      font: "IBM Plex Sans Arabic",
      fontScale: "md",
      radius: 18,
    },
  },
  {
    id: "gulf-superapp",
    number: "05",
    name: "تطبيق المغني السريع",
    subtitle: "تجربة جوال فائقة السرعة",
    styleLabel: "تطبيق شامل · Mobile-First",
    description:
      "مبني لراحة الاستخدام بيد واحدة على الجوال: دائرة قنوات «مباشر الآن» في الأعلى، شبكة خدمات سريعة لكل أقسامك، وشريط سفلي ثابت.",
    highlights: ["شريط قصص القنوات الحية", "شبكة وصول سريع للأقسام", "شريط تنقل سفلي للتطبيق"],
    swatches: ["#0a0b10", "#161824", "#10b981", "#f59e0b"],
    theme: {
      background: "#0a0b10",
      panel: "#161824",
      primary: "#10b981",
      secondary: "#f59e0b",
      text: "#f4f6fb",
      muted: "#9ca3b8",
      border: "#262a3d",
      font: "Tajawal",
      fontScale: "md",
      radius: 16,
    },
  },
] as const;

export function isShowcaseTemplateId(value: string | null | undefined): value is ShowcaseTemplateId {
  return siteTemplates.some((t) => t.id === value);
}

export function getSiteTemplate(id: ShowcaseTemplateId): SiteTemplateDefinition {
  return siteTemplates.find((t) => t.id === id) ?? siteTemplates[0]!;
}