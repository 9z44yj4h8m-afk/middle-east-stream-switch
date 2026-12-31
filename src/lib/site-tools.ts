// Pure logic behind the free visitor tools on /tools.
export const SPEED_MAX_BYTES = 4_000_000;
export const SPEED_TOTAL_BYTES = 24_000_000;
export const SPEED_MAX_MS = 6_000;

export function toMbps(bytes: number, ms: number): number {
  if (bytes <= 0 || ms <= 0) return 0;
  return Math.round(((bytes * 8) / (ms / 1000) / 1_000_000) * 10) / 10;
}

export type StreamVerdict = { label: string; note: string; level: 0 | 1 | 2 | 3 | 4 };

/** What a measured download speed is enough for when watching live streams. */
export function streamVerdict(mbps: number): StreamVerdict {
  if (mbps >= 25) return { level: 4, label: "4K", note: "سرعتك ممتازة وتكفي لأعلى جودة بث." };
  if (mbps >= 8) return { level: 3, label: "Full HD 1080p", note: "سرعتك جيدة جدًا للبث بدقة عالية كاملة." };
  if (mbps >= 5) return { level: 2, label: "HD 720p", note: "سرعتك تكفي للبث بدقة عالية." };
  if (mbps >= 2.5) return { level: 1, label: "SD 480p", note: "اختر دقة متوسطة حتى لا يتقطع البث." };
  return { level: 0, label: "أقل من 480p", note: "السرعة ضعيفة للبث؛ اختر أقل دقة أو اقترب من الراوتر." };
}

export type SeoInput = {
  title: string; description: string; url: string; image: string; siteName: string;
  type: "website" | "article" | "video.other"; twitter: string; keywords: string; lang: "ar" | "en";
};

export const emptySeo: SeoInput = { title: "", description: "", url: "", image: "", siteName: "", type: "website", twitter: "", keywords: "", lang: "ar" };

const attr = (value: string) => value.trim().replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
export const isHttpUrl = (value: string) => /^https?:\/\/[^\s"'<>]+$/i.test(value.trim());

/** Builds the head tags for search engines and social link previews from the visitor's form. */
export function buildSeoTags(input: SeoInput): string {
  const title = attr(input.title);
  const description = attr(input.description);
  const url = isHttpUrl(input.url) ? attr(input.url) : "";
  const image = isHttpUrl(input.image) ? attr(input.image) : "";
  const handle = input.twitter.trim().replace(/^@+/, "").replace(/[^A-Za-z0-9_]/g, "");
  const lines: string[] = [];
  if (title) lines.push(`<title>${title}</title>`);
  if (description) lines.push(`<meta name="description" content="${description}">`);
  if (input.keywords.trim()) lines.push(`<meta name="keywords" content="${attr(input.keywords)}">`);
  if (url) lines.push(`<link rel="canonical" href="${url}">`);
  lines.push("", "<!-- Open Graph -->", `<meta property="og:type" content="${input.type}">`);
  if (title) lines.push(`<meta property="og:title" content="${title}">`);
  if (description) lines.push(`<meta property="og:description" content="${description}">`);
  if (url) lines.push(`<meta property="og:url" content="${url}">`);
  if (image) lines.push(`<meta property="og:image" content="${image}">`);
  if (input.siteName.trim()) lines.push(`<meta property="og:site_name" content="${attr(input.siteName)}">`);
  lines.push(`<meta property="og:locale" content="${input.lang === "ar" ? "ar_SA" : "en_US"}">`);
  lines.push("", "<!-- X / Twitter -->", `<meta name="twitter:card" content="${image ? "summary_large_image" : "summary"}">`);
  if (title) lines.push(`<meta name="twitter:title" content="${title}">`);
  if (description) lines.push(`<meta name="twitter:description" content="${description}">`);
  if (image) lines.push(`<meta name="twitter:image" content="${image}">`);
  if (handle) lines.push(`<meta name="twitter:site" content="@${handle}">`);
  return lines.join("\n");
}

export function hostOf(url: string): string {
  try {
    return new URL(url.trim()).hostname.replace(/^www\./, "");
  } catch {
    return "example.com";
  }
}

const SETS = { lower: "abcdefghijkmnopqrstuvwxyz", upper: "ABCDEFGHJKLMNPQRSTUVWXYZ", digits: "23456789", symbols: "!@#$%^&*-_=+?" };

function randomBelow(limit: number): number {
  const top = Math.floor(0x1_0000_0000 / limit) * limit;
  const box = new Uint32Array(1);
  do crypto.getRandomValues(box); while ((box[0] ?? 0) >= top);
  return (box[0] ?? 0) % limit;
}

/** Random password drawn from the browser's secure generator, with every chosen group present. */
export function makePassword(length: number, options: { upper: boolean; digits: boolean; symbols: boolean }): string {
  const groups = [SETS.lower, ...(options.upper ? [SETS.upper] : []), ...(options.digits ? [SETS.digits] : []), ...(options.symbols ? [SETS.symbols] : [])];
  const size = Math.min(Math.max(Math.floor(length) || 0, 6), 64);
  const all = groups.join("");
  const pick = (set: string) => set[randomBelow(set.length)] ?? "";
  const chars = groups.map(pick);
  while (chars.length < size) chars.push(pick(all));
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomBelow(i + 1);
    const a = chars[i] ?? "";
    chars[i] = chars[j] ?? "";
    chars[j] = a;
  }
  return chars.join("");
}

/** Cleans a typed phone number into the international digits WhatsApp links need, or null when it has no country code. */
export function whatsAppDigits(phone: string): string | null {
  const latin = phone.replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660)).replace(/[\u06f0-\u06f9]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
  const digits = latin.replace(/\D/g, "").replace(/^00/, "");
  if (digits.length < 8 || digits.length > 15 || digits.startsWith("0")) return null;
  return digits;
}

/** Builds the direct WhatsApp chat link for a number, with an optional opening message. */
export function buildWhatsAppLink(phone: string, message: string): string | null {
  const digits = whatsAppDigits(phone);
  if (!digits) return null;
  const text = message.trim();
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}
