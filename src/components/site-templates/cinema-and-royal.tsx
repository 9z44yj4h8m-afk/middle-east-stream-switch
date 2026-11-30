import { useId, useState, type CSSProperties } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowUpLeft, Play, Radio, Sparkles, Tv, Film, Clapperboard, Users } from "lucide-react";
import { LivePlayer } from "@/components/live-player";
import type { Channel } from "@/lib/channels";
import { resolveRouteBrand, type RoyalConfig } from "@/lib/royal-config";
import {
  categoryBannersPreview,
  featuredDramaPreview,
  featuredMoviesPreview,
  pickFeaturedChannel,
  pickLiveChannels,
  platformServices,
  templateArtwork,
} from "./template-data";
import "./site-templates.css";

export interface SiteTemplateProps {
  config: RoyalConfig;
  catalog: Channel[];
  themeOverride?: RoyalConfig["theme"];
}

export function templateThemeVars(theme: RoyalConfig["theme"]): CSSProperties {
  return {
    "--st-bg": theme.background,
    "--st-panel": theme.panel,
    "--st-primary": theme.primary,
    "--st-secondary": theme.secondary,
    "--st-text": theme.text,
    "--st-muted": theme.muted,
    "--st-border": theme.border,
    "--st-radius": `${theme.radius}px`,
    "--st-font": theme.font,
  } as CSSProperties;
}

export function TemplateBrandMark({ config, compact = false }: { config: RoyalConfig; compact?: boolean }) {
  const gradId = useId();
  const logoSrc = resolveRouteBrand(config, "/").royalHomeLogo;
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: "10px" }}>
      {logoSrc ? (
        <img
          src={logoSrc}
          alt={config.brand}
          style={{ width: compact ? 34 : 40, height: compact ? 34 : 40, borderRadius: 10, objectFit: "cover" }}
        />
      ) : (
        <svg viewBox="0 0 100 100" width={compact ? 34 : 40} height={compact ? 34 : 40} aria-hidden="true">
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="50%" stopColor="#cfd4de" />
              <stop offset="100%" stopColor="#94a3b8" />
            </linearGradient>
          </defs>
          <path
            d="M9 36 Q2 20 18 23 L28 12 L39 25 L50 5 L61 25 L73 12 L82 23 Q98 20 91 36 L84 70 Q50 94 16 70Z"
            fill="var(--st-panel)"
            stroke={`url(#${gradId})`}
            strokeWidth="3"
          />
          <path d="M50 14 L58 34 L50 43 L42 34Z" fill="var(--st-primary)" />
          <circle cx="50" cy="59" r="20" fill="var(--st-bg)" stroke={`url(#${gradId})`} strokeWidth="2.5" />
          <text x="50" y="67" textAnchor="middle" fontSize="22" fontWeight="900" fill="var(--st-text)">
            A
          </text>
        </svg>
      )}
      <span style={{ display: "flex", flexDirection: "column", lineHeight: 1.15 }}>
        <strong dir="ltr" style={{ fontSize: compact ? 16 : 18, fontWeight: 900, letterSpacing: "0.02em" }}>
          {config.brand}
        </strong>
        {!compact && <small style={{ fontSize: 11, color: "var(--st-muted)" }}>{config.subtitle}</small>}
      </span>
    </span>
  );
}

export function TemplateFooter({ config }: { config: RoyalConfig }) {
  return (
    <footer className="st-footer">
      <div className="st-container st-footer-inner">
        <TemplateBrandMark config={config} compact />
        <div className="st-footer-links">
          <Link to="/live">القنوات المباشرة</Link>
          <Link to="/movies">الأفلام</Link>
          <Link to="/bedouin-drama">البدوية دراما</Link>
          <Link to="/bth">البث الشخصي</Link>
          <Link to="/ai">الذكاء الاصطناعي</Link>
          <Link to="/contact">التواصل</Link>
        </div>
        <small>© {new Date().getFullYear()} {config.brand}</small>
      </div>
    </footer>
  );
}

