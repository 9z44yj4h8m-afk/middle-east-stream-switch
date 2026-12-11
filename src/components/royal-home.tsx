import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { submitAiContact } from "@/lib/ai-workspace.functions";
import roomCover from "@/assets/room-cover.avif.asset.json";
import {
  Clock,
  CirclePlay,
  Languages,
  Square,
  Volume2,
  VolumeX,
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
import { SiteLiveTicker, SitePromoBanners } from "@/components/site-live-chrome";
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
import "./royal.css";
import "./royal-red.css";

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
  const [english, setEnglish] = useState(false);
  const [muted, setMuted] = useState(true);
  const [seconds, setSeconds] = useState(0);
  const elapsed = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
  const t = (ar: string, en: string) => english ? en : ar;
  useEffect(() => {
    setSeconds(0);
    if (!playing) return;
    const timer = window.setInterval(() => setSeconds(value => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [playing, activeSection?.href]);
  const minimizePlayer = async () => {
    const video = stageRef.current?.querySelector("video");
    if (video && !stageMinimized && document.pictureInPictureEnabled) {
      try { await video.requestPictureInPicture(); return; } catch { /* Inline fallback for unsupported sources. */ }
    }
    if (document.pictureInPictureElement) {
      try { await document.exitPictureInPicture(); } catch { /* Keep inline controls available. */ }
    }
    setStageMinimized(value => !value);
  };
  const toggleMute = () => {
    const next = !muted;
    const video = stageRef.current?.querySelector("video");
    if (video) video.muted = next;
    const frame = stageRef.current?.querySelector("iframe");
    try {
      const inner = frame?.contentDocument?.querySelector("video");
      if (inner) inner.muted = next;
      const controls = frame?.contentDocument?.querySelector<HTMLButtonElement>(`button[aria-label="${next ? "كتم الصوت" : "تشغيل الصوت"}"]`);
      controls?.click();
    } catch { /* Cross-origin players retain their own audio controls. */ }
    setMuted(next);
  };
  const channel = catalog.find((c) => c.id === config.fallback.channelId);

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
    <div className="royal-red-home app-body" data-accent="rose" data-design="neon" dir={english ? "ltr" : "rtl"}>
      <SiteLiveTicker config={config} position="above-header" />
      <SitePromoBanners config={config} placement="top" />
      <header className="app-header"><div className="header-inner">
        <Link className="brand" to="/" aria-label="الرئيسية — ALMOGHANI LIVE">
          <span className="brand-logo">{resolveRouteBrand(config, "/").royalHomeLogo ? <img src={resolveRouteBrand(config, "/").royalHomeLogo} alt="" /> : brandInitial}</span>
          <span className="brand-text"><span className="brand-title" dir="ltr">{brandName} LIVE</span><span className="brand-sub">{t("غرفة البث الشخصي", "Personal broadcast room")}</span></span>
        </Link>
        <div className="head-actions">
          <span className="status-capsule" data-state={playing ? "live" : "ready"} role="status"><span className="status-dot" />{playing ? t("قيد العرض", "Playing") : t("جاهز", "Ready")}</span>
          <Button variant="ghost" className="action-ghost" aria-label="تبديل اللغة" title="تبديل اللغة" onClick={() => setEnglish(v => !v)}><Languages /><span dir="ltr">{english ? "AR" : "EN"}</span></Button>
          <Button variant="ghost" asChild className="action-ghost"><Link to="/admin"><Settings2 />{t("لوحة الإدارة", "Admin panel")}</Link></Button>
        </div>
      </div></header>
      <SiteLiveTicker config={config} position="below-header" />
      <main className="wrap" id="top">
        <section className="page-hero" aria-label="مقدمة الغرفة">
          <p className="page-hero-eyebrow" dir="ltr">{brandName} LIVE</p>
          <h1 className="page-hero-title">{config.heading === defaultRoyalConfig.heading ? t("البث الشخصي ومشاركة الشاشة", "Personal broadcast & screen sharing") : config.heading}</h1>
          <p className="page-hero-desc">{config.description === defaultRoyalConfig.description ? t("مساحة بث خاصة، مباشرة وبسهولة.", "Your own broadcast space, live and simple.") : config.description}</p>
        </section>
        <SitePromoBanners config={config} placement="below-hero" />
        <section className="panel player-box" aria-label="مشغل البث" id="playerBox">
          <div className="player-meta">
            <span className="meta-chip" data-state={playing ? "live" : "ready"} role="status"><span className="meta-dot" />{playing ? t("قيد العرض", "Playing") : t("جاهز", "Ready")}</span>
            <span className="meta-chip meta-chip--timer"><Clock /><span dir="ltr">{elapsed}</span></span>
            <span className="meta-spacer" />
            <Button variant="ghost" className="meta-icon" title="فتح البث في مشغل VLC" aria-label="فتح البث في مشغل VLC" disabled={!channel?.streamUrl || !!activeSection} onClick={() => { if (channel?.streamUrl) window.location.href = `vlc://${channel.streamUrl}`; }}><CirclePlay /></Button>
            <Button variant="ghost" className="meta-icon meta-icon--stop" title="إيقاف" aria-label="إيقاف المعاينة" disabled={!playing} onClick={() => setPlaying(false)}><Square /></Button>
          </div>
          <div ref={stageRef} className={`player ${stageMinimized ? "is-minimized" : ""}`}>
            {playing && (activeSection || !channel) ? <iframe key={playerKey} src={activeSection?.href ?? "/live"} title={activeSection?.title ?? "البث المباشر"} allow="autoplay; fullscreen; picture-in-picture; clipboard-write" allowFullScreen /> : playing && channel ? <div className="red-live-player"><LivePlayer key={playerKey} channel={channel} compact /></div> : <div className="placeholder"><div className="placeholder-inner">
              <Button variant="ghost" className="placeholder-icon" aria-label={`تشغيل ${activeSection?.title ?? channel?.name ?? "البث المباشر"}`} onClick={() => setPlaying(true)}><CirclePlay /></Button>
              <p className="placeholder-title" dir="ltr">{brandName} LIVE</p>
              <p className="placeholder-text">{t("ابدأ مشاركة الشاشة، أو اختر رابطاً من قسم «الأقسام والروابط المباشرة» ليُعرض هنا.", "Start screen sharing or choose a link from the sections below.")}</p>
            </div></div>}
          </div>
          <div className="player-controls">
            <div className="controls-main">
              <Button variant="ghost" className="action-primary controls-cta" asChild><Link to="/bth-dashboard"><Monitor />{t("بدء مشاركة الشاشة", "Start screen sharing")}</Link></Button>
              <Button variant="ghost" className="action-soft controls-cta" asChild><a href={activeSection?.href ?? "/bth"} target="_blank" rel="noreferrer"><ArrowUpLeft />{t("فتح البث في المتصفح", "Open in browser")}</a></Button>
            </div>
            <div className="controls-tools" role="group" aria-label="أدوات المشغل">
              <Button variant="ghost" className="tool-btn" aria-label={stageMinimized ? "إعادة العرض" : "تصغير الشاشة"} title="شاشة صغيرة عائمة" aria-pressed={stageMinimized} onClick={() => void minimizePlayer()}><Minimize2 /></Button>
              <Button variant="ghost" className="tool-btn" aria-label={muted ? "تشغيل الصوت" : "كتم الصوت"} title={muted ? "تشغيل الصوت" : "كتم الصوت"} aria-pressed={muted} disabled={!playing} onClick={toggleMute}>{muted ? <VolumeX /> : <Volume2 />}</Button>
              <Button variant="ghost" className="tool-btn" aria-label="ملء الشاشة" title="ملء الشاشة" onClick={() => void expandStage()}><Maximize2 /></Button>
              <Button variant="ghost" className="tool-btn" aria-label="تحديث" title="تحديث" onClick={refreshPlayer}><RefreshCw /></Button>
            </div>
          </div>
          {config.buttons.filter(b => b.enabled).length > 0 && <div className="player-controls">{config.buttons.filter(b => b.enabled).map(b => <Button key={b.id} variant="ghost" className="action-soft" asChild><a href={b.href}>{b.title}<ArrowUpLeft /></a></Button>)}</div>}
        </section>
        <SitePromoBanners config={config} placement="below-player" />
        <section className="room-links" aria-labelledby="linksTitle">
          <div className="section-head"><span className="section-dot" /><h2 className="section-title" id="linksTitle">{t("الأقسام والروابط المباشرة", "Sections & direct links")}</h2></div>
          <div className="link-grid">{sectionCards.map(({section:s,image,href}) => { const Icon=icons[s.icon] ?? icons[s.id] ?? Crown; return <article className="link-card" key={s.id}>
            <Button variant="ghost" className="link-open" aria-label={`عرض ${s.title}`} onClick={() => openInStage(href,s.title)}><span className="link-icon">{image ? <img src={image} alt="" loading="lazy" /> : <Icon />}</span><span className="link-title">{s.title}</span></Button>
            <Button variant="ghost" className="link-play-hint" aria-label={`تشغيل ${s.title} هنا`} onClick={() => openInStage(href,s.title)}>{t("تشغيل هنا", "Play here")}</Button>
            <Button variant="ghost" asChild className="link-ext"><a href={href} target="_blank" rel="noreferrer" title="فتح الرابط في نافذة جديدة" aria-label={`فتح ${s.title} في صفحته`}><ArrowUpLeft /></a></Button>
          </article>; })}</div>
        </section>
        <section className="panel share-box" id="shareBar" aria-label="رابط المشاركة">
          <div className="share-banner"><img src={roomCover.url} alt="بانر غرفة البث" loading="lazy" /></div>
          <h2 className="share-title"><Link2 />{t("رابط المشاركة", "Share link")}</h2>
          <div className="share-row"><input className="field" readOnly value="https://almoghani.net/" dir="ltr" aria-label="رابط الصفحة" />
            <Button variant="ghost" className="action-primary" id="copyBtn" title="نسخ الرابط" aria-label={shareState === "copied" ? "تم النسخ" : "نسخ الرابط"} onClick={() => void copyRoomLink()}>{shareState === "copied" ? <Check /> : <Copy />}</Button>
            <Button variant="ghost" className="action-soft" id="shareBtn" title="مشاركة" aria-label="مشاركة" onClick={() => void shareRoom()}><Share2 /></Button>
          </div>
          {shareState === "error" && <p role="status" className="hint">تعذّر تنفيذ العملية، حاول مرة أخرى.</p>}
          {shareState === "copied" && <p role="status" className="hint">تم النسخ</p>}
        </section>
        <section className="panel contact-box" id="contact" aria-labelledby="contactTitle">
          <div className="section-head"><span className="section-dot" /><h2 className="section-title" id="contactTitle">{t("تواصل معنا", "Contact us")}</h2></div>
          <div className="contact-grid">
            <a className="contact-card" href={`mailto:${site?.contacts.email ?? "ahmed@almoghani.net"}`}><span className="contact-icon"><Mail /></span><span className="contact-label">{t("البريد الإلكتروني", "Email")}</span><span className="contact-value" dir="ltr">{site?.contacts.email ?? "ahmed@almoghani.net"}</span></a>
            <a className="contact-card" href={`tel:${site?.contacts.whatsapp ?? "0557073007"}`}><span className="contact-icon"><Phone /></span><span className="contact-label">{t("رقم الجوال", "Phone")}</span><span className="contact-value" dir="ltr">{site?.contacts.whatsapp ?? "0557073007"}</span></a>
            <a className="contact-card contact-card--wa" href={`https://wa.me/${(site?.contacts.whatsapp ?? "0557073007").replace(/^0/, "966").replace(/[^0-9]/g, "")}`} target="_blank" rel="noreferrer"><span className="contact-icon"><MessageCircle /></span><span className="contact-label">{t("واتساب", "WhatsApp")}</span><span className="contact-value">{t("مراسلة سريعة", "Quick message")}</span></a>
          </div>
          <form className="contact-form" onSubmit={event => {
            event.preventDefault(); const form=event.currentTarget; const fields=new FormData(form); setContactBusy(true);setContactStatus("");
            void submitContact({data:{name:String(fields.get("name")),email:String(fields.get("email")),message:String(fields.get("message")),website:String(fields.get("website") ?? "")}}).then(() => {form.reset();setContactStatus("تم إرسال رسالتك.");}).catch((error:unknown) => setContactStatus(error instanceof Error ? error.message : "تعذّر الإرسال، حاول مرة أخرى.")).finally(() => setContactBusy(false));
          }}>
            <div className="contact-fields">
              <label className="contact-field"><span className="form-label">{t("الاسم", "Name")}</span><input className="field" name="name" required minLength={2} maxLength={80} autoComplete="name" /></label>
              <label className="contact-field"><span className="form-label">{t("بريدك الإلكتروني", "Your email")}</span><input className="field" name="email" type="email" required maxLength={120} autoComplete="email" dir="ltr" /></label>
            </div>
            <label className="contact-field"><span className="form-label">{t("ملاحظتك أو طلبك", "Your message")}</span><textarea className="field" name="message" required minLength={3} maxLength={4000} rows={3} /></label>
            <input hidden name="website" tabIndex={-1} autoComplete="off" />
            <Button type="submit" variant="ghost" disabled={contactBusy} className="action-primary block-submit"><Send />{contactBusy ? t("جارٍ الإرسال…", "Sending…") : t("إرسال الرسالة", "Send message")}</Button>
            {contactStatus && <p className="contact-status" role="status">{contactStatus}</p>}
          </form>
        </section>
        <section className="info-grid" aria-label="حالة الغرفة"><div className="panel info-card"><span className="info-label">{t("حالة البث", "Playback status")}</span><strong className="info-value">{playing ? t("قيد العرض", "Playing") : t("جاهز للبث", "Ready")}</strong></div><div className="panel info-card"><span className="info-label">{t("مدة العرض", "Playback duration")}</span><strong className="info-value info-value--mono" dir="ltr">{playing ? elapsed : "—"}</strong></div></section>
      </main>
      <footer className="app-footer"><div className="footer-inner"><p className="footer-line" dir="ltr">{brandName} LIVE</p><nav className="footer-links" aria-label="روابط التذييل"><a href="#top">{t("المشغل", "Player")}</a><a href="#shareBar">{t("رابط المشاركة", "Share link")}</a><a href="#contact">{t("تواصل معنا", "Contact")}</a><Link to="/portal">{t("الأقسام", "Sections")}</Link><Link to="/chat">{t("الدردشة", "Chat")}</Link></nav><p className="footer-copy">© 2026 {brandName} LIVE — {t("جميع الحقوق محفوظة.", "All rights reserved.")}</p></div></footer>
    </div>
  );
}
