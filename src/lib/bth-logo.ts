import type { CSSProperties } from "react";
export const BTH_LOGO_KEY = "bth_screen_logo";
export const logoPositions = { "top-right": "أعلى اليمين", "top-left": "أعلى اليسار", "bottom-right": "أسفل اليمين", "bottom-left": "أسفل اليسار" } as const;
export type BthLogo = { image: string; position: keyof typeof logoPositions; size: number; corner: "square" | "rounded" | "rounded-lg" };
export const defaultBthLogo: BthLogo = { image: "", position: "top-right", size: 60, corner: "rounded" };
export function normalizeBthLogo(raw: unknown): BthLogo {
  const v = raw && typeof raw === "object" ? raw as Record<string, unknown> : {};
  return {
    image: typeof v["image"] === "string" && v["image"].length <= 180000 && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(v["image"]) ? v["image"] : "",
    position: Object.hasOwn(logoPositions, String(v["position"])) ? v["position"] as BthLogo["position"] : "top-right",
    size: typeof v["size"] === "number" && Number.isFinite(v["size"]) ? Math.max(30, Math.min(120, v["size"])) : 60,
    corner: v["corner"] === "square" || v["corner"] === "rounded-lg" ? v["corner"] : "rounded",
  };
}
export function bthLogoStyle(logo: BthLogo): CSSProperties {
  return { position: "absolute", ...(logo.position.startsWith("top") ? { top: 12 } : { bottom: 12 }), ...(logo.position.endsWith("right") ? { right: 12 } : { left: 12 }), width: logo.size, height: logo.size, maxWidth: "25%", maxHeight: "30%", objectFit: "contain", borderRadius: logo.corner === "square" ? 0 : logo.corner === "rounded" ? 8 : 16, pointerEvents: "none", zIndex: 5 };
}
