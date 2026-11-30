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
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { LivePlayer } from "@/components/live-player";
import { useCatalog, useSiteConfig } from "@/lib/site-config";
import { royalConfigQuery } from "@/lib/royal-config-query";
import {
  type RoyalConfig,
  defaultRoyalConfig,
  resolveRouteBrand,
  royalDestinations,
} from "@/lib/royal-config";
import { isShowcaseTemplateId } from "@/lib/site-templates";
import { SiteTemplateRenderer } from "@/components/site-templates/studio-glass-app";
import "./royal.css";

export function RoyalLogo({ config, large = false }: { config: RoyalConfig; large?: boolean }) {
  const id = useId();
  const logoSrc = resolveRouteBrand(config, "/").royalHomeLogo;
  return (
    <span className={`royal-logo ${large ? "royal-logo-large" : ""}`}>
      {logoSrc ? (
        <img src={logoSrc} alt={config.brand} />
      ) : (
        <svg viewBox="0 0 100 100" aria-hidden="true">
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
        <b dir="ltr">{config.brand}</b>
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
  } as CSSProperties;
}
const icons: Record<string, typeof Crown> = {
  ai: Sparkles,
  screen: Radio,
  live: Play,
  movies: Film,
  quran: BookOpen,
  mic: Mic,
  members: Users,
  chat: MessageCircle,
  contact: Phone,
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
  return (
    <div className="royal-app" style={royalThemeStyle(config)} dir="rtl">
      <header className="royal-header">
        <Link to="/" aria-label="الرئيسية">
          <RoyalLogo config={config} />
        </Link>
        <nav aria-label="التنقل الرئيسي">
          <Link to="/">الرئيسية</Link>
          <Link to="/live">القنوات</Link>
          <Link to="/movies">الأفلام</Link>
          <Link to="/quran">القرآن</Link>
        </nav>
        <Button asChild variant="ghost" size="icon" title="لوحة التحكم">
          <Link to="/platform-admin" aria-label="لوحة التحكم">
            <Settings />
          </Link>
        </Button>
      </header>
      <main>
        <section className="royal-hero">
          {config.heroImage && <img className="royal-hero-image" src={config.heroImage} alt="" />}
          <RoyalLogo config={config} large />
          <h1>{config.heading}</h1>
          <p>{config.description}</p>
          <div className="royal-hero-actions">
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
        <section className="royal-viewing" aria-label="شاشة العرض">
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
        </section>
        {config.banners.some((b) => b.enabled) && (
          <section className="royal-banners">
            {config.banners
              .filter((b) => b.enabled)
              .map((b) => (
                <a key={b.id} href={b.href}>
                  {b.image && <img src={b.image} alt={b.title} />}
                  <h2>{b.title}</h2>
                </a>
              ))}
          </section>
        )}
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
                const Icon = icons[s.id] ?? Crown;
                return (
                  <a
                    className={`royal-section ${image ? "royal-section-photo" : ""}`}
                    key={s.id}
                    href={href}
                  >
                    {image ? (
                      <img src={image} alt={s.title} loading="lazy" />
                    ) : (
                      <>
                        <div className="royal-section-top">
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
