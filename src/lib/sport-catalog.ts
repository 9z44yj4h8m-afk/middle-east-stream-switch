// Verified official YouTube channels (IDs resolved from each channel's official @handle).
// Edit this list to add/remove channels. Order inside a region = priority.
export type Region = "sa" | "gulf" | "intl";
export type SportId = "football" | "handball" | "basketball" | "volleyball" | "tennis" | "other";

export const SPORTS: { id: SportId; label: string; icon: string }[] = [
  { id: "football", label: "كرة القدم", icon: "⚽" },
  { id: "handball", label: "كرة اليد", icon: "🤾" },
  { id: "basketball", label: "كرة السلة", icon: "🏀" },
  { id: "volleyball", label: "الكرة الطائرة", icon: "🏐" },
  { id: "tennis", label: "التنس", icon: "🎾" },
  { id: "other", label: "رياضات أخرى", icon: "🏅" },
];

export const REGION_LABEL: Record<Region, string> = {
  sa: "السعودية",
  gulf: "الخليج",
  intl: "دولية",
};
export const REGION_ORDER: Region[] = ["sa", "gulf", "intl"];

// Competitions pulled live from ESPN's public scoreboard. `channel` = related official channel.
export const LEAGUES: { slug: string; name: string; sport: SportId; region: Region; channel: string }[] = [
  { slug: "soccer/ksa.1", name: "دوري روشن السعودي", sport: "football", region: "sa", channel: "thmanyah" },
  { slug: "soccer/ksa.kings.cup", name: "كأس خادم الحرمين الشريفين", sport: "football", region: "sa", channel: "thmanyah" },
  { slug: "soccer/afc.champions", name: "دوري أبطال آسيا للنخبة", sport: "football", region: "gulf", channel: "thmanyah" },
  { slug: "soccer/afc.cup", name: "دوري أبطال آسيا 2", sport: "football", region: "gulf", channel: "thmanyah" },
  { slug: "soccer/uefa.champions", name: "دوري أبطال أوروبا", sport: "football", region: "intl", channel: "bein" },
  { slug: "soccer/eng.1", name: "الدوري الإنجليزي الممتاز", sport: "football", region: "intl", channel: "bein" },
  { slug: "soccer/esp.1", name: "الدوري الإسباني", sport: "football", region: "intl", channel: "bein" },
  { slug: "basketball/nba", name: "دوري NBA", sport: "basketball", region: "intl", channel: "nba" },
  { slug: "basketball/fiba", name: "بطولات FIBA", sport: "basketball", region: "intl", channel: "fiba" },
  { slug: "tennis/atp", name: "بطولات ATP", sport: "tennis", region: "intl", channel: "atp" },
  { slug: "tennis/wta", name: "بطولات WTA", sport: "tennis", region: "intl", channel: "wta" },
];
