import { useId, useState, type CSSProperties } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  ArrowUpLeft,
  Crown,
  Settings,
  Play,
  Sparkles,
  Radio,
  Film,
  BookOpen,
  Mic,
  Users,
  MessageCircle,
  Phone,
  Tv,
  Star,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { LivePlayer } from "@/components/live-player";
import { SiteLiveTicker, SitePromoBanners, royalBroadcastStageStyle } from "@/components/site-live-chrome";
import { useCatalog, useSiteConfig } from "@/lib/site-config";
import { royalConfigQuery } from "@/lib/royal-config-query";
import {
  type RoyalConfig,
  defaultRoyalConfig,
  resolveRouteBrand,
  royalDestinations,
  royalFontScalePercent,
  royalLogoShapeRadius,
} from "@/lib/royal-config";
import { isShowcaseTemplateId } from "@/lib/site-templates";
import { SiteTemplateRenderer } from "@/components/site-templates/studio-glass-app";
import "./royal.css";

export function RoyalLogo({ config, large = false }: { config: RoyalConfig; large?: boolean }) {
  const id = useId();
  const logoSrc = resolveRouteBrand(config, "/").royalHomeLogo;
  const logoRadius = royalLogoShapeRadius(config.logoShape);
  const logoSize = large ? Math.max(96, config.logoSize * 2) : config.logoSize;
  const brandText = large ? config.brand : (config.header.text || config.brand);
  return (
    <span className={`royal-logo ${large ? "royal-logo-large" : ""}`}>
      {logoSrc ? (
        <img
          src={logoSrc}
          alt={config.brand}
          style={{ width: `${logoSize}px`, height: `${logoSize}px`, borderRadius: logoRadius, objectFit: config.logoShape === "free" ? "contain" : "cover" }}
        />
      ) : (
        <svg viewBox="0 0 100 100" aria-hidden="true" style={{ width: `${logoSize}px`, height: `${logoSize}px`, borderRadius: logoRadius }}>
          <defs>
            <linearGradient id={id}>
              <stop className="royal-silver-start" />
              <stop offset=".48" className="royal-silver-middle" />
              <stop offset="1" className="royal-silver-start" />
            </linearGradient>
          </defs>
          <path
            d="M9 36 Q2 20 18 23 L28 12 L39 25 L50 5 L61 25 L73 12 L82 23 Q98 20 91 36 L84 70 Q50 94 16 70Z"
            className="royal-crown"
            stroke={`url(#${id})`}
            strokeWidth="3"
          />
          <path d="M50 14 L58 34 L50 43 L42 34Z" className="royal-jewel" />
          <path d="M17 45 Q50 62 83 45" fill="none" stroke={`url(#${id})`} strokeWidth="2" />
          <circle
            cx="50"
            cy="59"
            r="21"
            className="royal-crown"
            stroke={`url(#${id})`}
            strokeWidth="2"
          />
          <text x="50" y="67" textAnchor="middle" fontSize="22" className="royal-letter">
            A
          </text>
        </svg>
      )}
      <span>
        <b dir="ltr">{brandText}</b>
        {large && <small>{config.subtitle}</small>}
      </span>
    </span>
  );
}
export function royalThemeStyle(config: RoyalConfig): CSSProperties {
  const t = config.theme;
  return {
    "--royal-bg": t.background,
    "--royal-panel": t.panel,
    "--royal-primary": t.primary,
    "--royal-secondary": t.secondary,
    "--royal-text": t.text,
    "--royal-muted": t.muted,
    "--royal-border": t.border,
    "--royal-radius": `${t.radius}px`,
    "--royal-font": t.font,
    "--royal-logo-size": `${config.logoSize}px`,
    "--royal-logo-radius": royalLogoShapeRadius(config.logoShape),
    fontSize: `${royalFontScalePercent(t.fontScale)}%`,
  } as CSSProperties;
}
const icons: Record<string, typeof Crown> = {
  crown: Crown,
  ai: Sparkles,
  sparkles: Sparkles,
  screen: Radio,
  radio: Radio,
  live: Play,
  play: Play,
  movies: Film,
  film: Film,
  quran: BookOpen,
  book: BookOpen,
  mic: Mic,
  members: Users,
  users: Users,
  chat: MessageCircle,
  message: MessageCircle,
  contact: Phone,
  phone: Phone,
  tv: Tv,
  star: Star,
};
export function RoyalHome({ preview }: { preview?: RoyalConfig }) {
  const { data } = useSuspenseQuery(royalConfigQuery);
  const config = preview ?? data;
  const catalog = useCatalog();
  const { data: site } = useSiteConfig();
  const [playing, setPlaying] = useState(false);
  const channel = catalog.find((c) => c.id === config.fallback.channelId);
  if (isShowcaseTemplateId(config.templateId)) {
    return <SiteTemplateRenderer templateId={config.templateId} config={config} catalog={catalog} />;
  }
  const headerClass = [
    "royal-header",
    config.header.sticky ? "royal-header-sticky" : "",
    config.header.transparent ? "royal-header-transparent" : "",
  ]
    .filter(Boolean)
    .join(" ");
  const stageStyle = royalBroadcastStageStyle(config.broadcastScreen);
  return (
    <div className="royal-app" style={royalThemeStyle(config)} dir="rtl">
      <SiteLiveTicker config={config} position="above-header" />
      <SitePromoBanners config={config} placement="top" />
      <header className={headerClass}>
        <Link to="/" aria-label="الرئيسية">
          <RoyalLogo config={config} />
        </Link>
        <nav aria-label="التنقل الرئيسي">
          <Link to="/">الرئيسية</Link>
          <Link to="/live">القنوات</Link>
          <Link to="/bth">البث</Link>
          <Link to="/movies">الأفلام</Link>
          <Link to="/quran">القرآن</Link>
        </nav>
        <div className="flex items-center gap-1.5">
          {config.header.showSocial && (
            <Button asChild variant="ghost" size="icon" title="التواصل">
              <Link to="/contact" aria-label="التواصل">
                <Phone className="h-4 w-4" />
              </Link>
            </Button>
          )}
          {config.header.showLogin && (
            <Button asChild variant="ghost" size="icon" title="دخول الأعضاء">
              <Link to="/auth" aria-label="دخول الأعضاء">
                <Users className="h-4 w-4" />
              </Link>
            </Button>
          )}
          <Button asChild variant="ghost" size="icon" title="لوحة التحكم">
            <Link to="/admin" aria-label="لوحة التحكم">
              <Settings />
            </Link>
          </Button>
        </div>
      </header>
      <SiteLiveTicker config={config} position="below-header" />
      <main>
        {config.hero.enabled && (
        <section className="royal-hero">
          {config.heroImage && <img className="royal-hero-image" src={config.heroImage} alt="" />}
          <RoyalLogo config={config} large />
          <h1>{config.heading}</h1>
          <p>{config.description}</p>
          <div className="royal-hero-actions">
            {config.hero.primaryButtonText && (
              <Button asChild>
                <a href={config.hero.primaryButtonHref}>
                  {config.hero.primaryButtonText}
                  <ArrowUpLeft />
                </a>
              </Button>
            )}
            {config.buttons
              .filter((b) => b.enabled)
              .map((b) => (
                <Button key={b.id} asChild variant="outline">
                  <a href={b.href}>
                    {b.title}
                    <ArrowUpLeft />
                  </a>
                </Button>
              ))}
          </div>
        </section>
        )}
        <SitePromoBanners config={config} placement="below-hero" />
        <section className="royal-viewing" aria-label="شاشة العرض">
          <div style={stageStyle} className="overflow-hidden">
          {channel ? (
            <>
              {playing ? (
                <LivePlayer channel={channel} />
              ) : (
                <div className="royal-idle">
                  <Radio />
                  <h2>{channel.name}</h2>
                </div>
              )}
              <Button onClick={() => setPlaying((v) => !v)}>
                <Play />
                {playing ? "إيقاف المعاينة" : "تشغيل القناة"}
              </Button>
            </>
          ) : (
            <div className="royal-idle">
              <Radio />
              <h2>{config.fallback.title}</h2>
              <p>{config.fallback.message}</p>
              <Button asChild>
                <Link to="/live">
                  <Play />
                  مشاهدة القنوات
                </Link>
              </Button>
            </div>
          )}
          </div>
        </section>
        <SitePromoBanners config={config} placement="below-player" />
        <section className="royal-sections">
          <div className="royal-section-heading">
            <small dir="ltr">ALMOGHANI</small>
            <h2>أقسام المنصة</h2>
          </div>
          <div className="royal-grid">
            {config.sections
              .filter((s) => s.enabled)
              .map((s) => {
                const override = site?.sectionContent.cards[`category-${s.id}`];
                if (override?.hidden && !preview) return null;
                const usePrevious =
                  !preview &&
                  s.image === defaultRoyalConfig.sections.find((item) => item.id === s.id)?.image;
                const image = usePrevious ? override?.image || s.image : s.image;
                const previousLink = override?.link;
                const href =
                  usePrevious &&
                  previousLink &&
                  royalDestinations.some((path) => path === previousLink)
                    ? previousLink
                    : s.href;
                const Icon = icons[s.icon] ?? icons[s.id] ?? Crown;
                return (
                  <a
                    className={`royal-section ${image ? "royal-section-photo" : ""}`}
                    key={s.id}
                    href={href}
                    style={s.accentColor ? { borderColor: s.accentColor } : undefined}
                  >
                    {image ? (
                      <img src={image} alt={s.title} loading="lazy" />
                    ) : (
                      <>
                        <div className="royal-section-top" style={s.accentColor ? { color: s.accentColor } : undefined}>
                          <Icon />
                          <ArrowUpLeft />
                        </div>
                        <h3>{s.title}</h3>
                        <p>{s.description}</p>
                        <span>
                          الدخول <ArrowUpLeft />
                        </span>
                      </>
                    )}
                  </a>
                );
              })}
          </div>
        </section>
      </main>
      <footer className="royal-footer">
        <RoyalLogo config={config} />
        <div>
          <Link to="/contact">التواصل</Link>
          <Link to="/auth">دخول الأعضاء</Link>
          <Link to="/chat">الدردشة</Link>
          <Link to="/bth-dashboard">لوحة البث</Link>
          <Link to="/portal">الأقسام</Link>
        </div>
        <small>
          © {new Date().getFullYear()} {config.brand}
        </small>
      </footer>
    </div>
  );
}
