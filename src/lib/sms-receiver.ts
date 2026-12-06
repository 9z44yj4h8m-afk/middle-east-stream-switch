export type SmsCountryCode = "all" | "us" | "uk" | "ca" | "de";

export interface SmsCountry {
  code: SmsCountryCode;
  name: string;
  flag: string;
  subtitle: string;
}

export interface SmsNumberItem {
  id: string;
  country: Exclude<SmsCountryCode, "all">;
  countryName: string;
  flag: string;
  number: string;
  dialCode: string;
  modeLabel: string;
}

export const SMS_COUNTRIES: readonly SmsCountry[] = [
  { code: "all", name: "كل الدول", flag: "🌐", subtitle: "عرض جميع الأرقام" },
  { code: "us", name: "الولايات المتحدة", flag: "🇺🇸", subtitle: "+1 · مثال توضيحي" },
  { code: "uk", name: "بريطانيا", flag: "🇬🇧", subtitle: "+44 · مثال توضيحي" },
  { code: "ca", name: "كندا", flag: "🇨🇦", subtitle: "+1 · مثال توضيحي" },
  { code: "de", name: "ألمانيا", flag: "🇩🇪", subtitle: "+49 · مثال توضيحي" },
];

export const SMS_DEMO_NUMBERS: readonly SmsNumberItem[] = [
  {
    id: "us-1",
    country: "us",
    countryName: "الولايات المتحدة",
    flag: "🇺🇸",
    number: "+1 202 555 0148",
    dialCode: "+1",
    modeLabel: "رقم توضيحي",
  },
  {
    id: "uk-1",
    country: "uk",
    countryName: "بريطانيا",
    flag: "🇬🇧",
    number: "+44 7700 900123",
    dialCode: "+44",
    modeLabel: "رقم توضيحي",
  },
  {
    id: "ca-1",
    country: "ca",
    countryName: "كندا",
    flag: "🇨🇦",
    number: "+1 416 555 0136",
    dialCode: "+1",
    modeLabel: "رقم توضيحي",
  },
  {
    id: "de-1",
    country: "de",
    countryName: "ألمانيا",
    flag: "🇩🇪",
    number: "+49 151 555 0182",
    dialCode: "+49",
    modeLabel: "رقم توضيحي",
  },
];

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
    const haystack = `${item.countryName} ${item.number} ${item.dialCode} ${item.modeLabel}`.toLowerCase();
    const compactNumber = item.number.replace(/\s+/g, "").toLowerCase();
    return haystack.includes(normalized) || (compactQuery.length > 0 && compactNumber.includes(compactQuery));
  });
}

export function formatSmsCount(count: number): string {
  if (count === 0) return "لا توجد أرقام";
  if (count === 1) return "رقم واحد";
  if (count === 2) return "رقمان";
  return `${count} أرقام`;
}