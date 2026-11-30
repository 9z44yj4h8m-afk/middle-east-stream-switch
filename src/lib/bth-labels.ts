export const BTH_LABELS_SETTING_KEY = "bth_button_labels";
export const BTH_LABEL_MAX_LENGTH = 36;

export type BthButtonLabels = {
  startBroadcast: string;
  startAudience: string;
  stopAudience: string;
  minimizeScreen: string;
  maximizeScreen: string;
  copyLink: string;
  shareLink: string;
  playStream: string;
  refreshStream: string;
  screenSource: string;
  cameraSource: string;
  previewSite: string;
  broadcastPanel: string;
  controlPanel: string;
};

export type BthButtonLabelKey = keyof BthButtonLabels;

export const DEFAULT_BTH_BUTTON_LABELS: Readonly<BthButtonLabels> = {
  startBroadcast: "بدء الشاشة",
  startAudience: "بدء البث للجمهور",
  stopAudience: "إنهاء بث الجمهور",
  minimizeScreen: "تصغير الشاشة",
  maximizeScreen: "تكبير الشاشة",
  copyLink: "نسخ الرابط",
  shareLink: "مشاركة",
  playStream: "تشغيل",
  refreshStream: "تحديث البث",
  screenSource: "الشاشة",
  cameraSource: "الكاميرا الخلفية",
  previewSite: "معاينة الموقع",
  broadcastPanel: "لوحة البث",
  controlPanel: "لوحة التحكم",
} as const;

export type BthButtonLabelField = {
  key: BthButtonLabelKey;
  title: string;
  group: "controls" | "links" | "topbar";
};

export const BTH_BUTTON_LABEL_FIELDS: readonly BthButtonLabelField[] = [
  { key: "startBroadcast", title: "زر بدء الشاشة (داخل اللوحة)", group: "controls" },
  { key: "startAudience", title: "زر بدء البث للجمهور", group: "controls" },
  { key: "stopAudience", title: "زر إنهاء بث الجمهور", group: "controls" },
  { key: "minimizeScreen", title: "زر تصغير الشاشة", group: "controls" },
  { key: "maximizeScreen", title: "زر تكبير الشاشة", group: "controls" },
  { key: "screenSource", title: "زر اختيار الشاشة", group: "controls" },
  { key: "cameraSource", title: "زر اختيار الكاميرا الخلفية", group: "controls" },
  { key: "copyLink", title: "زر نسخ رابط البث", group: "links" },
  { key: "shareLink", title: "زر مشاركة البث", group: "links" },
  { key: "playStream", title: "زر تشغيل الرابط", group: "links" },
  { key: "refreshStream", title: "زر تحديث البث", group: "links" },
  { key: "previewSite", title: "زر الشريط العلوي: معاينة الموقع", group: "topbar" },
  { key: "broadcastPanel", title: "زر الشريط العلوي: لوحة البث", group: "topbar" },
  { key: "controlPanel", title: "زر الشريط العلوي: لوحة التحكم", group: "topbar" },
] as const;

function cleanLabel(value: unknown, fallback: string): string {
  if (typeof value !== "string") return fallback;
  const stripped = Array.from(value, (ch) => {
    const code = ch.charCodeAt(0);
    return code < 32 || code === 127 ? " " : ch;
  }).join("");
  const normalized = stripped.replace(/\s+/g, " ").trim().slice(0, BTH_LABEL_MAX_LENGTH).trim();
  return normalized.length > 0 ? normalized : fallback;
}

export function normalizeBthButtonLabels(raw: unknown): BthButtonLabels {
  const src = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const startBroadcast = cleanLabel(src["startBroadcast"], DEFAULT_BTH_BUTTON_LABELS.startBroadcast);
  const startAudience = cleanLabel(src["startAudience"], DEFAULT_BTH_BUTTON_LABELS.startAudience);
  const refreshStream = cleanLabel(src["refreshStream"], DEFAULT_BTH_BUTTON_LABELS.refreshStream);
  return {
    startBroadcast: ["بداية البث", "مشاركة الشاشة"].includes(startBroadcast) ? DEFAULT_BTH_BUTTON_LABELS.startBroadcast : startBroadcast,
    startAudience: startAudience === "بدء البث" ? DEFAULT_BTH_BUTTON_LABELS.startAudience : startAudience,
    stopAudience: cleanLabel(src["stopAudience"], DEFAULT_BTH_BUTTON_LABELS.stopAudience),
    minimizeScreen: cleanLabel(src["minimizeScreen"], DEFAULT_BTH_BUTTON_LABELS.minimizeScreen),
    maximizeScreen: cleanLabel(src["maximizeScreen"], DEFAULT_BTH_BUTTON_LABELS.maximizeScreen),
    copyLink: cleanLabel(src["copyLink"], DEFAULT_BTH_BUTTON_LABELS.copyLink),
    shareLink: cleanLabel(src["shareLink"], DEFAULT_BTH_BUTTON_LABELS.shareLink),
    playStream: cleanLabel(src["playStream"], DEFAULT_BTH_BUTTON_LABELS.playStream),
    refreshStream: refreshStream === "تحديث" ? DEFAULT_BTH_BUTTON_LABELS.refreshStream : refreshStream,
    screenSource: cleanLabel(src["screenSource"], DEFAULT_BTH_BUTTON_LABELS.screenSource),
    cameraSource: cleanLabel(src["cameraSource"], DEFAULT_BTH_BUTTON_LABELS.cameraSource) === "الكاميرا"
      ? DEFAULT_BTH_BUTTON_LABELS.cameraSource
      : cleanLabel(src["cameraSource"], DEFAULT_BTH_BUTTON_LABELS.cameraSource),
    previewSite: cleanLabel(src["previewSite"], DEFAULT_BTH_BUTTON_LABELS.previewSite),
    broadcastPanel: cleanLabel(src["broadcastPanel"], DEFAULT_BTH_BUTTON_LABELS.broadcastPanel),
    controlPanel: cleanLabel(src["controlPanel"], DEFAULT_BTH_BUTTON_LABELS.controlPanel),
  };
}

export function hasCustomBthButtonLabels(labels: BthButtonLabels): boolean {
  return BTH_BUTTON_LABEL_FIELDS.some(({ key }) => labels[key] !== DEFAULT_BTH_BUTTON_LABELS[key]);
}
