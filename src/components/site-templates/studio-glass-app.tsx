import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowUpLeft,
  Crown,
  Film,
  Home,
  Play,
  Radio,
  Search,
  Sparkles,
  Tv,
  Users,
} from "lucide-react";
import { LivePlayer } from "@/components/live-player";
import type { ChannelCategory } from "@/lib/channels";
import type { ShowcaseTemplateId } from "@/lib/site-templates";
import {
  ShahidCinemaTemplate,
  RoyalFlagshipTemplate,
  TemplateBrandMark,
  TemplateFooter,
  templateThemeVars,
  type SiteTemplateProps,
} from "./cinema-and-royal";
import {
  featuredDramaPreview,
  featuredMoviesPreview,
  pickFeaturedChannel,
  pickLiveChannels,
  platformServices,
  templateArtwork,
} from "./template-data";

const studioCategories: readonly ("الكل" | ChannelCategory)[] = [
  "الكل",
  "إخبارية",
  "رياضية",
  "إسلامية",
  "عامة",
];

export function GoldStudioTemplate({ config, catalog, themeOverride }: SiteTemplateProps) {
  const theme = themeOverride ?? config.theme;
  const [category, setCategory] = useState<"الكل" | ChannelCategory>("الكل");
  const [selectedId, setSelectedId] = useState<string>(
    () => pickFeaturedChannel(catalog, config.fallback.channelId)?.id ?? catalog[0]?.id ?? "",
  );
  const [playing, setPlaying] = useState(false);

  const filtered = useMemo(() => {
    const list = category === "الكل" ? catalog : catalog.filter((c) => c.category === category);
    return list.slice(0, 24);
  }, [catalog, category]);

  const activeChannel =
    catalog.find((c) => c.id === selectedId) ?? filtered[0] ?? catalog[0];

  return (
    <div className="st-root" style={templateThemeVars(theme)} dir="rtl">
      <header className="st-gold-bar">
        <div className="st-container st-cinema-nav-inner">
          <Link to="/">
            <TemplateBrandMark config={config} compact />
          </Link>
          <nav className="st-cinema-links" aria-label="التنقل الرئيسي">
            <Link to="/live" data-active="true">البث المباشر</Link>
            <Link to="/iptv">تطبيق IPTV</Link>
            <Link to="/movies">الأفلام</Link>
            <Link to="/bedouin-drama">البدوية دراما</Link>
            <Link to="/bth">البث الشخصي</Link>
            <Link to="/ai">الذكاء الاصطناعي</Link>
          </nav>
          <Link to="/live" className="st-btn-primary st-btn-gold" style={{ padding: "8px 15px", fontSize: 13 }}>
            <Crown size={15} />
            {catalog.length} قناة حية
          </Link>
        </div>
      </header>

      <section className="st-container st-gold-console">
        <div className="st-player-box">
          {playing && activeChannel ? (
            <LivePlayer channel={activeChannel} />
          ) : (
            <div className="st-player-poster">
              <img
                src={activeChannel?.thumbnail || templateArtwork.newsHero}
                alt={activeChannel?.name ?? "البث المباشر"}
              />
              <div className="st-player-poster-content">
                <div>
                  <span className="st-eyebrow-pill" style={{ marginBottom: 8 }}>
                    <span className="st-live-dot" />
                    {activeChannel?.category ?? "بث مباشر"}
                  </span>
                  <h1 style={{ margin: 0, fontSize: "clamp(20px, 2.8cqi, 30px)", fontWeight: 900 }}>
                    {activeChannel?.name ?? config.heading}
                  </h1>
                  <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--st-muted)" }}>
                    {activeChannel?.description ?? config.description}
                  </p>
                </div>
                <button
                  type="button"
                  className="st-btn-primary st-btn-gold"
                  onClick={() => setPlaying(true)}
                >
                  <Play size={16} fill="currentColor" />
                  تشغيل القناة
                </button>
              </div>
            </div>
          )}
        </div>

        <aside className="st-gold-rail-panel" aria-label="قائمة القنوات السريعة">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <strong style={{ fontSize: 15 }}>دليل القنوات السريع</strong>
            <Link to="/live" className="st-section-link">
              الشاشة الكاملة <ArrowUpLeft size={14} />
            </Link>
          </div>
          <div className="st-gold-tabs">
            {studioCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                className="st-gold-tab"
                aria-pressed={category === cat}
                onClick={() => setCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
          <div className="st-gold-channels">
            {filtered.map((ch) => (
              <button
                key={ch.id}
                type="button"
                className="st-gold-channel-btn"
                data-active={activeChannel?.id === ch.id}
                onClick={() => {
                  setSelectedId(ch.id);
                  setPlaying(true);
                }}
              >
                <img src={ch.thumbnail} alt={ch.name} loading="lazy" />
                <span style={{ minWidth: 0, flex: 1 }}>
                  <strong>{ch.name}</strong>
                  <small>{ch.category}</small>
                </span>
                <Play size={14} style={{ color: "var(--st-secondary)", flex: "none" }} />
              </button>
            ))}
          </div>
        </aside>
      </section>

      <section className="st-band">
        <div className="st-container">
          <div className="st-section-head">
            <div>
              <h2>أفلام كاملة للمشاهدة الفورية</h2>
              <p>تشكيلة مختارة تعمل مباشرة داخل الموقع</p>
            </div>
            <Link to="/movies" className="st-section-link">
              كل الأفلام <ArrowUpLeft size={15} />
            </Link>
          </div>
          <div className="st-rail">
            {featuredMoviesPreview.slice(0, 10).map((movie) => (
              <a key={movie.id} href={movie.href} className="st-media-card">
                <div className="st-media-thumb">
                  <img src={movie.poster} alt={movie.title} loading="lazy" />
                  <span className="st-media-badge">{movie.lang}</span>
                </div>
                <div className="st-media-body">
                  <strong>{movie.title}</strong>
                  <span>{movie.duration}</span>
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
              <h2>أقسام {config.brand}</h2>
            </div>
          </div>
          <div className="st-services-strip">
            {platformServices.map((s) => {
              const Icon = s.icon;
              return (
                <a key={s.id} href={s.href} className="st-service-chip">
                  <span className="st-service-icon">
                    <Icon size={18} />
                  </span>
                  <span>
                    <strong>{s.title}</strong>
                    <small>{s.subtitle}</small>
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

export function VisionGlassTemplate({ config, catalog, themeOverride }: SiteTemplateProps) {
  const theme = themeOverride ?? config.theme;
  const liveChannels = pickLiveChannels(catalog, 10);

  return (
    <div className="st-root st-glass-bg" style={templateThemeVars(theme)} dir="rtl">
      <div className="st-container">
        <header className="st-glass-pill-nav">
          <Link to="/">
            <TemplateBrandMark config={config} compact />
          </Link>
          <nav className="st-cinema-links" aria-label="التنقل الرئيسي">
            <Link to="/" data-active="true">استكشاف</Link>
            <Link to="/live">مباشر</Link>
            <Link to="/movies">أفلام</Link>
            <Link to="/bedouin-drama">مسلسلات</Link>
            <Link to="/ai">AI</Link>
            <Link to="/bth">بث شخصي</Link>
          </nav>
          <Link to="/auth" className="st-btn-glass" style={{ padding: "7px 14px", fontSize: 13 }}>
            حسابي
          </Link>
        </header>

        <section className="st-glass-hero">
          <img
            src={config.heroImage || templateArtwork.mosqueHero}
            alt={config.heading}
          />
          <div className="st-glass-hero-card">
            <span className="st-eyebrow-pill">
              <Sparkles size={13} />
              تجربة مشاهدة زجاجية هادئة
            </span>
            <h1>{config.heading}</h1>
            <p>{config.description}</p>
            <div className="st-actions-row">
              <Link to="/live" className="st-btn-primary" style={{ color: "#03101c" }}>
                <Play size={16} fill="currentColor" />
                ابدأ المشاهدة
              </Link>
              <Link to="/iptv" className="st-btn-glass">
                تطبيق IPTV
              </Link>
              <Link to="/ai" className="st-btn-glass">
                استوديو AI
              </Link>
            </div>
          </div>
        </section>
      </div>

      <section className="st-band">
        <div className="st-container">
          <div className="st-section-head">
            <div>
              <h2>مساحات {config.brand} الذكية</h2>
              <p>كل خدماتك مرتبة بوضوح وهدوء بصري</p>
            </div>
          </div>
          <div className="st-bento-grid">
            {platformServices.slice(0, 5).map((service, index) => {
              const Icon = service.icon;
              return (
                <a
                  key={service.id}
                  href={service.href}
                  className={`st-bento-item ${index < 2 ? "st-bento-wide" : ""}`}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span className="st-service-icon">
                      <Icon size={20} />
                    </span>
                    <ArrowUpLeft size={16} style={{ color: "var(--st-muted)" }} />
                  </div>
                  <div>
                    <h3 style={{ margin: "0 0 4px", fontSize: 18, fontWeight: 800 }}>
                      {service.title}
                    </h3>
                    <p style={{ margin: 0, fontSize: 13, color: "var(--st-muted)" }}>
                      {service.subtitle}
                    </p>
                  </div>
                </a>
              );
            })}
          </div>
        </div>
      </section>

      <section className="st-band">
        <div className="st-container">
          <div className="st-section-head">
            <div>
              <h2>قنوات تبث الآن</h2>
            </div>
            <Link to="/live" className="st-section-link">
              كل القنوات <ArrowUpLeft size={15} />
            </Link>
          </div>
          <div className="st-rail st-rail-wide">
            {liveChannels.map((ch) => (
              <Link key={ch.id} to="/live" search={{ channel: ch.id }} className="st-media-card">
                <div className="st-media-thumb">
                  <img src={ch.thumbnail} alt={ch.name} loading="lazy" />
                  <span className="st-media-badge">
                    <span className="st-live-dot" />
                    {ch.category}
                  </span>
                </div>
                <div className="st-media-body">
                  <strong>{ch.name}</strong>
                  <span>{ch.description}</span>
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
              <h2>الدراما البدوية والأفلام</h2>
            </div>
            <Link to="/bedouin-drama" className="st-section-link">
              استعراض المكتبة <ArrowUpLeft size={15} />
            </Link>
          </div>
          <div className="st-rail st-rail-poster">
            {featuredDramaPreview.slice(0, 7).map((series) => (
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

export function GulfSuperAppTemplate({ config, catalog, themeOverride }: SiteTemplateProps) {
  const theme = themeOverride ?? config.theme;
  const liveStories = pickLiveChannels(catalog, 12);

  return (
    <div className="st-root st-superapp-shell" style={templateThemeVars(theme)} dir="rtl">
      <header className="st-cinema-nav">
        <div className="st-container st-cinema-nav-inner">
          <Link to="/">
            <TemplateBrandMark config={config} compact />
          </Link>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Link to="/live" className="st-btn-glass" style={{ padding: "8px 12px", fontSize: 13 }}>
              <Search size={15} />
              بحث القنوات
            </Link>
            <Link to="/auth" className="st-btn-primary" style={{ padding: "8px 14px", fontSize: 13, color: "#03160f" }}>
              <Users size={15} />
              حسابي
            </Link>
          </div>
        </div>
      </header>

      <section className="st-band" style={{ paddingBottom: 12 }}>
        <div className="st-container">
          <div className="st-section-head" style={{ marginBottom: 8 }}>
            <div>
              <h2 style={{ fontSize: 17 }}>مباشر الآن — اضغط للمشاهدة</h2>
            </div>
            <Link to="/live" className="st-section-link">
              الكل <ArrowUpLeft size={14} />
            </Link>
          </div>
          <div className="st-stories-strip">
            {liveStories.map((ch) => (
              <Link key={ch.id} to="/live" search={{ channel: ch.id }} className="st-story-item">
                <span className="st-story-ring">
                  <img src={ch.thumbnail} alt={ch.name} loading="lazy" />
                </span>
                <span>{ch.name}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="st-band" style={{ paddingTop: 10 }}>
        <div className="st-container">
          <div className="st-section-head">
            <div>
              <h1>{config.heading}</h1>
              <p>{config.description}</p>
            </div>
          </div>
          <div className="st-app-launcher">
            {platformServices.slice(0, 8).map((service) => {
              const Icon = service.icon;
              return (
                <a key={service.id} href={service.href} className="st-app-tile">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span className="st-service-icon">
                      <Icon size={20} />
                    </span>
                    {service.badge && (
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 800,
                          padding: "3px 9px",
                          borderRadius: 999,
                          background: "color-mix(in srgb, var(--st-primary) 18%, transparent)",
                          color: "var(--st-primary)",
                        }}
                      >
                        {service.badge}
                      </span>
                    )}
                  </div>
                  <div>
                    <strong style={{ display: "block", fontSize: 15, fontWeight: 800 }}>
                      {service.title}
                    </strong>
                    <small style={{ color: "var(--st-muted)", fontSize: 12 }}>
                      {service.subtitle}
                    </small>
                  </div>
                </a>
              );
            })}
          </div>
        </div>
      </section>

      <section className="st-band">
        <div className="st-container">
          <div className="st-section-head">
            <div>
              <h2>مختارات الأفلام والمسلسلات</h2>
            </div>
            <Link to="/movies" className="st-section-link">
              المزيد <ArrowUpLeft size={14} />
            </Link>
          </div>
          <div className="st-rail">
            {featuredMoviesPreview.slice(0, 8).map((movie) => (
              <a key={movie.id} href={movie.href} className="st-media-card">
                <div className="st-media-thumb">
                  <img src={movie.poster} alt={movie.title} loading="lazy" />
                  <span className="st-media-badge">{movie.lang}</span>
                </div>
                <div className="st-media-body">
                  <strong>{movie.title}</strong>
                  <span>{movie.duration}</span>
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>

      <nav className="st-app-bottom-bar" aria-label="شريط التطبيق السفلي">
        <Link to="/" data-active="true">
          <Home size={18} />
          الرئيسية
        </Link>
        <Link to="/live">
          <Tv size={18} />
          مباشر
        </Link>
        <Link to="/bth">
          <Radio size={18} />
          بث شخصي
        </Link>
        <Link to="/movies">
          <Film size={18} />
          الأفلام
        </Link>
        <Link to="/ai">
          <Sparkles size={18} />
          الذكاء
        </Link>
      </nav>
    </div>
  );
}

export function SiteTemplateRenderer({
  templateId,
  config,
  catalog,
  themeOverride,
}: SiteTemplateProps & { templateId: ShowcaseTemplateId }) {
  const props = themeOverride ? { config, catalog, themeOverride } : { config, catalog };
  switch (templateId) {
    case "shahid-cinema":
      return <ShahidCinemaTemplate {...props} />;
    case "royal-flagship":
      return <RoyalFlagshipTemplate {...props} />;
    case "gold-studio":
      return <GoldStudioTemplate {...props} />;
    case "vision-glass":
      return <VisionGlassTemplate {...props} />;
    case "gulf-superapp":
      return <GulfSuperAppTemplate {...props} />;
  }
}