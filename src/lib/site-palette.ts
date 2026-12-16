import type { RoyalConfig } from "./royal-config";

// Only validated six-digit colors enter generated CSS; fonts and sizing remain page-owned.
export function sitePaletteDeclarations(theme: RoyalConfig["theme"]): string {
  return Object.entries({
    bg: theme.background, panel: theme.panel, primary: theme.primary,
    secondary: theme.secondary, text: theme.text, muted: theme.muted, border: theme.border,
  }).filter(([, value]) => /^#[\da-fA-F]{6}$/.test(value))
    .map(([key, value]) => `--site-${key}:${value};`).join("");
}