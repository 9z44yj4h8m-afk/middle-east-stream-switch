import {
  Sparkles,
  Radio,
  Tv,
  Film,
  BookOpen,
  Mic,
  MessageCircle,
  Users,
  Clapperboard,
  Smartphone,
  type LucideIcon,
} from "lucide-react";
import type { Channel } from "@/lib/channels";
import { movies } from "@/lib/movies";
import { bedouinSeries } from "@/lib/bedouin-series";
import { homeCategoryCards } from "@/lib/section-content";
import arenaHero from "@/assets/broadcast-arena.jpg";
import stadiumHero from "@/assets/gold/sports-stadium.jpg";
import newsHero from "@/assets/gold/news-studio.jpg";
import mosqueHero from "@/assets/gold/islamic-mosque.jpg";
import dramaHero from "@/assets/bedouin-drama-banner.jpg";
import voiceHero from "@/assets/voice-studio-hero.jpg";

export interface PlatformServiceTile {
  id: string;
  title: string;
  subtitle: string;
  href: string;
  icon: LucideIcon;
  badge?: string;
}

export const templateArtwork = {
  arenaHero,
  stadiumHero,
  newsHero,
  mosqueHero,
  dramaHero,
  voiceHero,
};

export const platformServices: readonly PlatformServiceTile[] = [
  { id: "live", title: "القنوات المباشرة", subtitle: "قنوات سعودية وخليجية وعربية", href: "/live", icon: Tv, badge: "مباشر" },
  { id: "bth", title: "البث الشخصي", subtitle: "شاهد البث المباشر وشارك الرابط", href: "/bth", icon: Radio, badge: "جديد" },
  { id: "ai", title: "الذكاء الاصطناعي", subtitle: "محادثة وتصميم مواقع وفيديو", href: "/ai", icon: Sparkles, badge: "AI" },
  { id: "movies", title: "مكتبة الأفلام", subtitle: "أفلام عربية وعالمية كاملة", href: "/movies", icon: Film },
  { id: "bedouin", title: "البدوية دراما", subtitle: "المسلسلات البدوية الكاملة", href: "/bedouin-drama", icon: Clapperboard },
  { id: "quran", title: "القرآن الكريم", subtitle: "تلاوات ومصحف وبث الحرمين", href: "/quran", icon: BookOpen },
  { id: "mic", title: "المايك والصوت", subtitle: "مساحة المايك وتحويل الصوت", href: "/mic", icon: Mic },
  { id: "chat", title: "الدردشة", subtitle: "غرف الشات الكتابي والصوتي", href: "/chat", icon: MessageCircle },
  { id: "iptv", title: "تطبيق IPTV", subtitle: "مشاهدة شاملة للقنوات والمكتبة", href: "/iptv", icon: Smartphone },
  { id: "auth", title: "دخول الأعضاء", subtitle: "حسابك ومكتبتك الخاصة", href: "/auth", icon: Users },
] as const;

export const featuredMoviesPreview = movies.slice(0, 12).map((movie) => ({
  id: movie.id,
  title: movie.title,
  duration: movie.duration,
  lang: movie.lang,
  source: movie.source,
  poster: `https://i.ytimg.com/vi/${movie.youtubeId}/hqdefault.jpg`,
  href: `/movies?lang=${encodeURIComponent(movie.lang)}`,
}));

export const featuredDramaPreview = bedouinSeries.slice(0, 9).map((series) => ({
  id: series.id,
  title: series.title,
  episodesCount: series.episodes.length || series.expectedEpisodeCount,
  cover: series.coverImage ?? series.episodes[0]?.image ?? dramaHero,
  href: "/bedouin-drama",
}));

export const categoryBannersPreview = homeCategoryCards;

export function pickLiveChannels(catalog: Channel[], limit = 12): Channel[] {
  return catalog.slice(0, limit);
}

export function pickFeaturedChannel(catalog: Channel[], preferredId?: string): Channel | undefined {
  if (preferredId) {
    const found = catalog.find((c) => c.id === preferredId);
    if (found) return found;
  }
  return (
    catalog.find((c) => c.id === "saudi-quran") ??
    catalog.find((c) => c.id === "alarabiya") ??
    catalog[0]
  );
}