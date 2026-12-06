import { z } from "zod";

export type SmsCountryCode = string;

export interface SmsCountry {
  code: SmsCountryCode;
  name: string;
  flag: string;
  subtitle: string;
  count?: number;
}

export interface SmsNumberItem {
  id: string;
  digits: string;
  country: string;
  countryName: string;
  flag: string;
  number: string;
  dialCode: string;
  messageCount: number;
  lastActiveLabel: string;
}

export interface SmsMessageItem {
  id: string;
  sender: string;
  body: string;
  receivedAt: string;
  timeLabel: string;
  code: string | null;
}

export const SmsApiRequestSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("numbers") }),
  z.object({
    action: z.literal("messages"),
    digits: z.string().regex(/^\d{7,15}$/, "رقم الهاتف غير صالح"),
  }),
]);

interface CountryMeta {
  code: string;
  name: string;
  flag: string;
  dialCode: string;
}

const COUNTRY_META_BY_KEY: Record<string, CountryMeta> = {
  "united kingdom": { code: "uk", name: "بريطانيا", flag: "🇬🇧", dialCode: "+44" },
  "united states": { code: "us", name: "الولايات المتحدة", flag: "🇺🇸", dialCode: "+1" },
  canada: { code: "ca", name: "كندا", flag: "🇨🇦", dialCode: "+1" },
  netherlands: { code: "nl", name: "هولندا", flag: "🇳🇱", dialCode: "+31" },
  finland: { code: "fi", name: "فنلندا", flag: "🇫🇮", dialCode: "+358" },
  belgium: { code: "be", name: "بلجيكا", flag: "🇧🇪", dialCode: "+32" },
  germany: { code: "de", name: "ألمانيا", flag: "🇩🇪", dialCode: "+49" },
  france: { code: "fr", name: "فرنسا", flag: "🇫🇷", dialCode: "+33" },
  spain: { code: "es", name: "إسبانيا", flag: "🇪🇸", dialCode: "+34" },
  sweden: { code: "se", name: "السويد", flag: "🇸🇪", dialCode: "+46" },
  georgia: { code: "ge", name: "جورجيا", flag: "🇬🇪", dialCode: "+995" },
  ukraine: { code: "ua", name: "أوكرانيا", flag: "🇺🇦", dialCode: "+380" },
  slovenia: { code: "si", name: "سلوفينيا", flag: "🇸🇮", dialCode: "+386" },
  international: { code: "intl", name: "دولي", flag: "🌍", dialCode: "+" },
};

export function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => {
      const cp = Number.parseInt(hex, 16);
      return Number.isFinite(cp) ? String.fromCodePoint(cp) : "";
    })
    .replace(/&#(\d+);/g, (_, dec: string) => {
      const cp = Number.parseInt(dec, 10);
      return Number.isFinite(cp) ? String.fromCodePoint(cp) : "";
    })
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&nbsp;/g, " ");
}

export function formatPhoneDisplay(digits: string, dialCode: string): string {
  const prefix = dialCode.replace(/^\+/, "");
  if (prefix && digits.startsWith(prefix)) {
    const rest = digits.slice(prefix.length);
    const grouped = rest.replace(/(\d{3,4})(?=\d)/g, "$1 ").trim();
    return `+${prefix} ${grouped}`.trim();
  }
  return `+${digits}`;
}

export function translateActivityLabel(raw: string): string {
  const clean = raw.trim().toLowerCase();
  if (!clean || clean === "just now" || clean === "now") return "نشط الآن";
  const minMatch = clean.match(/(\d+)\s*m\s*ago/);
  if (minMatch) return `منذ ${minMatch[1]} د`;
  const hourMatch = clean.match(/(\d+)\s*h\s*ago/);
  if (hourMatch) return `منذ ${hourMatch[1]} س`;
  const dayMatch = clean.match(/(\d+)\s*d\s*ago/);
  if (dayMatch) return `منذ ${dayMatch[1]} يوم`;
  return "نشط";
}

