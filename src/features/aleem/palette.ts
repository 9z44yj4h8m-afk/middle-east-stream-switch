import type { RoyalConfig } from "@/lib/royal-config";
import { sitePaletteDeclarations } from "@/lib/site-palette";

// The sandbox stays isolated: pass only public palette CSS, never the site's session.
export function aleemPaletteCss(theme: RoyalConfig["theme"]): string {
  return `:root{${sitePaletteDeclarations(theme)}}
  :root,[data-palette]{
    --emerald-deep:var(--site-bg)!important;--emerald-main:var(--site-panel)!important;
    --emerald-light:var(--site-border)!important;--gold-light:var(--site-secondary)!important;
    --gold-mid:var(--site-primary)!important;--gold-dark:var(--site-border)!important;
    --cream-card:var(--site-panel)!important;--card-text:var(--site-text)!important;
    --card-subtext:var(--site-muted)!important;
  }
  body{background:var(--site-bg)!important;color:var(--site-text)!important}
  .service-card-box{background:var(--site-panel)!important;border-color:var(--site-border)!important}
  .gold-metallic-btn{color:var(--site-text)!important;border-color:var(--site-border)!important}
  [class*="bg-[#"],.bg-white{background-color:var(--site-panel)!important}
  [class*="text-[#"]{color:var(--site-text)!important}
  [class*="from-[#"],[class*="via-[#"],[class*="to-[#"]{background-image:linear-gradient(180deg,var(--site-panel),var(--site-bg))!important}
  input:not([type=color]),textarea,select{background-color:var(--site-panel)!important;color:var(--site-text)!important;border-color:var(--site-border)!important}
  input::placeholder,textarea::placeholder{color:var(--site-muted)!important}
  `;
}