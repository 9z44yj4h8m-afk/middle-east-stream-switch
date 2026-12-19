export type SiteAdminTool = { title: string; description: string; path: string };
export type SiteAdminEntry = { id: string; title: string; subtitle: string; sitePath: string; adminPath: string; tools: SiteAdminTool[] };
export const siteAdminCatalog: SiteAdminEntry[] = [
  { id: "home", title: "الرئيسية", subtitle: "إدارة الصفحة الرئيسية", sitePath: "/", adminPath: "/admin", tools: [
    { title: "الهوية والشعار", description: "اسم الموقع والشعارات والألوان", path: "/admin?tab=branding" },
    { title: "الأزرار والأقسام", description: "ترتيب أقسام الرئيسية ومحتواها", path: "/admin?tab=layout" },
    { title: "النصوص والتواصل", description: "عناوين الصفحة وبيانات التواصل", path: "/admin?tab=texts" },
  ] },
  { id: "live", title: "البث المباشر", subtitle: "إدارة موقع البث", sitePath: "/bth", adminPath: "/bth/admin", tools: [
    { title: "إعدادات البث", description: "إدارة البث والأزرار والشعار", path: "/bth-dashboard" },
    { title: "مواعيد البث", description: "تعديل جدول البث", path: "/schedule-admin" },
  ] },
  { id: "bein", title: "بي ان سبورت", subtitle: "إدارة القنوات الرياضية", sitePath: "/bein", adminPath: "/bein/admin", tools: [
    { title: "إدارة القنوات", description: "إضافة القنوات وتعديلها", path: "/control" },
    { title: "ترتيب القنوات والأقسام", description: "القنوات وصور الأقسام", path: "/manage-channels" },
  ] },
  { id: "site", title: "الموقع", subtitle: "إدارة بوابة أقسام الموقع", sitePath: "/portal", adminPath: "/portal/admin", tools: [
    { title: "صور الأقسام", description: "صور الأقسام وعناوينها وترتيبها", path: "/admin?tab=sections" },
    { title: "الأعضاء والصلاحيات", description: "إدارة حسابات أعضاء الموقع", path: "/admin?tab=members" },
  ] },
  { id: "voices", title: "الأصوات", subtitle: "إدارة موقع الأصوات", sitePath: "/22", adminPath: "/22/admin", tools: [
    { title: "خصائص الأصوات", description: "إعدادات الأصوات والنصوص", path: "/100" },
    { title: "إدارة أصوات الشات", description: "الأصوات والمقاطع وإعدادات الشات", path: "/admin-chat" },
  ] },
  { id: "code", title: "محرر الأكواد", subtitle: "إدارة اشتراكات المحرر", sitePath: "/code", adminPath: "/code/admin", tools: [
    { title: "طلبات الاشتراك", description: "الموافقة على الطلبات أو رفضها", path: "/code-requests" },
  ] },
  { id: "share", title: "مشاركة الشاشة", subtitle: "لوحة موقع مشاركة الشاشة", sitePath: "/Share", adminPath: "/Share/admin", tools: [] },
  { id: "screen", title: "بث الشاشة", subtitle: "إدارة استوديو بث الشاشة", sitePath: "/bth-dashboard", adminPath: "/bth-dashboard/admin", tools: [
    { title: "البث والشعار", description: "أدوات الالتقاط وشعار البث واتجاهاته", path: "/bth-dashboard" },
  ] },
  { id: "channels", title: "القنوات المباشرة", subtitle: "إدارة موقع القنوات", sitePath: "/live", adminPath: "/live/admin", tools: [
    { title: "لوحة القنوات", description: "إضافة القنوات وتعديلها وترتيبها", path: "/control" },
  ] },
  { id: "chat", title: "الشات", subtitle: "إدارة موقع الشات", sitePath: "/chat", adminPath: "/chat/admin", tools: [
    { title: "إعدادات الشات", description: "الغرف والأعضاء والمظهر والأصوات", path: "/admin-chat" },
  ] },
  { id: "ai", title: "المغني الذكي", subtitle: "إدارة موقع الذكاء الاصطناعي", sitePath: "/ai", adminPath: "/ai/admin", tools: [
    { title: "إعدادات المغني الذكي", description: "إدارة إعدادات صفحة المساعد", path: "/admin_ai" },
  ] },
  { id: "iptv", title: "IPTV", subtitle: "إدارة كتالوج تطبيق IPTV", sitePath: "/iptv", adminPath: "/iptv/admin", tools: [
    { title: "قنوات التطبيق", description: "إدارة كتالوج القنوات المشترك", path: "/control" },
    { title: "الأفلام", description: "إدارة الأفلام في الكتالوج المشترك", path: "/admin?tab=movies" },
  ] },
  { id: "mic", title: "تحويل الصوت", subtitle: "لوحة موقع تحويل الصوت", sitePath: "/mic", adminPath: "/mic/admin", tools: [
    { title: "إعدادات الأصوات", description: "خصائص الأصوات المشتركة", path: "/100" },
  ] },
  { id: "movies", title: "الأفلام", subtitle: "إدارة موقع الأفلام", sitePath: "/movies", adminPath: "/movies/admin", tools: [
    { title: "إدارة الأفلام", description: "تعديل الأفلام وظهورها", path: "/admin?tab=movies" },
  ] },
  { id: "call", title: "اتصال صوت وصورة", subtitle: "لوحة موقع الاتصال", sitePath: "/call", adminPath: "/call/admin", tools: [] },
  { id: "sport", title: "المباريات", subtitle: "لوحة موقع المباريات", sitePath: "/sport", adminPath: "/sport/admin", tools: [] },
  { id: "100", title: "خصائص الأصوات", subtitle: "لوحة موقع خصائص الأصوات", sitePath: "/100", adminPath: "/100/admin", tools: [{ title: "تعديل خصائص الأصوات", description: "إدارة إعدادات الأصوات الحالية", path: "/100" }] },
  { id: "voice-chat", title: "الدردشة الصوتية", subtitle: "لوحة موقع الدردشة الصوتية", sitePath: "/voice-chat", adminPath: "/voice-chat/admin", tools: [] },
  { id: "aleem", title: "عليم العقارية", subtitle: "لوحة موقع عليم العقارية", sitePath: "/aleem", adminPath: "/aleem/admin", tools: [] },
  { id: "panel", title: "مصمم اللوحات", subtitle: "لوحة موقع مصمم اللوحات", sitePath: "/panel", adminPath: "/panel/admin", tools: [] },
  { id: "links", title: "اختصار الروابط", subtitle: "لوحة موقع اختصار الروابط", sitePath: "/links", adminPath: "/links/admin", tools: [{ title: "إدارة الروابط", description: "إضافة الروابط المختصرة وتعديلها", path: "/links" }] },
  { id: "mail", title: "البريد", subtitle: "لوحة موقع البريد", sitePath: "/mail", adminPath: "/mail/admin", tools: [] },
  { id: "sms", title: "الرسائل", subtitle: "لوحة موقع الرسائل", sitePath: "/sms", adminPath: "/sms/admin", tools: [] },
  { id: "youtube", title: "يوتيوب", subtitle: "لوحة موقع يوتيوب", sitePath: "/youtube", adminPath: "/youtube/admin", tools: [] },
  { id: "quran", title: "القرآن الكريم", subtitle: "لوحة موقع القرآن الكريم", sitePath: "/quran", adminPath: "/quran/admin", tools: [] },
  { id: "bedouin-drama", title: "البدوية دراما", subtitle: "لوحة موقع البدوية دراما", sitePath: "/bedouin-drama", adminPath: "/bedouin-drama/admin", tools: [] },
  { id: "vip", title: "مكتبة VIP", subtitle: "لوحة موقع مكتبة VIP", sitePath: "/vip", adminPath: "/vip/admin", tools: [] },
];
export function findSiteAdmin(id: string): SiteAdminEntry {
  const entry = siteAdminCatalog.find((site) => site.id === id);
  if (!entry) throw new Error("Unknown site dashboard");
  return entry;
}