export function resolveCountryMeta(rawCountry: string, digits: string): CountryMeta {
  const key = rawCountry.trim().toLowerCase();
  const direct = COUNTRY_META_BY_KEY[key];
  if (direct) {
    if (direct.code === "intl" && digits.startsWith("386")) {
      return COUNTRY_META_BY_KEY["slovenia"]!;
    }
    return direct;
  }
  if (digits.startsWith("44")) return COUNTRY_META_BY_KEY["united kingdom"]!;
  if (digits.startsWith("31")) return COUNTRY_META_BY_KEY["netherlands"]!;
  if (digits.startsWith("358")) return COUNTRY_META_BY_KEY["finland"]!;
  if (digits.startsWith("32")) return COUNTRY_META_BY_KEY["belgium"]!;
  if (digits.startsWith("49")) return COUNTRY_META_BY_KEY["germany"]!;
  if (digits.startsWith("33")) return COUNTRY_META_BY_KEY["france"]!;
  if (digits.startsWith("34")) return COUNTRY_META_BY_KEY["spain"]!;
  if (digits.startsWith("386")) return COUNTRY_META_BY_KEY["slovenia"]!;
  if (digits.startsWith("1")) return COUNTRY_META_BY_KEY["united states"]!;
  return { code: "intl", name: rawCountry.trim() || "دولي", flag: "🌍", dialCode: "+" };
}

export function parseProviderNumbersHtml(html: string): SmsNumberItem[] {
  const regex = /<a[^>]*href="\/number\/(\d{7,15})"[^>]*>([\s\S]*?)<\/a>/gi;
  const items: SmsNumberItem[] = [];
  const seen = new Set<string>();
  let match: RegExpExecArray | null;

  while ((match = regex.exec(html)) !== null) {
    const digits = match[1] ?? "";
    if (!digits || seen.has(digits)) continue;
    seen.add(digits);

    const inner = decodeHtmlEntities((match[2] ?? "").replace(/<[^>]+>/g, " "))
      .replace(/\s+/g, " ")
      .trim();
    const withoutPhone = inner.replace(new RegExp(`\\+?${digits}`), "").trim();
    const partsMatch = withoutPhone.match(/^([A-Za-z\s]+?)\s+([\d,]+)\s*(.*)$/);
    const rawCountry = partsMatch?.[1]?.trim() ?? withoutPhone.split(/\d/)[0]?.trim() ?? "";
    const countRaw = partsMatch?.[2]?.replace(/,/g, "") ?? "0";
    const activityRaw = partsMatch?.[3]?.trim() ?? "";

    const meta = resolveCountryMeta(rawCountry, digits);
    const messageCount = Number.parseInt(countRaw, 10) || 0;

    items.push({
      id: digits,
      digits,
      country: meta.code,
      countryName: meta.name,
      flag: meta.flag,
      number: formatPhoneDisplay(digits, meta.dialCode),
      dialCode: meta.dialCode,
      messageCount,
      lastActiveLabel: translateActivityLabel(activityRaw),
    });
  }

  return items;
}

export function extractVerificationCode(body: string, explicitCode?: string | null): string | null {
  const cleanedExplicit = explicitCode?.trim();
  if (cleanedExplicit && /^[A-Za-z0-9-]{4,10}$/.test(cleanedExplicit)) {
    return cleanedExplicit;
  }
  const spacedMatch = body.match(/\b(\d{3}[-\s]\d{3})\b/);
  if (spacedMatch?.[1]) {
    return spacedMatch[1].replace(/\s+/g, "");
  }
  const labeledMatch = body.match(/(?:code|otp|pin|verification|كود|رمز)[^0-9]{0,20}(\d{4,8})\b/i);
  if (labeledMatch?.[1]) {
    return labeledMatch[1];
  }
  const plainMatch = body.match(/\b(\d{4,8})\b/);
  return plainMatch?.[1] ?? null;
}

