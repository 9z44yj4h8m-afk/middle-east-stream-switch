# Design Tokens

Token reference for **البث الاساسي**. Use utility classes and CSS variables — never raw values.

## Colors

Apply with any color utility: `bg-<name>`, `text-<name>`, `border-<name>`, `ring-<name>`, `divide-<name>`, etc.

| Name | CSS variable |
|---|---|
| `whatsapp` | `--color-whatsapp` |
| `mail` | `--color-mail` |
| `snap` | `--color-snap` |
| `xbrand` | `--color-xbrand` |
| `foreground` | `--foreground` |
| `surface` | `--surface` |
| `surface-deep` | `--surface-deep` |
| `card` | `--card` |
| `card-foreground` | `--card-foreground` |
| `primary` | `--primary` |
| `primary-foreground` | `--primary-foreground` |
| `secondary` | `--secondary` |
| `secondary-foreground` | `--secondary-foreground` |
| `muted` | `--muted` |
| `accent` | `--accent` |
| `accent-foreground` | `--accent-foreground` |
| `border` | `--border` |
| `input` | `--input` |
| `ring` | `--ring` |
| `live` | `--live` |
| `live-foreground` | `--live-foreground` |
| `signal` | `--signal` |
| `sky` | `--sky` |
| `vip-background` | `--vip-background` |
| `vip-surface` | `--vip-surface` |
| `vip-purple` | `--vip-purple` |
| `vip-cyan` | `--vip-cyan` |
| `vip-foreground` | `--vip-foreground` |
| `chat-paper` | `--chat-paper` |
| `chat-ink` | `--chat-ink` |
| `chat-steel` | `--chat-steel` |
| `chat-edge` | `--chat-edge` |
| `chat-name` | `--chat-name` |
| `chat-reference-dark` | `--chat-reference-dark` |
| `chat-reference-light` | `--chat-reference-light` |
| `chat-reference-red` | `--chat-reference-red` |
| `chat-reference-cyan` | `--chat-reference-cyan` |
| `chat-reference-smile` | `--chat-reference-smile` |
| `chat-window-blue` | `--chat-window-blue` |
| `chat-window-blue-deep` | `--chat-window-blue-deep` |
| `chat-window-deep` | `--chat-window-deep` |
| `chat-window-edge` | `--chat-window-edge` |
| `chat-window-highlight` | `--chat-window-highlight` |
| `chat-window-paper` | `--chat-window-paper` |
| `chat-window-compose` | `--chat-window-compose` |
| `chat-window-button` | `--chat-window-button` |
| `chat-window-ink` | `--chat-window-ink` |
| `chat-window-light` | `--chat-window-light` |
| `chat-window-muted` | `--chat-window-muted` |
| `mg-maroon` | `--mg-maroon` |
| `mg-maroon-2` | `--mg-maroon-2` |
| `mg-deep` | `--mg-deep` |
| `mg-pink` | `--mg-pink` |
| `mg-soft` | `--mg-soft` |
| `mg-name` | `--mg-name` |
| `voice-night` | `--voice-night` |
| `voice-panel` | `--voice-panel` |
| `voice-ink` | `--voice-ink` |
| `voice-muted` | `--voice-muted` |
| `voice-gold` | `--voice-gold` |
| `voice-gold-light` | `--voice-gold-light` |
| `voice-gold-dark` | `--voice-gold-dark` |
| `voice-purple` | `--voice-purple` |
| `voice-cyan` | `--voice-cyan` |
| `voice-blue` | `--voice-blue` |
| `voice-edge` | `--voice-edge` |
| `voice-record` | `--voice-record` |
| `voice-stop` | `--voice-stop` |
| `console-bg` | `--color-console-bg` |
| `console-card` | `--color-console-card` |
| `console-red` | `--color-console-red` |
| `console-green` | `--color-console-green` |
| `console-blue` | `--color-console-blue` |
| `console-teal` | `--color-console-teal` |
| `console-violet` | `--color-console-violet` |
| `console-slate` | `--color-console-slate` |
| `bth-graphite-0` | `--bth-graphite-0` |
| `bth-graphite-1` | `--bth-graphite-1` |
| `bth-graphite-2` | `--bth-graphite-2` |
| `bth-silver` | `--bth-silver` |
| `bth-silver-mid` | `--bth-silver-mid` |
| `bth-silver-dim` | `--bth-silver-dim` |
| `bth-gold` | `--bth-gold` |
| `bth-gold-bright` | `--bth-gold-bright` |
| `bth-gold-deep` | `--bth-gold-deep` |
| `bth-gold-ink` | `--bth-gold-ink` |
| `bth-indigo` | `--bth-indigo` |
| `bth-electric` | `--bth-electric` |
| `bth-live` | `--bth-live` |
| `bth-border` | `--bth-border` |
| `bth-border-strong` | `--bth-border-strong` |
| `bth-border-gold` | `--bth-border-gold` |
| `background` | `--color-background` |
| `muted-foreground` | `--color-muted-foreground` |
| `gallery-bg` | `--gallery-bg` |
| `gallery-panel` | `--gallery-panel` |
| `gallery-muted` | `--gallery-muted` |
| `gallery-gold` | `--gallery-gold` |
| `dt-bg` | `--dt-bg` |
| `dt-panel` | `--dt-panel` |
| `dt-muted` | `--dt-muted` |
| `dt-accent` | `--dt-accent` |
| `dt-accent-ink` | `--dt-accent-ink` |
| `dt-soft` | `--dt-soft` |
| `sms-bg` | `--sms-bg` |
| `sms-glow` | `--sms-glow` |
| `sms-panel` | `--sms-panel` |
| `sms-card-from` | `--sms-card-from` |
| `sms-card-to` | `--sms-card-to` |
| `sms-accent` | `--sms-accent` |
| `sms-accent-border` | `--sms-accent-border` |
| `sms-accent-bg` | `--sms-accent-bg` |
| `sms-pink` | `--sms-pink` |
| `sms-muted` | `--sms-muted` |
| `sms-green` | `--sms-green` |
| `sms-warn-bg` | `--sms-warn-bg` |
| `sms-warn-border` | `--sms-warn-border` |

