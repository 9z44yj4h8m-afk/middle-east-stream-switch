import { z } from "zod";
import { homeCategoryCards } from "./section-content";
import { SITE_TEMPLATE_IDS } from "./site-templates";

export const ROYAL_SETTING_KEY = "almoghani_platform";
export const ROYAL_LOCAL_CACHE_KEY = "almoghani_platform_live_v1";
export const ROYAL_LIVE_EVENT = "almoghani:platform-updated";

export const CORE_SITE_LINKS = [
  { path: "/", label: "الرئيسية", domainUrl: "https://almoghani.net", description: "واجهة الموقع والهيرو والأقسام والبنرات" },
  { path: "/bth", label: "البث الشخصي", domainUrl: "https://almoghani.net/bth", description: "شاشة البث الشخصي ومشاركة الشاشة والكاميرا الخلفية" },
  { path: "/live", label: "البث المباشر", domainUrl: "https://almoghani.net/live", description: "مشغّل القنوات المباشرة ودليل البث" },
  { path: "/100", label: "إعدادات الأصوات", domainUrl: "https://almoghani.net/100", description: "إضافة وحذف وتخصيص لوحة الأصوات" },
  { path: "/mic", label: "المايك وتحويل الصوت", domainUrl: "https://almoghani.net/mic", description: "تغيير الصوت المباشر من المايك وتسجيله" },
] as const;

