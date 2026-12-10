import { useId, useRef, useState, type CSSProperties } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { submitAiContact } from "@/lib/ai-workspace.functions";
import roomCover from "@/assets/room-cover.avif.asset.json";
import {
  ArrowUpLeft,
  BookOpen,
  Check,
  Copy,
  Crown,
  Film,
  Link2,
  Maximize2,
  MessageCircle,
  Mic,
  Minimize2,
  Mail,
  Monitor,
  Send,
  Phone,
  Play,
  Radio,
  RefreshCw,
  Settings2,
  Share2,
  Sparkles,
  Star,
  Tv,
  Users,
} from "lucide-react";
import { LivePlayer } from "@/components/live-player";
import { Button } from "@/components/ui/button";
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
          <circle cx="50" cy="59" r="21" className="royal-crown" stroke={`url(#${id})`} strokeWidth="2" />
          <text x="50" y="67" textAnchor="middle" fontSize="22" className="royal-letter">A</text>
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
  const [activeSection, setActiveSection] = useState<{ href: string; title: string } | null>(null);
  const submitContact = useServerFn(submitAiContact);
  const [contactBusy, setContactBusy] = useState(false);
  const [contactStatus, setContactStatus] = useState("");
  const [playerKey, setPlayerKey] = useState(0);
  const [stageMinimized, setStageMinimized] = useState(false);
  const [shareState, setShareState] = useState<"idle" | "copied" | "shared" | "error">("idle");
  const stageRef = useRef<HTMLDivElement>(null);
  const channel = catalog.find((c) => c.id === config.fallback.channelId);

  if (isShowcaseTemplateId(config.templateId)) {
    return <SiteTemplateRenderer templateId={config.templateId} config={config} catalog={catalog} />;
  }

  const headerClass = [
    "royal-header",
    "royal-room-header",
    config.header.sticky ? "royal-header-sticky" : "",
    config.header.transparent ? "royal-header-transparent" : "",
  ].filter(Boolean).join(" ");
  const stageStyle = royalBroadcastStageStyle(config.broadcastScreen, { minimized: stageMinimized });
  const brandName = config.header.text || config.brand;
  const brandInitial = config.brand.trim().charAt(0).toUpperCase() || "A";
  const sectionCards = config.sections.filter((s) => s.enabled).flatMap((s) => {
    const override = site?.sectionContent.cards[`category-${s.id}`];
    if (override?.hidden && !preview) return [];
    const usePrevious = !preview && s.image === defaultRoyalConfig.sections.find((item) => item.id === s.id)?.image;
    const image = usePrevious ? override?.image || s.image : s.image;
    const previousLink = override?.link;
    const href = usePrevious && previousLink && royalDestinations.some((path) => path === previousLink) ? previousLink : s.href;
    return [{ section: s, image, href }];
  });

  const showShareState = (state: typeof shareState) => {
    setShareState(state);
    window.setTimeout(() => setShareState("idle"), 2400);
  };

  const copyRoomLink = async () => {
    const url = `${window.location.origin}/`;
    try {
      let copied = false;
      if (navigator.clipboard?.writeText) {
        try {
          await navigator.clipboard.writeText(url);
          copied = true;
        } catch {
          // Use the selection fallback below when clipboard permission is unavailable.
        }
      }
      if (!copied) {
        const field = document.createElement("textarea");
        field.value = url;
        field.style.position = "fixed";
        field.style.opacity = "0";
        document.body.appendChild(field);
        field.select();
        copied = document.execCommand("copy");
        field.remove();
        if (!copied) throw new Error("copy-unavailable");
      }
      showShareState("copied");
    } catch {
      showShareState("error");
    }
  };

  const shareRoom = async () => {
    if (!navigator.share) {
      await copyRoomLink();
      return;
    }
    try {
      await navigator.share({ title: config.brand, text: config.description, url: `${window.location.origin}/` });
      showShareState("shared");
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      showShareState("error");
    }
  };

  const expandStage = async () => {
    if (!stageRef.current) return;
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await stageRef.current.requestFullscreen();
    } catch {
      showShareState("error");
    }
  };

  const refreshPlayer = () => {
    setPlayerKey((key) => key + 1);
    setPlaying(true);
  };

  const openInStage = (href: string, title: string) => {
    if (!royalDestinations.some((path) => path === href) || href === "/") return;
    setActiveSection({ href, title });
    setPlayerKey((key) => key + 1);
    setStageMinimized(false);
    setPlaying(true);

  };

  return (
    <div className="royal-app royal-home-room" style={royalThemeStyle(config)} dir="rtl">

      <div className="royal-room-stars" aria-hidden="true" />

      <SiteLiveTicker config={config} position="above-header" />
      <SitePromoBanners config={config} placement="top" />

      <main className="royal-room-shell">
        <header className={headerClass}>
          <div className="royal-room-brand">
            <Link to="/" aria-label="الرئيسية"><RoyalLogo config={config} /></Link>
            <p>{config.subtitle}</p>
          </div>
          <div className="royal-room-header-actions">
            <span className={`royal-room-status ${playing ? "royal-room-status-live" : ""}`}><i />{playing ? "مباشر" : "جاهز"}</span>
            <Button asChild variant="ghost" className="royal-room-admin-open"><Link to="/admin"><Settings2 /> لوحة الإدارة</Link></Button>
            {config.header.showLogin && <Link to="/auth" className="royal-room-avatar" aria-label="دخول الأعضاء">{brandInitial}</Link>}
          </div>
        </header>
        <SiteLiveTicker config={config} position="below-header" />


        {config.hero.enabled && (
          <section className="royal-room-hero">
            {config.heroImage && <img src={config.heroImage} alt="" />}
            <div>
              <span dir="ltr">{brandName} LIVE</span>
              <h1 dir={config.heading === defaultRoyalConfig.heading ? "ltr" : undefined}>{config.heading === defaultRoyalConfig.heading ? "AHMED ALMOGHANI" : config.heading}</h1>
              <p>{config.description === defaultRoyalConfig.description ? "مساحة بث خاصة، مباشرة وبسهولة." : config.description}</p>
            </div>
          </section>
        )}
        <SitePromoBanners config={config} placement="below-hero" />

        <section className="royal-room-card royal-room-stage-card" aria-label="شاشة العرض" id="room-player">
          <div className="royal-room-player-meta">
            <span className={`royal-room-status ${playing ? "royal-room-status-live" : ""}`}><i />{playing ? "قيد العرض" : "جاهز"}</span>
            <span className="royal-room-player-title">{activeSection?.title ?? channel?.name ?? "مشاهدة البث"}</span>
            <Button variant="ghost" size="icon-sm" disabled={!playing} aria-label="إيقاف المعاينة" title="إيقاف المعاينة" onClick={() => setPlaying(false)}><Minimize2 /></Button>
          </div>
          <div
            ref={stageRef}
            style={stageStyle}
            className={`royal-room-stage ${stageMinimized ? "royal-room-stage-minimized" : ""}`}
          >
            {playing && (activeSection || !channel) ? (
              <iframe
                key={playerKey}
                className="royal-room-content-frame"
                src={activeSection?.href ?? "/live"}
                title={activeSection?.title ?? "البث المباشر"}
                allow="autoplay; fullscreen; picture-in-picture; camera; microphone; clipboard-write; display-capture"
                allowFullScreen
              />
            ) : playing && channel ? (
              <LivePlayer key={playerKey} channel={channel} compact />
            ) : (
              <div className="royal-room-stage-idle">
                <Button variant="ghost" type="button" className="royal-room-play-orb" onClick={() => setPlaying(true)} aria-label={`تشغيل ${activeSection?.title ?? channel?.name ?? "البث المباشر"}`}>
                  <Play fill="currentColor" />
                </Button>
                <strong dir="ltr">{brandName} LIVE</strong>
                <h2>{channel?.name ?? config.fallback.title}</h2>
                <p>{channel ? "اضغط زر التشغيل لمشاهدة القناة داخل الشاشة." : config.fallback.message}</p>
                <div className="royal-room-stage-bottom"><b>LIVE</b><span>{channel ? "قناة مباشرة" : "شاشة العرض"}</span><Button variant="ghost" size="sm" type="button" onClick={() => void expandStage()}>ملء الشاشة</Button></div>
              </div>
            )}
          </div>

          <div className="royal-room-stage-actions">
            <Button variant="ghost" asChild className="royal-room-button royal-room-button-accent"><Link to="/bth-dashboard"><Monitor /> بدء مشاركة الشاشة</Link></Button>
            <Button variant="ghost" type="button" className="royal-room-button" onClick={() => setStageMinimized((value) => !value)}>
              {stageMinimized ? <Maximize2 /> : <Minimize2 />} {stageMinimized ? "إعادة العرض" : "تصغير الشاشة"}
            </Button>
            <Button variant="ghost" asChild className="royal-room-button"><a href={activeSection?.href ?? "/bth"} target="_blank" rel="noreferrer"><ArrowUpLeft /> فتح البث في المتصفح</a></Button>
            <div className="royal-room-tools" role="group" aria-label="أدوات المشغل">
              <Button variant="ghost" size="icon-sm" onClick={() => setPlaying((value) => !value)} aria-label={playing ? "إيقاف العرض" : "تشغيل هنا"} title={playing ? "إيقاف العرض" : "تشغيل هنا"}><Play /></Button>
              <Button variant="ghost" size="icon-sm" onClick={() => void expandStage()} aria-label="ملء الشاشة" title="ملء الشاشة"><Maximize2 /></Button>
              <Button variant="ghost" size="icon-sm" onClick={refreshPlayer} aria-label="تحديث" title="تحديث"><RefreshCw /></Button>
            </div>
          </div>
          {(config.hero.primaryButtonText || config.buttons.some((button) => button.enabled)) && <div className="royal-room-extra-actions">
            {config.hero.primaryButtonText && <Button variant="ghost" asChild className="royal-room-button"><a href={config.hero.primaryButtonHref}>{config.hero.primaryButtonText}<ArrowUpLeft /></a></Button>}
            {config.buttons.filter((button) => button.enabled).map((button) => <Button variant="ghost" asChild className="royal-room-button" key={button.id}><a href={button.href}>{button.title}<ArrowUpLeft /></a></Button>)}
          </div>}
        </section>
        <SitePromoBanners config={config} placement="below-player" />

        <section className="royal-room-sections" aria-labelledby="royal-room-sections-title">
          <div className="royal-room-section-heading">
            <div><h2 id="royal-room-sections-title">الأقسام والروابط المباشرة</h2></div>
            
          </div>
          <div className="royal-room-grid">
            {sectionCards.map(({ section: s, image, href }) => {
              const Icon = icons[s.icon] ?? icons[s.id] ?? Crown;
              return (
                <div className="royal-room-section" key={s.id} style={s.accentColor ? { borderColor: s.accentColor } : undefined}>
                  <Button variant="ghost" className="royal-room-section-main" aria-label={`عرض ${s.title}`} onClick={() => openInStage(href, s.title)}>
                    <span className="royal-room-section-icon">{image ? <img src={image} alt="" loading="lazy" /> : <Icon />}</span>
                    <span className="royal-room-section-copy"><strong>{s.title}</strong></span>
                  </Button>
                  <div className="royal-room-section-actions">
                    <Button variant="ghost" className="royal-room-section-play" aria-label={`تشغيل ${s.title} هنا`} onClick={() => openInStage(href, s.title)}><Play fill="currentColor" /> تشغيل هنا</Button>
                    <Button variant="ghost" size="icon-sm" asChild><a href={href} target="_blank" rel="noreferrer" aria-label={`فتح ${s.title} في صفحته`}><ArrowUpLeft /></a></Button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="royal-room-share" id="room-share" aria-label="رابط المشاركة">
          <img className="royal-room-cover" src={roomCover.url} alt="غرفة البث" loading="lazy" />
          <h2><Link2 /> رابط المشاركة</h2>
          <div className="royal-room-share-row">
            <input readOnly value="https://almoghani.net/" dir="ltr" aria-label="رابط الصفحة" />
            <Button variant="ghost" size="icon" title="نسخ الرابط" aria-label={shareState === "copied" ? "تم النسخ" : "نسخ الرابط"} onClick={() => void copyRoomLink()}>{shareState === "copied" ? <Check /> : <Copy />}</Button>
            <Button variant="ghost" size="icon" title="مشاركة" aria-label="مشاركة" onClick={() => void shareRoom()}><Share2 /></Button>
          </div>
          {shareState === "error" && <p role="status">تعذّر تنفيذ العملية، حاول مرة أخرى.</p>}
          {shareState === "copied" && <p role="status">تم النسخ</p>}
        </section>

        <section className="royal-room-contact" id="room-contact" aria-labelledby="room-contact-title">
          <h2 id="room-contact-title">تواصل معنا</h2>
          <div className="royal-room-contact-grid">
            <a href={`mailto:${site?.contacts.email ?? "ahmed@almoghani.net"}`}><Mail /><span>البريد الإلكتروني</span><strong dir="ltr">{site?.contacts.email ?? "ahmed@almoghani.net"}</strong></a>
            <a href={`tel:${site?.contacts.whatsapp ?? "0557073007"}`}><Phone /><span>رقم الجوال</span><strong dir="ltr">{site?.contacts.whatsapp ?? "0557073007"}</strong></a>
            <a href={`https://wa.me/${(site?.contacts.whatsapp ?? "0557073007").replace(/^0/, "966").replace(/[^0-9]/g, "")}`} target="_blank" rel="noreferrer"><MessageCircle /><span>واتساب</span><strong>مراسلة سريعة</strong></a>
          </div>
          <form onSubmit={(event) => {
            event.preventDefault();
            const form = event.currentTarget;
            const fields = new FormData(form);
            setContactBusy(true); setContactStatus("");
            void submitContact({ data: { name: String(fields.get("name")), email: String(fields.get("email")), message: String(fields.get("message")), website: String(fields.get("website") ?? "") } })
              .then(() => { form.reset(); setContactStatus("تم إرسال رسالتك."); })
              .catch((error: unknown) => setContactStatus(error instanceof Error ? error.message : "تعذّر الإرسال، حاول مرة أخرى."))
              .finally(() => setContactBusy(false));
          }}>
            <div className="royal-room-contact-fields">
              <label>الاسم<input name="name" required minLength={2} maxLength={80} autoComplete="name" /></label>
              <label>بريدك الإلكتروني<input name="email" type="email" required maxLength={120} autoComplete="email" dir="ltr" /></label>
            </div>
            <label>ملاحظتك أو طلبك<textarea name="message" required minLength={3} maxLength={4000} rows={3} /></label>
            <input hidden name="website" tabIndex={-1} autoComplete="off" />
            <Button type="submit" disabled={contactBusy} className="royal-room-button royal-room-button-accent"><Send />{contactBusy ? "جارٍ الإرسال…" : "إرسال الرسالة"}</Button>
            {contactStatus && <p role="status">{contactStatus}</p>}
          </form>
        </section>
        <footer className="royal-room-footer">
          <div><strong dir="ltr">{brandName} LIVE</strong><i>•</i><a href="https://almoghani.net">almoghani.net</a></div>
          <nav aria-label="روابط التذييل"><Link to="/contact">التواصل</Link><Link to="/links">الروابط</Link><Link to="/chat">الدردشة</Link><Link to="/bth-dashboard">لوحة البث</Link><Link to="/portal">الأقسام</Link></nav>
          <small>© {new Date().getFullYear()} {config.brand}</small>
        </footer>
      </main>

    </div>
  );
}