export function ShahidCinemaTemplate({ config, catalog, themeOverride }: SiteTemplateProps) {
  const theme = themeOverride ?? config.theme;
  const liveChannels = pickLiveChannels(catalog, 12);
  const spotlight = pickFeaturedChannel(catalog, config.fallback.channelId);
  const [playingHero, setPlayingHero] = useState(false);

  return (
    <div className="st-root" style={templateThemeVars(theme)} dir="rtl">
      <header className="st-cinema-nav">
        <div className="st-container st-cinema-nav-inner">
          <Link to="/">
            <TemplateBrandMark config={config} compact />
          </Link>
          <nav className="st-cinema-links" aria-label="التنقل الرئيسي">
            <Link to="/" data-active="true">الرئيسية</Link>
            <Link to="/live">البث المباشر</Link>
            <Link to="/movies">الأفلام</Link>
            <Link to="/bedouin-drama">البدوية دراما</Link>
            <Link to="/quran">القرآن</Link>
            <Link to="/ai">الذكاء الاصطناعي</Link>
          </nav>
          <Link to="/auth" className="st-btn-glass" style={{ padding: "8px 14px", fontSize: 13 }}>
            <Users size={15} />
            دخول الأعضاء
          </Link>
        </div>
      </header>

      <section className="st-cinema-hero">
        <img
          className="st-cinema-hero-bg"
          src={config.heroImage || templateArtwork.arenaHero}
          alt=""
        />
        <div className="st-container">
          <div className="st-cinema-hero-content">
            <span className="st-eyebrow-pill">
              <span className="st-live-dot" />
              مباشر الآن · {catalog.length} قناة ومكتبة متكاملة
            </span>
            <h1>{config.heading}</h1>
            <p>{config.description}</p>
            <div className="st-actions-row">
              <button
                type="button"
                className="st-btn-primary"
                onClick={() => setPlayingHero((v) => !v)}
              >
                <Play size={17} fill="currentColor" />
                {playingHero ? "إغلاق المعاينة" : "تشغيل البث الآن"}
              </button>
              <Link to="/live" className="st-btn-glass">
                <Tv size={16} />
                جميع القنوات
              </Link>
              <Link to="/bth" className="st-btn-glass">
                <Radio size={16} />
                البث الشخصي
              </Link>
            </div>
          </div>
        </div>
      </section>

      {playingHero && spotlight && (
        <section className="st-band">
          <div className="st-container">
            <div className="st-player-box">
              <LivePlayer channel={spotlight} />
            </div>
          </div>
        </section>
      )}

      <section className="st-band">
        <div className="st-container">
          <div className="st-section-head">
            <div>
              <h2>بث مباشر الآن — القنوات السعودية والخليجية</h2>
              <p>تشغيل فوري داخل الموقع بدون تعقيد</p>
            </div>
            <Link to="/live" className="st-section-link">
              عرض الكل <ArrowUpLeft size={15} />
            </Link>
          </div>
          <div className="st-rail st-rail-wide">
            {liveChannels.map((channel) => (
              <Link
                key={channel.id}
                to="/live"
                search={{ channel: channel.id }}
                className="st-media-card"
              >
                <div className="st-media-thumb">
                  <img src={channel.thumbnail} alt={channel.name} loading="lazy" />
                  <span className="st-media-badge">
                    <span className="st-live-dot" />
                    مباشر
                  </span>
                </div>
                <div className="st-media-body">
                  <strong>{channel.name}</strong>
                  <span>{channel.category} · {channel.description}</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="st-band">
        <div className="st-container">
          <div className="st-section-head">
            <div>
              <h2>المسلسلات البدوية الكاملة</h2>
              <p>أجمل الدراما البدوية مرتبة بالحلقات</p>
            </div>
            <Link to="/bedouin-drama" className="st-section-link">
              كل المسلسلات <ArrowUpLeft size={15} />
            </Link>
          </div>
          <div className="st-rail st-rail-poster">
            {featuredDramaPreview.map((series) => (
              <Link key={series.id} to="/bedouin-drama" className="st-media-card">
                <div className="st-media-thumb st-media-thumb-tall">
                  <img src={series.cover} alt={series.title} loading="lazy" />
                  <span className="st-media-badge">{series.episodesCount} حلقة</span>
                </div>
                <div className="st-media-body">
                  <strong>{series.title}</strong>
                  <span>البدوية دراما</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="st-band">
        <div className="st-container">
          <div className="st-section-head">
            <div>
              <h2>أفلام كاملة مختارة</h2>
              <p>أفلام عربية وعالمية بجودة عالية</p>
            </div>
            <Link to="/movies" className="st-section-link">
              مكتبة الأفلام <ArrowUpLeft size={15} />
            </Link>
          </div>
          <div className="st-rail">
            {featuredMoviesPreview.map((movie) => (
              <a key={movie.id} href={movie.href} className="st-media-card">
                <div className="st-media-thumb">
                  <img src={movie.poster} alt={movie.title} loading="lazy" />
                  <span className="st-media-badge">{movie.lang}</span>
                </div>
                <div className="st-media-body">
                  <strong>{movie.title}</strong>
                  <span>{movie.duration} · {movie.source}</span>
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>

      <section className="st-band">
        <div className="st-container">
          <div className="st-section-head">
            <div>
              <h2>خدمات منصة {config.brand}</h2>
              <p>الذكاء الاصطناعي والبث الشخصي والمايك والدردشة في مكان واحد</p>
            </div>
          </div>
          <div className="st-services-strip">
            {platformServices.map((service) => {
              const Icon = service.icon;
              return (
                <a key={service.id} href={service.href} className="st-service-chip">
                  <span className="st-service-icon">
                    <Icon size={18} />
                  </span>
                  <span>
                    <strong>{service.title}</strong>
                    <small>{service.subtitle}</small>
                  </span>
                </a>
              );
            })}
          </div>
        </div>
      </section>

      <TemplateFooter config={config} />
    </div>
  );
}

export function RoyalFlagshipTemplate({ config, catalog, themeOverride }: SiteTemplateProps) {
  const theme = themeOverride ?? config.theme;
  const spotlight = pickFeaturedChannel(catalog, config.fallback.channelId);
  const [playing, setPlaying] = useState(false);

  return (
    <div className="st-root st-royal-bg" style={templateThemeVars(theme)} dir="rtl">
      <header className="st-royal-header">
        <div className="st-container st-cinema-nav-inner">
          <Link to="/">
            <TemplateBrandMark config={config} />
          </Link>
          <nav className="st-cinema-links" aria-label="التنقل الرئيسي">
            <Link to="/" data-active="true">الرئيسية</Link>
            <Link to="/live">القنوات</Link>
            <Link to="/bth">البث الشخصي</Link>
            <Link to="/ai">الذكاء الاصطناعي</Link>
            <Link to="/movies">الأفلام</Link>
          </nav>
          <Link to="/auth" className="st-btn-primary" style={{ padding: "8px 16px", fontSize: 13 }}>
            دخول الأعضاء
          </Link>
        </div>
      </header>

      <section className="st-container st-royal-stage">
        <div className="st-royal-hero-card">
          <span className="st-eyebrow-pill">
            <Sparkles size={13} />
            {config.subtitle || "منصة الإبداع والبث"}
          </span>
          <h1>{config.heading}</h1>
          <p>{config.description}</p>
          <div className="st-actions-row">
            <Link to="/live" className="st-btn-primary">
              <Play size={16} fill="currentColor" />
              افتح القنوات المباشرة
            </Link>
            <Link to="/ai" className="st-btn-glass">
              <Sparkles size={16} />
              الذكاء الاصطناعي
            </Link>
          </div>
          <div className="st-royal-pills">
            {platformServices.slice(0, 6).map((service) => {
              const Icon = service.icon;
              return (
                <a key={service.id} href={service.href} className="st-royal-pill">
                  <Icon size={14} />
                  {service.title}
                </a>
              );
            })}
          </div>
        </div>

        <div className="st-player-box">
          {playing && spotlight ? (
            <LivePlayer channel={spotlight} />
          ) : (
            <div className="st-player-poster">
              <img
                src={config.heroImage || spotlight?.thumbnail || templateArtwork.arenaHero}
                alt={spotlight?.name ?? config.brand}
              />
              <div className="st-player-poster-content">
                <div>
                  <span className="st-eyebrow-pill" style={{ marginBottom: 8 }}>
                    <span className="st-live-dot" />
                    شاشة العرض الحية
                  </span>
                  <h2 style={{ margin: 0, fontSize: 20, fontWeight: 900 }}>
                    {spotlight?.name ?? config.fallback.title}
                  </h2>
                </div>
                <button
                  type="button"
                  className="st-btn-primary"
                  onClick={() => setPlaying(true)}
                >
                  <Play size={16} fill="currentColor" />
                  تشغيل المعاينة
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="st-band">
        <div className="st-container">
          <div className="st-section-head">
            <div>
              <h2>الأكثر تميزًا في {config.brand}</h2>
              <p>وصول مباشر لأبرز مساحات الترفيه والإبداع</p>
            </div>
          </div>
          <div className="st-editorial-grid">
            <Link to="/bth" className="st-editorial-card">
              <img src={templateArtwork.stadiumHero} alt="البث الشخصي" loading="lazy" />
              <div>
                <h3>البث الشخصي المباشر</h3>
                <p>شاهد البث لحظيًا وشارك الرابط مع جمهورك</p>
              </div>
            </Link>
            <Link to="/bedouin-drama" className="st-editorial-card">
              <img src={templateArtwork.dramaHero} alt="البدوية دراما" loading="lazy" />
              <div>
                <h3>البدوية دراما</h3>
                <p>مكتبة مسلسلات بدوية كاملة ومنظمة بالحلقات</p>
              </div>
            </Link>
            <Link to="/mic" className="st-editorial-card">
              <img src={templateArtwork.voiceHero} alt="المايك والصوت" loading="lazy" />
              <div>
                <h3>المايك وتحويل الصوت</h3>
                <p>تجربة صوتية تفاعلية مع غرف الدردشة</p>
              </div>
            </Link>
          </div>
        </div>
      </section>

      <section className="st-band">
        <div className="st-container">
          <div className="st-section-head">
            <div>
              <h2>أقسام البث والأفلام</h2>
              <p>اختر القسم للدخول فورًا</p>
            </div>
            <Link to="/portal" className="st-section-link">
              كل الأقسام <ArrowUpLeft size={15} />
            </Link>
          </div>
          <div className="st-category-wall">
            {categoryBannersPreview.map((card) => (
              <a key={card.id} href={card.link} className="st-category-tile" title={card.title}>
                <img src={card.image} alt={card.title} loading="lazy" />
              </a>
            ))}
            <Link to="/movies" className="st-media-card" style={{ justifyContent: "center", padding: 18 }}>
              <Film size={24} style={{ color: "var(--st-secondary)", marginBottom: 8 }} />
              <strong>مكتبة الأفلام الكاملة</strong>
              <span style={{ fontSize: 12, color: "var(--st-muted)" }}>أفلام عربية وعالمية</span>
            </Link>
          </div>
        </div>
      </section>

      <section className="st-band">
        <div className="st-container">
          <div className="st-section-head">
            <div>
              <h2>أبرز المسلسلات البدوية</h2>
            </div>
            <Link to="/bedouin-drama" className="st-section-link">
              <Clapperboard size={15} /> تصفح الكل
            </Link>
          </div>
          <div className="st-rail st-rail-poster">
            {featuredDramaPreview.slice(0, 6).map((series) => (
              <Link key={series.id} to="/bedouin-drama" className="st-media-card">
                <div className="st-media-thumb st-media-thumb-tall">
                  <img src={series.cover} alt={series.title} loading="lazy" />
                </div>
                <div className="st-media-body">
                  <strong>{series.title}</strong>
                  <span>{series.episodesCount} حلقة</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <TemplateFooter config={config} />
    </div>
  );
}