import type { RoyalConfig } from "@/lib/royal-config";
import { sitePaletteDeclarations } from "@/lib/site-palette";

const mix = (color: string, amount: number) => `color-mix(in srgb,var(${color}) ${amount}%,transparent)`;

// Colors only: the standalone beIN page keeps its layout, media, scripts and live-status dots.
export function beinPaletteCss(theme: RoyalConfig["theme"]): string {
  return `:root{${sitePaletteDeclarations(theme)}}
:root{--neon-primary:var(--site-primary)!important;--neon-secondary:var(--site-secondary)!important;
--neon-tertiary:var(--site-secondary)!important;--neon-glow-1:${mix("--site-primary", 22)}!important;
--neon-glow-2:${mix("--site-secondary", 14)}!important;--neon-glow-3:${mix("--site-primary", 22)}!important}
html,body{background-color:var(--site-bg)!important;color:var(--site-text)!important}
body{background-image:radial-gradient(circle at 12% 8%,var(--neon-glow-2) 0%,transparent 42%),radial-gradient(circle at 88% 12%,${mix("--site-border", 30)} 0%,transparent 44%),radial-gradient(ellipse at 50% -15%,var(--neon-glow-3) 0%,var(--site-bg) 65%)!important}
#loadingOverlay{background:var(--site-bg)!important}
.spinner{border-color:${mix("--site-primary", 20)}!important;border-top-color:var(--site-primary)!important}
#bgOverlay{background:linear-gradient(to bottom,${mix("--site-bg", 70)},${mix("--site-bg", 85)} 50%,${mix("--site-bg", 98)})!important}
.neon-glass{background:linear-gradient(150deg,${mix("--site-panel", 90)},${mix("--site-bg", 94)})!important}
.neon-channel-btn,.theme-preset-btn.is-active,.style-preset-btn.is-active,.shape-preset-btn.is-active,.pattern-preset-btn.is-active,.anim-preset-btn.is-active,.entrance-preset-btn.is-active,.bg-preset-btn.is-active,.bg-anim-btn.is-active{background:linear-gradient(145deg,var(--site-panel),var(--site-bg))!important}
[class*="bg-obsidian"]{background-color:${mix("--site-panel", 90)}!important}
[class*="bg-neonCyan"],[class*="bg-neonPink"],[class*="bg-neonBlue"]{background-color:var(--site-primary)!important}
[class*="from-neon"],[class*="to-neon"]{background-image:linear-gradient(to left,var(--site-primary),color-mix(in srgb,var(--site-primary) 65%,var(--site-secondary)))!important}
[class*="text-neonCyan"],[class*="text-neonPink"],[class*="text-neonBlue"]{color:var(--site-secondary)!important}
[class*="text-neonCyan-ink"],.neon-play-btn,.neon-badge-glow{color:var(--site-text)!important}
[class*="text-cyan-"],[class*="text-pink-"],[class*="text-slate-3"],[class*="text-slate-4"],[class*="text-slate-5"]{color:var(--site-muted)!important}
.text-white,[class*="text-slate-1"],[class*="text-slate-2"]{color:var(--site-text)!important}
[class*="border-neon"],[class*="border-white/"]{border-color:var(--site-border)!important}
.neon-glass,.neon-card-frame,.neon-channel-btn{border-color:${mix("--site-border", 90)}!important}
[class*="shadow-[0_0"]{box-shadow:0 0 18px ${mix("--site-primary", 26)}!important}
[class*="drop-shadow-[0_0"]{filter:drop-shadow(0 0 10px ${mix("--site-primary", 30)})!important}
input:not([type=color]),textarea,select{background-color:var(--site-panel)!important;color:var(--site-text)!important;border-color:var(--site-border)!important}
input::placeholder,textarea::placeholder{color:var(--site-muted)!important}
`;
}