export const SITE_BRAND_LINKS = [
  { path: "/", label: "الرئيسية" },
  { path: "/bth", label: "البث الشخصي" },
  { path: "/live", label: "البث المباشر" },
  { path: "/100", label: "إعدادات الأصوات" },
  { path: "/mic", label: "المايك وتحويل الصوت" },
  { path: "/bth-dashboard", label: "لوحة البث" },
  { path: "/iptv", label: "تطبيق IPTV" },
  { path: "/vip", label: "سمارتر والمكتبة الخاصة" },
  { path: "/ai", label: "الذكاء الاصطناعي" },
  { path: "/movies", label: "الأفلام" },
  { path: "/quran", label: "القرآن الكريم" },
  { path: "/chat", label: "الدردشة" },
  { path: "/voice-chat", label: "الشات الصوتي" },
  { path: "/bedouin-drama", label: "البدوية دراما" },
  { path: "/auth", label: "دخول الأعضاء" },
  { path: "/mail", label: "البريد المؤقت" },
  { path: "/sms", label: "أرقام استقبال الرسائل" },
  { path: "/contact", label: "التواصل" },
  { path: "/portal", label: "الأقسام السابقة" },
  { path: "/sections", label: "الأقسام" },
  { path: "/admin", label: "لوحة التحكم" },
  { path: "/platform-admin", label: "لوحة الهوية والمحتوى" },
  { path: "/admin-chat", label: "لوحة الشات" },
  { path: "/22", label: "لوحة الأصوات" },
  { path: "/control", label: "لوحة القنوات" },
  { path: "/manage-channels", label: "إدارة القنوات" },
] as const;
export const royalDestinations = [
  "/",
  "/ai",
  "/bth",
  "/bth-dashboard",
  "/bein",
  "/aleem",
  "/live",
  "/iptv",
  "/movies",
  "/movies?lang=عربي",
  "/movies?lang=عالمي",
  "/quran",
  "/mic",
  "/100",
  "/22",
  "/auth",
  "/links",
  "/mail",
  "/sms",
  "/chat",
  "/voice-chat",
  "/bedouin-drama",
  "/contact",
  "/channels/news",
  "/channels/sports",
  "/channels/islamic",
  "/channels/kids",
  "/channels/general",
  "/channels/series",
  "/sections",
  "/vip?kind=live",
  "/vip?kind=movie",
  "/vip?kind=series",
] as const;
const text = z.string().trim().min(1).max(100);
export const BthSiteButtonSchema = z.object({
  id: z.string().regex(/^[a-zA-Z0-9_-]{1,64}$/),
  title: z.string().trim().max(100),
  href: z.union([
    z.literal(""),
    z.enum(royalDestinations),
    z.string().url().max(1000).refine((href) => {
      try {
        const url = new URL(href);
        return url.protocol === "https:" && !url.username && !url.password;
      } catch {
        return false;
      }
    }, "استخدم رابط موقع آمن يبدأ بـ https://"),
  ]),
});
export type BthSiteButton = z.infer<typeof BthSiteButtonSchema>;
const hexColor = z.string().regex(/^#[\da-fA-F]{6}$/);
const media = z
  .string()
  .max(1000)
  .refine(
    (v) =>
      v === "" ||
      homeCategoryCards.some((card) => card.image === v) ||
      /^https:\/\/[^\s"'<>]+$/.test(v) ||
      /^\/api\/public\/brand-media\?id=[a-zA-Z0-9_-]+&v=\d+$/.test(v),
    "استخدم صورة مرفوعة أو رابط صورة آمن",
  );
export const RoyalItemSchema = z.object({
  id: z.string().regex(/^[a-zA-Z0-9_-]{1,64}$/),
  title: text,
  description: z.string().max(250),
  href: z.enum(royalDestinations),
  image: media,
  enabled: z.boolean(),
  icon: z.enum(["crown", "sparkles", "radio", "play", "film", "book", "mic", "users", "message", "phone", "tv", "star"]).default("crown"),
  accentColor: z.union([z.literal(""), hexColor]).default(""),
  placement: z.enum(["top", "below-hero", "below-player"]).default("below-hero"),
});
export const RouteAppBrandSchema = z.object({
  logo: media.default(""),
  appName: z.string().trim().max(40).default(""),
  shortName: z.string().trim().max(12).default(""),
});
export const HeaderSettingsSchema = z.object({
  text: z.string().trim().max(80).default("almoghani"),
  showSocial: z.boolean().default(true),
  showLogin: z.boolean().default(true),
  sticky: z.boolean().default(true),
  transparent: z.boolean().default(false),
});
export const HeroSettingsSchema = z.object({
  enabled: z.boolean().default(true),
  primaryButtonText: z.string().trim().max(60).default(""),
  primaryButtonHref: z.enum(royalDestinations).default("/live"),
});
export const BroadcastScreenSettingsSchema = z.object({
  aspectRatio: z.enum(["16/9", "9/16", "4/3", "full"]).default("16/9"),
  playerHeight: z.number().min(220).max(760).default(440),
  borderRadius: z.number().min(0).max(32).default(16),
  showFrame: z.boolean().default(true),
  sourceMode: z.enum(["screen", "hls", "mp4", "embed"]).default("screen"),
  defaultMuted: z.boolean().default(false),
  showVisitorControls: z.boolean().default(true),
});
export const LiveTickerSettingsSchema = z.object({
  enabled: z.boolean().default(false),
  position: z.enum(["above-header", "below-header"]).default("below-header"),
  text: z.string().max(600).default("أهلاً بكم في منصة المغني لايف | بث مباشر متواصل للقنوات والأفلام | تواصل معنا عبر واتساب 0557073007"),
  speed: z.enum(["slow", "medium", "fast"]).default("medium"),
  direction: z.enum(["rtl", "ltr"]).default("rtl"),
  bgColor: hexColor.default("#170911"),
  textColor: hexColor.default("#f5d76e"),
});
export const RoyalConfigSchema = z.object({
  brand: text,
  subtitle: z.string().max(160),
  appName: z.string().trim().min(1).max(40),
  shortName: z.string().trim().min(1).max(12),
  logo: media,
  logoSize: z.number().min(28).max(96).default(48),
  logoShape: z.enum(["circle", "rounded", "free"]).default("rounded"),
  appIcon: media,
  heroImage: media,
  heading: text,
  description: z.string().max(500),
  theme: z.object({
    background: hexColor,
    panel: hexColor,
    primary: hexColor,
    secondary: hexColor,
    text: hexColor,
    muted: hexColor,
    border: hexColor,
    font: z.enum(["IBM Plex Sans Arabic", "Cairo", "Tajawal"]),
    fontScale: z.enum(["sm", "md", "lg"]).default("md"),
    radius: z.number().min(0).max(24),
  }),
  header: HeaderSettingsSchema.default({
    text: "almoghani",
    showSocial: true,
    showLogin: true,
    sticky: true,
    transparent: false,
  }),
  hero: HeroSettingsSchema.default({
    enabled: true,
    primaryButtonText: "",
    primaryButtonHref: "/live",
  }),
  broadcastScreen: BroadcastScreenSettingsSchema.default({
    aspectRatio: "16/9",
    playerHeight: 440,
    borderRadius: 16,
    showFrame: true,
    sourceMode: "screen",
    defaultMuted: false,
    showVisitorControls: true,
  }),
  ticker: LiveTickerSettingsSchema.default({
    enabled: false,
    position: "below-header",
    text: "أهلاً بكم في منصة المغني لايف | بث مباشر متواصل للقنوات والأفلام | تواصل معنا عبر واتساب 0557073007",
    speed: "medium",
    direction: "rtl",
    bgColor: "#170911",
    textColor: "#f5d76e",
  }),
  buttons: z.array(RoyalItemSchema).max(20),
  bthSiteButtons: z.array(BthSiteButtonSchema).default([]),
  bthExtraButtons: z.array(BthSiteButtonSchema).default([]),
  sections: z.array(RoyalItemSchema).max(40),
  banners: z.array(RoyalItemSchema).max(20),
  fallback: z.object({ title: text, message: z.string().max(500), channelId: z.string().max(100) }),
  mediaPaths: z.record(z.string().regex(/^[a-zA-Z0-9_/-]+\.(png|jpg|webp)$/)).default({}),
  routeApps: z.record(z.string().regex(/^\/[A-Za-z0-9/_-]{0,80}$/), RouteAppBrandSchema).default({}),
  templateId: z.enum(SITE_TEMPLATE_IDS).default("classic-royal"),
});
export type RoyalConfig = z.infer<typeof RoyalConfigSchema>;
export type RoyalItem = z.infer<typeof RoyalItemSchema>;
export type RouteAppBrand = z.infer<typeof RouteAppBrandSchema>;
export type HeaderSettings = z.infer<typeof HeaderSettingsSchema>;
export type HeroSettings = z.infer<typeof HeroSettingsSchema>;
export type BroadcastScreenSettings = z.infer<typeof BroadcastScreenSettingsSchema>;
export type LiveTickerSettings = z.infer<typeof LiveTickerSettingsSchema>;

export const ROYAL_THEME_PRESETS = [
  {
    id: "royal-gold",
    label: "الأسود الملكي والذهبي",
    swatches: ["#09090b", "#161412", "#d4af37", "#f5d76e"],
    theme: {
      background: "#09090b",
      panel: "#161412",
      primary: "#d4af37",
      secondary: "#f5d76e",
      text: "#faf6eb",
      muted: "#b5aa95",
      border: "#5c4a1e",
    },
  },
  {
    id: "dark-crimson",
    label: "الداكن والقرمزي",
    swatches: ["#090307", "#170911", "#e51d4d", "#ff91a8"],
    theme: {
      background: "#090307",
      panel: "#170911",
      primary: "#e51d4d",
      secondary: "#ff91a8",
      text: "#f4edf0",
      muted: "#b9aeb3",
      border: "#713047",
    },
  },
  {
    id: "navy-emerald",
    label: "الكحلي والزمردي",
    swatches: ["#07111f", "#0e1e33", "#10b981", "#6ee7b7"],
    theme: {
      background: "#07111f",
      panel: "#0e1e33",
      primary: "#10b981",
      secondary: "#6ee7b7",
      text: "#eef6ff",
      muted: "#9bb2cc",
      border: "#1e4b52",
    },
  },
  {
    id: "modern-light",
    label: "الفاتح العصري",
    swatches: ["#f8fafc", "#ffffff", "#2563eb", "#0ea5e9"],
    theme: {
      background: "#f8fafc",
      panel: "#ffffff",
      primary: "#2563eb",
      secondary: "#0ea5e9",
      text: "#0f172a",
      muted: "#475569",
      border: "#cbd5e1",
    },
  },
] as const;

export function royalFontScalePercent(scale: RoyalConfig["theme"]["fontScale"]): number {
  if (scale === "sm") return 90;
  if (scale === "lg") return 112;
  return 100;
}

export function royalLogoShapeRadius(shape: RoyalConfig["logoShape"]): string {
  if (shape === "circle") return "9999px";
  if (shape === "rounded") return "12px";
  return "0px";
}

export function parseTickerItems(text: string): string[] {
  return text
    .split(/[|\n]+/)
    .map((line) => line.trim())
    .filter(Boolean);
}

export function writeRoyalLocalCache(config: RoyalConfig) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(ROYAL_LOCAL_CACHE_KEY, JSON.stringify(config));
    window.dispatchEvent(new CustomEvent(ROYAL_LIVE_EVENT, { detail: config }));
  } catch {
    // ignore storage quota errors
  }
}

