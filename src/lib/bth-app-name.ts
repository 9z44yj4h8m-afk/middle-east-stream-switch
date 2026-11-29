export const BTH_APP_NAME_SETTING_KEY = "bth_app_name";
export const BTH_APP_NAME_MAX_LENGTH = 40;
export const BTH_APP_SHORT_NAME_MAX_LENGTH = 12;

export type BthAppName = {
  name: string;
  shortName: string;
};

export const DEFAULT_BTH_APP_NAME: Readonly<BthAppName> = {
  name: "بث المغني المباشر",
  shortName: "المغني",
} as const;

function cleanName(value: unknown, fallback: string, maxLength: number): string {
  if (typeof value !== "string") return fallback;
  const stripped = Array.from(value, (ch) => {
    const code = ch.charCodeAt(0);
    return code < 32 || code === 127 ? " " : ch;
  }).join("");
  const normalized = stripped
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength)
    .trim();
  return normalized.length > 0 ? normalized : fallback;
}

export function normalizeBthAppName(raw: unknown): BthAppName {
  const src = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  return {
    name: cleanName(src["name"], DEFAULT_BTH_APP_NAME.name, BTH_APP_NAME_MAX_LENGTH),
    shortName: cleanName(
      src["shortName"] ?? src["short_name"],
      DEFAULT_BTH_APP_NAME.shortName,
      BTH_APP_SHORT_NAME_MAX_LENGTH,
    ),
  };
}

export function hasCustomBthAppName(value: BthAppName): boolean {
  return (
    value.name !== DEFAULT_BTH_APP_NAME.name || value.shortName !== DEFAULT_BTH_APP_NAME.shortName
  );
}
