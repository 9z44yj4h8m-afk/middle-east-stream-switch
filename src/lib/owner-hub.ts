// One catalog for the unified owner dashboard: the owner's headings in his order,
// each holding the existing protected panels. Panels keep their own guards.
export type HubPanel = { id: string; label: string; path: string };
export type HubSection = { id: string; title: string; note: string; panels: HubPanel[] };

export const hubSections: HubSection[] = [
  { id: "home", title: "الرئيسية", note: "كل شيء يخص الرئيسية", panels: [
    { id: "identity", label: "الهوية والمحتوى", path: "/platform-admin" },
    { id: "view", label: "عرض الرئيسية", path: "/" },
  ] },
  { id: "live", title: "البث المباشر", note: "كل شيء يخص البث", panels: [
    { id: "studio", label: "لوحة البث", path: "/bth-dashboard" },
    { id: "schedule", label: "مواعيد البث", path: "/admin?tab=schedule" },
    { id: "private", label: "المشاهدة الخاصة", path: "/bth-private-embed" },
  ] },
  { id: "bein", title: "بي ان سبورت", note: "قنوات بي ان والمباريات", panels: [
    { id: "channels", label: "لوحة القنوات", path: "/control" },
    { id: "manage", label: "إدارة القنوات", path: "/manage-channels" },
    { id: "page", label: "صفحة بي ان", path: "/bein" },
    { id: "sport", label: "جدول المباريات", path: "/sport" },
  ] },
  { id: "site", title: "الموقع", note: "كل شيء يخص الموقع", panels: [
    { id: "admin", label: "لوحة الموقع", path: "/admin" },
    { id: "chat", label: "لوحة الشات", path: "/admin-chat" },
    { id: "ai", label: "إدارة المغني الذكي", path: "/admin_ai" },
    { id: "links", label: "اختصار الروابط", path: "/links" },
    { id: "designer", label: "مصمم اللوحات", path: "/panel" },
  ] },
  { id: "voices", title: "الأصوات", note: "أصوات الشات وتحويل الصوت", panels: [
    { id: "settings", label: "خصائص الأصوات", path: "/100" },
    { id: "say", label: "لوحة الأصوات", path: "/22" },
    { id: "mic", label: "تحويل الصوت", path: "/mic" },
  ] },
  { id: "code", title: "محرر الأكواد", note: "المحرر وطلبات الاشتراك", panels: [
    { id: "editor", label: "المحرر", path: "/code" },
    { id: "requests", label: "طلبات الاشتراك", path: "/code-requests" },
  ] },
  { id: "share", title: "مشاركة الشاشة", note: "مشاركة متبادلة بين جهازين", panels: [
    { id: "share", label: "مشاركة الشاشة", path: "/Share" },
  ] },
  { id: "screen", title: "بث الشاشة", note: "بث شاشتك وشعار البث", panels: [
    { id: "capture", label: "بث الشاشة والشعار", path: "/bth-dashboard" },
    { id: "watch", label: "صفحة البث", path: "/bth" },
  ] },
];

// Panels that must stay loaded once opened, so moving between headings never stops a running broadcast.
export const keepAlivePaths = ["/bth-dashboard"];

export function resolveHub(sectionId?: string, panelId?: string) {
  const section = hubSections.find((s) => s.id === sectionId) ?? hubSections[0]!;
  const panel = section.panels.find((p) => p.id === panelId) ?? section.panels[0]!;
  return { section, panel };
}

export function loadedPaths(opened: string[], current: string) {
  const kept = opened.filter((p) => keepAlivePaths.includes(p) && p !== current);
  return [...new Set([...kept, current])];
}
