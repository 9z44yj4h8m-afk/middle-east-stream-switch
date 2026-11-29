import { z } from "zod";
import { homeCategoryCards } from "./section-content";

export const ROYAL_SETTING_KEY = "almoghani_platform";
export const royalDestinations = [
  "/",
  "/ai",
  "/bth",
  "/bth-dashboard",
  "/live",
  "/iptv",
  "/movies",
  "/movies?lang=عربي",
  "/movies?lang=عالمي",
  "/quran",
  "/mic",
  "/auth",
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
});
export const RoyalConfigSchema = z.object({
  brand: text,
  subtitle: z.string().max(160),
  appName: z.string().trim().min(1).max(40),
  shortName: z.string().trim().min(1).max(12),
  logo: media,
  appIcon: media,
  heroImage: media,
  heading: text,
  description: z.string().max(500),
  theme: z.object({
    background: z.string().regex(/^#[\da-fA-F]{6}$/),
    panel: z.string().regex(/^#[\da-fA-F]{6}$/),
    primary: z.string().regex(/^#[\da-fA-F]{6}$/),
    secondary: z.string().regex(/^#[\da-fA-F]{6}$/),
    text: z.string().regex(/^#[\da-fA-F]{6}$/),
    muted: z.string().regex(/^#[\da-fA-F]{6}$/),
    border: z.string().regex(/^#[\da-fA-F]{6}$/),
    font: z.enum(["IBM Plex Sans Arabic", "Cairo", "Tajawal"]),
    radius: z.number().min(0).max(24),
  }),
  buttons: z.array(RoyalItemSchema).max(20),
  sections: z.array(RoyalItemSchema).max(40),
  banners: z.array(RoyalItemSchema).max(20),
  fallback: z.object({ title: text, message: z.string().max(500), channelId: z.string().max(100) }),
  mediaPaths: z.record(z.string().regex(/^[a-zA-Z0-9_/-]+\.(png|jpg|webp)$/)).default({}),
});
export type RoyalConfig = z.infer<typeof RoyalConfigSchema>;
export type RoyalItem = z.infer<typeof RoyalItemSchema>;
const item = (
  id: string,
  title: string,
  href: RoyalItem["href"],
  description = "",
  image = "",
): RoyalItem => ({ id, title, href, description, image, enabled: true });
export const defaultRoyalConfig: RoyalConfig = {
  brand: "almoghani",
  subtitle: "منصة الإبداع والتميز",
  appName: "almoghani",
  shortName: "almoghani",
  logo: "",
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
    radius: 8,
  },
  buttons: [
    item("ai", "الذكاء الاصطناعي", "/ai"),
    item("screen", "البث الشخصي", "/bth"),
    item("live", "القنوات المباشرة", "/live"),
    item("members", "دخول الأعضاء", "/auth"),
  ],
  sections: [
    item("ai", "الذكاء الاصطناعي", "/ai", "أفكار وتصميم وفيديو"),
    item("screen", "البث الشخصي", "/bth", "شاهد البث وشارك الرابط"),
    item("live", "البث المباشر", "/live", "قنواتك في مكان واحد"),
    item("movies", "الأفلام", "/movies", "مشاهدة الأفلام"),
    item("quran", "القرآن الكريم", "/quran", "تلاوات وتدبر"),
    item("mic", "المايك وتحويل الصوت", "/mic", "مساحتك الصوتية"),
    item("members", "دخول الأعضاء", "/auth", "حسابك ومكتبتك"),
    item("chat", "الدردشة", "/chat", "تواصل مع الآخرين"),
    item("bedouin", "البدوية دراما", "/bedouin-drama", "المسلسلات والحلقات"),
    item("contact", "التواصل", "/contact", "تواصل مع الإدارة"),
    ...homeCategoryCards.map((c) => item(c.id, c.title, c.link as RoyalItem["href"], "", c.image)),
  ],
  banners: [],
  fallback: {
    title: "اختر ما تريد مشاهدته",
    message: "القنوات المباشرة والأفلام والبث الشخصي",
    channelId: "",
  },
  mediaPaths: {},
};
export function normalizeRoyalConfig(raw: unknown): RoyalConfig {
  const parsed = RoyalConfigSchema.safeParse(raw);
  return parsed.success ? parsed.data : structuredClone(defaultRoyalConfig);
}
export function royalIcon(config: RoyalConfig): string {
  return config.appIcon || "/almoghani-icon-512.png";
}
export function royalManifestIdentity(config: RoyalConfig) {
  return {
    name: config.appName,
    short_name: config.shortName,
    icons: [{ src: royalIcon(config), sizes: "512x512", type: "image/png", purpose: "any" }],
  };
}