export function parseProviderMessagesHtml(html: string): SmsMessageItem[] {
  const chunks = html.split('<div class="ring-gradient rounded-2xl bg-white/[0.03] p-5">');
  const messages: SmsMessageItem[] = [];

  for (let i = 1; i < chunks.length; i += 1) {
    const chunk = chunks[i] ?? "";
    const timeMatch = chunk.match(/<time[^>]*datetime="([^"]+)"[^>]*>([\s\S]*?)<\/time>/i);
    if (!timeMatch) continue;

    const headerPart = chunk.slice(0, timeMatch.index ?? 0);
    const sender = decodeHtmlEntities(headerPart.replace(/<[^>]+>/g, " "))
      .replace(/\s+/g, " ")
      .trim();

    const pMatch = chunk.match(/<p[^>]*>([\s\S]*?)<\/p>/i);
    const rawBody = (pMatch?.[1] ?? "").replace(/<a[^>]*__cf_email__[^>]*>[\s\S]*?<\/a>/gi, "[email]");
    const body = decodeHtmlEntities(rawBody.replace(/<[^>]+>/g, " "))
      .replace(/\s+/g, " ")
      .trim();

    if (!body) continue;

    const codeMatch = chunk.match(/aria-label="Copy code"[^>]*>([\s\S]*?)<svg/i);
    const explicitCode = codeMatch?.[1]
      ? decodeHtmlEntities(codeMatch[1].replace(/<[^>]+>/g, "")).trim()
      : null;

    const receivedAt = timeMatch[1] ?? "";
    const timeLabel = decodeHtmlEntities((timeMatch[2] ?? "").trim());

    messages.push({
      id: `${receivedAt}-${i}`,
      sender: sender || "مرسل غير معروف",
      body,
      receivedAt,
      timeLabel,
      code: extractVerificationCode(body, explicitCode),
    });
  }

  return messages;
}

export function buildSmsCountries(numbers: readonly SmsNumberItem[]): SmsCountry[] {
  const counts = new Map<string, { meta: SmsCountry; count: number }>();

  for (const item of numbers) {
    const existing = counts.get(item.country);
    if (existing) {
      existing.count += 1;
    } else {
      counts.set(item.country, {
        count: 1,
        meta: {
          code: item.country,
          name: item.countryName,
          flag: item.flag,
          subtitle: item.dialCode,
        },
      });
    }
  }

  const dynamic = Array.from(counts.values())
    .sort((a, b) => b.count - a.count)
    .map(({ meta, count }) => ({
      ...meta,
      count,
      subtitle: `${meta.subtitle} · ${formatSmsCount(count)}`,
    }));

  return [
    {
      code: "all",
      name: "كل الدول",
      flag: "🌐",
      subtitle: formatSmsCount(numbers.length),
      count: numbers.length,
    },
    ...dynamic,
  ];
}

export function filterSmsNumbers(
  numbers: readonly SmsNumberItem[],
  country: SmsCountryCode,
  query: string,
): SmsNumberItem[] {
  const normalized = query.trim().toLowerCase();
  const compactQuery = normalized.replace(/\s+/g, "");
  return numbers.filter((item) => {
    if (country !== "all" && item.country !== country) return false;
    if (!normalized) return true;
    const haystack = `${item.countryName} ${item.number} ${item.dialCode} ${item.lastActiveLabel}`.toLowerCase();
    const compactNumber = item.number.replace(/\s+/g, "").toLowerCase();
    return haystack.includes(normalized) || (compactQuery.length > 0 && compactNumber.includes(compactQuery));
  });
}

export function formatSmsCount(count: number): string {
  if (count === 0) return "لا توجد أرقام";
  if (count === 1) return "رقم واحد";
  if (count === 2) return "رقمان";
  if (count <= 10) return `${count} أرقام`;
  return `${count} رقماً`;
}

export function formatSmsTimestamp(isoDate: string, fallback: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return fallback;
  const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (diffSec < 60) return "الآن";
  if (diffSec < 3600) return `منذ ${Math.floor(diffSec / 60)} دقيقة`;
  if (diffSec < 86400) return `منذ ${Math.floor(diffSec / 3600)} ساعة`;
  return date.toLocaleString("ar-SA", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}