## Typography

Typography classes (`font-*` for families, `text-*` for sizes):

| Class | CSS variable |
|---|---|
| `font-sans` | `--font-sans` |
| `font-display` | `--font-display` |
| — | `--chat-window-body` |
| — | `--mg-line` |
| — | `--color-console-line` |
| — | `--ai-heading` |
| — | `--ai-font` |
| — | `--gallery-text` |
| — | `--gallery-line` |
| — | `--dt-text` |
| — | `--dt-line` |
| — | `--sms-line` |
| — | `--sms-text` |
| — | `--sms-warn-text` |

## Spacing

Apply with any spacing utility: `p-<name>`, `m-<name>`, `gap-<name>`, `space-<name>`, `w-<name>`, `h-<name>`, etc.

| Name | CSS variable |
|---|---|
| — | `space.inline` |
| — | `space.stack` |
| — | `space.item` |
| — | `space.inset` |
| — | `space.margin` |
| — | `space.group` |
| — | `space.pause` |
| — | `space.hero` |

## Shadows

Box-shadow classes:

| Class | CSS variable |
|---|---|
| `shadow-live` | `--shadow-live` |
| — | `--broadcast-shadow` |

## Other

Reference via `var(--name)` in inline styles or CSS.

| CSS variable |
|---|
| `navigationThemes.light` |
| `navigationThemes.dark` |
| `--broadcast-gradient` |
| `--gleam-sweep` |
| `--arena-overlay` |
| `--chat-metal` |
| `--chat-bevel` |
| `--chat-reference-metal` |
| `--chat-reference-bevel` |
| `--studio-glow` |
| `--studio-red-glow` |
| `--studio-panel` |
| `--chat-window-bevel` |
| `--voice-gold-fill` |
| `--voice-glow` |
| `--voice-hero-shade` |
| `--voice-record-fill` |
| `--voice-metal` |
| `--voice-neon-fill` |
| `--voice-neon-action` |
| `--voice-neon-glow` |
| `--voice-test-fill` |
| `--voice-download-fill` |
| `--reference-control-shade` |
| `--reference-gold-fill` |
| `--iptv-art-shade` |
| `--dt-display` |

