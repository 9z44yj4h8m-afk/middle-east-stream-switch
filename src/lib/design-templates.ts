export const DESIGN_TEMPLATE_STORAGE_KEY = "almoghani-selected-design-template";

export const templatePages = [
  { id: "home", label: "الرئيسية" },
  { id: "channels", label: "القنوات" },
  { id: "sections", label: "الأقسام" },
] as const;

export type TemplatePage = (typeof templatePages)[number]["id"];

export const designTemplates = [
  {
    id: "majlis",
    number: "01",
    name: "المجلس",
    englishName: "MAJLIS",
    mood: "فخامة هادئة",
    description: "أسود عميق وذهبي دافئ، مع مشغّل واضح ومساحات مريحة تناسب هوية المغني.",
    details: "واجهة راقية تجعل البث بطل الصفحة، وتعرض الأقسام ببطاقات واسعة سهلة القراءة.",
    features: ["ذهبي على أسود", "مشغّل بارز", "بطاقات واسعة"],
    className: "dt-majlis",
    layout: "centered",
  },
  {
    id: "platform",
    number: "02",
    name: "المنصّة",
    englishName: "PLATFORM",
    mood: "سرعة ووضوح",
    description: "ترتيب عملي مستوحى من منصات الرياضة، للوصول إلى القناة بأقل عدد من الخطوات.",
    details: "قائمة قنوات قريبة من المشغّل، عناوين قوية، وتنقّل مباشر يناسب الاستخدام اليومي.",
    features: ["قائمة قنوات سريعة", "أحمر وردي واضح", "تنقّل عملي"],
    className: "dt-platform",
    layout: "sidebar",
  },
  {
    id: "horizon",
    number: "03",
    name: "الأفق",
    englishName: "HORIZON",
    mood: "سينمائي جريء",
    description: "صور كبيرة وعناوين لافتة وتفاصيل سماوية، لتجربة مشاهدة غامرة وحديثة.",
    details: "يعتمد على المشهد البصري أولًا، مع محتوى مرتب ومسارات واضحة للأفلام والقنوات.",
    features: ["صور سينمائية", "تفاصيل سماوية", "عناوين جريئة"],
    className: "dt-horizon",
    layout: "cinematic",
  },
  {
    id: "oasis",
    number: "04",
    name: "الواحة",
    englishName: "OASIS",
    mood: "خفيف ومرتّب",
    description: "خلفية فاتحة وأخضر عميق، بتصميم بسيط مريح للعين ومناسب لكل أفراد العائلة.",
    details: "مساحات بيضاء واضحة وألوان طبيعية، مع بطاقات مرتبة وأزرار كبيرة سهلة الاستخدام.",
    features: ["فاتح ومريح", "أخضر طبيعي", "بطاقات بسيطة"],
    className: "dt-oasis",
    layout: "bento",
  },
] as const;

export type DesignTemplate = (typeof designTemplates)[number];
export type DesignTemplateId = DesignTemplate["id"];

export function isDesignTemplateId(value: string | null): value is DesignTemplateId {
  return designTemplates.some((template) => template.id === value);
}