export function readRoyalLocalCache(): RoyalConfig | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(ROYAL_LOCAL_CACHE_KEY);
    if (!raw) return null;
    const parsed = RoyalConfigSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

const item = (
  id: string,
  title: string,
  href: RoyalItem["href"],
  description = "",
  image = "",
  icon: RoyalItem["icon"] = "crown",
): RoyalItem => ({
  id,
  title,
  href,
  description,
  image,
  enabled: true,
  icon,
  accentColor: "",
  placement: "below-hero",
});
export const defaultRoyalConfig: RoyalConfig = {
  brand: "almoghani",
  subtitle: "منصة الإبداع والتميز",
  appName: "almoghani",
  shortName: "almoghani",
  logo: "",
  logoSize: 48,
  logoShape: "rounded",
  appIcon: "",
  heroImage: "",
  heading: "عالم almoghani",
  description: "البث والترفيه والذكاء الاصطناعي في مكان واحد.",
  theme: {
    background: "#090307",
    panel: "#170911",
    primary: "#e51d4d",
    secondary: "#ff91a8",
    text: "#f4edf0",
    muted: "#b9aeb3",
    border: "#713047",
    font: "IBM Plex Sans Arabic",
    fontScale: "md",
    radius: 8,
  },
  header: {
    text: "almoghani",
    showSocial: true,
    showLogin: true,
    sticky: true,
    transparent: false,
  },
  hero: {
    enabled: true,
    primaryButtonText: "",
    primaryButtonHref: "/live",
  },
  broadcastScreen: {
    aspectRatio: "16/9",
    playerHeight: 440,
    borderRadius: 16,
    showFrame: true,
    sourceMode: "screen",
    defaultMuted: false,
    showVisitorControls: true,
  },
  ticker: {
    enabled: false,
    position: "below-header",
    text: "أهلاً بكم في منصة المغني لايف | بث مباشر متواصل للقنوات والأفلام | تواصل معنا عبر واتساب 0557073007",
    speed: "medium",
    direction: "rtl",
    bgColor: "#170911",
    textColor: "#f5d76e",
  },
  buttons: [
    item("ai", "الذكاء الاصطناعي", "/ai", "", "", "sparkles"),
    item("screen", "البث الشخصي", "/bth", "", "", "radio"),
    item("live", "القنوات المباشرة", "/live", "", "", "play"),
    item("members", "الروابط", "/links", "", "", "users"),
  ],
  bthSiteButtons: [],
  bthExtraButtons: [],
  sections: [
    item("ai", "الذكاء الاصطناعي", "/ai", "أفكار وتصميم وفيديو", "", "sparkles"),
    item("screen", "البث الشخصي", "/bth", "شاهد البث وشارك الرابط", "", "radio"),
    item("live", "البث المباشر", "/live", "قنواتك في مكان واحد", "", "play"),
    item("movies", "الأفلام", "/movies", "مشاهدة الأفلام", "", "film"),
    item("quran", "القرآن الكريم", "/quran", "تلاوات وتدبر", "", "book"),
    item("mic", "المايك وتحويل الصوت", "/mic", "مساحتك الصوتية", "", "mic"),
    item("members", "الروابط", "/links", "روابطك المختصرة", "", "users"),
    item("chat", "الدردشة", "/chat", "تواصل مع الآخرين", "", "message"),
    item("bedouin", "البدوية دراما", "/bedouin-drama", "المسلسلات والحلقات", "", "tv"),
    item("contact", "التواصل", "/contact", "تواصل مع الإدارة", "", "phone"),
    ...homeCategoryCards.map((c) => item(c.id, c.title, c.link as RoyalItem["href"], "", c.image, "tv")),
  ],
  banners: [],
  fallback: {
    title: "اختر ما تريد مشاهدته",
    message: "القنوات المباشرة والأفلام والبث الشخصي",
    channelId: "",
  },
  mediaPaths: {},
  routeApps: {},
  templateId: "classic-royal",
};
export function normalizeRoyalConfig(raw: unknown): RoyalConfig {
  const parsed = RoyalConfigSchema.safeParse(raw);
  return parsed.success ? parsed.data : structuredClone(defaultRoyalConfig);
}
export function normalizeRoutePath(pathname: string): string {
  const clean = pathname.split(/[?#]/)[0]?.trim() || "/";
  if (clean === "/") return "/";
  return clean.replace(/\/+$/, "") || "/";
}
export function routeMediaId(routePath: string): string {
  const normalized = normalizeRoutePath(routePath);
  if (normalized === "/") return "route_root";
  return `route_${normalized.slice(1).replace(/[^a-zA-Z0-9_-]/g, "_")}`.slice(0, 64);
}
export function royalIcon(config: RoyalConfig): string {
  return config.appIcon || config.logo || "/almoghani-icon-512.png";
}
export function resolveRouteBrand(
  config: RoyalConfig,
  pathname: string,
  opts?: { isRoyalHost?: boolean; bthOverride?: { name: string; shortName: string } | null },
) {
  const key = normalizeRoutePath(pathname);
  const override = config.routeApps[key];
  const isRoyal = opts?.isRoyalHost ?? true;
  const customIcon = override?.logo || config.appIcon || config.logo || "";
  const defaultIcon = isRoyal ? "/almoghani-icon-512.png" : "/icon-512.png";
  const defaultFavicon = isRoyal ? "/almoghani-favicon.png" : "/favicon-32.png";
  const bthFallback = key === "/bth" && opts?.bthOverride ? opts.bthOverride : null;
  return {
    path: key,
    headerLogo: override?.logo || config.logo || config.appIcon || "",
    royalHomeLogo: override?.logo || config.logo || "",
    appIcon: customIcon || defaultIcon,
    favicon: customIcon || defaultFavicon,
    hasCustomIcon: Boolean(customIcon),
    appName: override?.appName || bthFallback?.name || config.appName,
    shortName: override?.shortName || bthFallback?.shortName || config.shortName,
    hasRouteOverride: Boolean(override && (override.logo || override.appName || override.shortName)),
  };
}
export function isApprovedBrandMedia(config: RoyalConfig, id: string): boolean {
  const prefix = `/api/public/brand-media?id=${id}&v=`;
  return [
    config.logo,
    config.appIcon,
    config.heroImage,
    ...config.sections.map((s) => s.image),
    ...config.banners.map((s) => s.image),
    ...Object.values(config.routeApps).map((r) => r.logo),
  ].some((url) => url.startsWith(prefix));
}
export function royalManifestIdentity(config: RoyalConfig) {
  return {
    name: config.appName,
    short_name: config.shortName,
    icons: [{ src: royalIcon(config), sizes: "512x512", type: "image/png", purpose: "any" }],
  };
}
