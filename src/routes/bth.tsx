import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  ArrowUpLeft,
  Check,
  Code2,
  Copy,
  Eye,
  Link2,
  LayoutDashboard,
  Maximize2,
  MessageCircle,
  Minimize2,
  MonitorPlay,
  Play,
  Radio,
  RefreshCw,
  Share2,
  ShieldCheck,
  X,
} from "lucide-react";
import { BthPlayer, type BthPlaybackState, type BthPlayerHandle } from "@/components/bth-player";
import { SiteLiveTicker, SitePromoBanners, royalBroadcastStageStyle } from "@/components/site-live-chrome";
import { useMember } from "@/components/member-provider";
import { royalThemeStyle } from "@/components/royal-home";
import { Button } from "@/components/ui/button";
import { resolveRouteBrand, royalLogoShapeRadius } from "@/lib/royal-config";
import { royalConfigQuery } from "@/lib/royal-config-query";
import {
  BTH_PROVIDERS,
  formatBthViewerCount,
  getBthEmbedCode,
  getBthEmbedUrl,
  getBthShareUrl,
  normalizeBthPublicBroadcast,
  parseBthStream,
  type BthProviderChip,
} from "@/lib/bth-stream";
import { checkBthOwner, saveBthPublicBroadcast } from "@/lib/bth-broadcast.functions";
import { BTH_APP_NAME_SETTING_KEY, normalizeBthAppName } from "@/lib/bth-app-name";
import {
  BTH_LABELS_SETTING_KEY,
  DEFAULT_BTH_BUTTON_LABELS,
  normalizeBthButtonLabels,
  type BthButtonLabels,
} from "@/lib/bth-labels";
import {
  getBthLiveViewerCount,
  getBthSession,
  setBthAudienceLive,
  setBthMinimized,
  setBthPageMounted,
  setBthPublicState,
  setBthStream,
  stopBthSessionBroadcaster,
  stopBthSessionLocalMedia,
  useBthSession,
} from "@/lib/bth-session";
import { BTH_NOTIFY_CHANNEL, notifyBthPublicRefresh, startBthViewer } from "@/lib/bth-webrtc";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/bth")({
  staticData: { sitemap: true },
  loader: ({ context }) => context.queryClient.ensureQueryData(royalConfigQuery),
  head: () => ({
    meta: [
      { title: "بث المغني الشخصي — ALMOGHANI LIVE" },
      { name: "description", content: "شاشة بث المغني المباشر والشخصي داخل موقع المغني." },
      { property: "og:title", content: "بث المغني الشخصي — ALMOGHANI LIVE" },
      { property: "og:description", content: "شاشة بث المغني المباشر والشخصي داخل موقع المغني." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://almoghani.net/bth" }],
  }),
  component: BroadcastPage,
});

const BthAiChatLazy = lazy(() =>
  import("@/components/bth-ai-chat").then((m) => ({ default: m.BthAiChat })),
);

const STATUS_COPY: Record<BthPlaybackState, { ar: string; code: string }> = {
  idle: { ar: "جاهز", code: "IDLE" },
  preview: { ar: "معاينة", code: "PRE" },
  loading: { ar: "اتصال", code: "SYNC" },
  live: { ar: "مباشر", code: "LIVE" },
  error: { ar: "متوقف", code: "ERR" },
};

function BroadcastPage() {
  const { data: platform } = useSuspenseQuery(royalConfigQuery);
  const queryClient = useQueryClient();
  const playerRef = useRef<BthPlayerHandle>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const viewerRef = useRef<{ stop: () => void } | null>(null);

  const checkOwnerFn = useServerFn(checkBthOwner);
  const saveBroadcastFn = useServerFn(saveBthPublicBroadcast);
  const { user } = useMember();
  const session = useBthSession();
  const { stream, localMedia, captureSource, audienceLive, publicState, minimized } = session;
  const viewerCount = getBthLiveViewerCount(session);

  const [input, setInput] = useState("");
  const [selectedProvider, setSelectedProvider] = useState<BthProviderChip["id"]>("youtube");
  const [remoteMedia, setRemoteMedia] = useState<MediaStream | null>(null);
  const [playbackState, setPlaybackState] = useState<BthPlaybackState>("idle");
  const [muted, setMuted] = useState(() => platform.broadcastScreen.defaultMuted);
  const [refreshKey, setRefreshKey] = useState(0);
  const [error, setError] = useState("");
  const [studioError, setStudioError] = useState("");
  const [statusNotice, setStatusNotice] = useState("");
  const [shareUrl, setShareUrl] = useState("https://almoghani.net/bth");
  const [embedUrl, setEmbedUrl] = useState("https://almoghani.net/bth-embed");
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedEmbed, setCopiedEmbed] = useState<"url" | "code" | null>(null);
  const [buttonLabels, setButtonLabels] = useState<BthButtonLabels>({ ...DEFAULT_BTH_BUTTON_LABELS });
  const [chatReady, setChatReady] = useState(false);

  useEffect(() => setChatReady(true), []);

  const aiAuthHint: ReactNode = user
    ? null
    : (
        <p className="bth-ai-auth-hint">
          <Link to="/auth" className="bth-ai-auth-link">
            سجّل الدخول
          </Link>
          <span>لإرسال أسئلتك والحصول على ردود فورية من المغني الذكي.</span>
        </p>
      );

  const activeChip = BTH_PROVIDERS.find((p) => p.id === selectedProvider) ?? BTH_PROVIDERS[0];
  const statusChip = STATUS_COPY[playbackState];

  const stopViewer = useCallback(() => {
    viewerRef.current?.stop();
    viewerRef.current = null;
    setRemoteMedia(null);
  }, []);

  const loadButtonLabels = useCallback(async () => {
    const { data } = await supabase.from("site_settings").select("value").eq("key", BTH_LABELS_SETTING_KEY).maybeSingle();
    setButtonLabels(normalizeBthButtonLabels(data?.value));
  }, []);

  // iOS keeps the home-screen label from this meta tag, so installed apps follow the owner's name too.
  const loadAppName = useCallback(async () => {
    const { data } = await supabase
      .from("site_settings")
      .select("value")
      .eq("key", BTH_APP_NAME_SETTING_KEY)
      .maybeSingle();
    const bthOverride = data?.value ? normalizeBthAppName(data.value) : null;
    const resolved = resolveRouteBrand(platform, "/bth", { bthOverride });
    const meta = document.querySelector('meta[name="apple-mobile-web-app-title"]');
    if (meta) meta.setAttribute("content", resolved.shortName);
  }, [platform]);

  const loadPublicBroadcast = useCallback(async () => {
    const current = getBthSession();
    if (current.audienceLive || current.localMedia) return;
    const { data } = await supabase.from("site_settings").select("value").eq("key", "bth_public_stream").maybeSingle();
    const normalized = normalizeBthPublicBroadcast(data?.value);
    setBthPublicState(normalized);
    stopViewer();
    if (!normalized || !normalized.active) return;
    if (normalized.mode === "link") {
      const host = typeof window === "undefined" ? "almoghani.net" : window.location.hostname;
      const parsed = parseBthStream(normalized.sourceUrl, host, true);
      if (parsed.ok) {
        setMuted(parsed.stream.kind === "embed");
        setBthStream(parsed.stream);
        setRefreshKey((k) => k + 1);
      }
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        if (sessionData.session) {
          const check = await checkOwnerFn();
          if (check.isAdmin) setBthAudienceLive(true);
        }
      } catch {
        /* visitor stays in viewer mode */
      }
      return;
    }
    setBthStream(null);
    setMuted(false);
    setPlaybackState("loading");
    viewerRef.current = startBthViewer(normalized.sessionId, {
      onStream: (media) => {
        setError("");
        setRemoteMedia(media);
      },
      onEnded: () => {
        setRemoteMedia(null);
        setBthPublicState({ active: false, updatedAt: new Date().toISOString() });
        setPlaybackState("idle");
        setStatusNotice("انتهى البث المباشر من المذيع.");
      },
      onError: (msg) => {
        setRemoteMedia(null);
        setError(msg);
        setPlaybackState("error");
      },
    });
  }, [checkOwnerFn, stopViewer]);

  useEffect(() => {
    setShareUrl(getBthShareUrl(window.location.origin, window.location.hostname));
    setEmbedUrl(getBthEmbedUrl(window.location.origin, window.location.hostname));
    setBthPageMounted(true);
    void loadPublicBroadcast();
    void loadButtonLabels();
    void loadAppName();
    const ch = supabase
      .channel(BTH_NOTIFY_CHANNEL, { config: { broadcast: { self: false } } })
      .on("broadcast", { event: "public-refresh" }, () => {
        void queryClient.invalidateQueries({ queryKey: royalConfigQuery.queryKey });
        void loadPublicBroadcast();
        void loadButtonLabels();
        void loadAppName();
      })
      .subscribe();
    return () => {
      void supabase.removeChannel(ch);
      stopViewer();
      setBthPageMounted(false);
    };
  }, [loadButtonLabels, loadAppName, loadPublicBroadcast, queryClient, stopViewer]);

  const copyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const el = document.createElement("textarea");
      el.value = text;
      el.style.position = "fixed";
      el.style.opacity = "0";
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      document.body.removeChild(el);
    }
  };

  const handleCopyShareLink = async () => {
    await copyText(shareUrl);
    setCopiedLink(true);
    setStatusNotice("تم نسخ رابط البث — أرسله لأصدقائك للمشاهدة مباشرة.");
    window.setTimeout(() => setCopiedLink(false), 2400);
  };

  const handleCopyEmbedUrl = async () => {
    await copyText(embedUrl);
    setCopiedEmbed("url");
    setStatusNotice("تم نسخ رابط التضمين — يمكنك وضعه داخل أي صفحة أو موقع.");
    window.setTimeout(() => setCopiedEmbed(null), 2400);
  };

  const handleCopyEmbedCode = async () => {
    await copyText(getBthEmbedCode(embedUrl));
    setCopiedEmbed("code");
    setStatusNotice("تم نسخ كود التضمين — الصقه مباشرة في صفحتك لعرض شاشة البث.");
    window.setTimeout(() => setCopiedEmbed(null), 2400);
  };

  const handleShareLink = async () => {
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: "بث المغني المباشر — ALMOGHANI LIVE",
          text: "شاهد البث المباشر الآن على المغني لايف",
          url: shareUrl,
        });
        return;
      } catch (e) {
        if (e instanceof Error && e.name === "AbortError") return;
      }
    }
    await handleCopyShareLink();
  };

  const startStream = (rawUrl: string, nextMuted: boolean) => {
    stopViewer();
    stopBthSessionLocalMedia();
    setBthAudienceLive(false);
    setStatusNotice("");
    const host = typeof window === "undefined" ? "almoghani.net" : window.location.hostname;
    const parsed = parseBthStream(rawUrl, host, nextMuted);
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }
    setError("");
    setBthStream(parsed.stream);
    if (parsed.stream.provider !== "direct") setSelectedProvider(parsed.stream.provider);
    setRefreshKey((k) => k + 1);
  };

  const handleStopAudience = async () => {
    try {
      stopBthSessionBroadcaster();
      const res = await saveBroadcastFn({ data: { action: "stop" } });
      setBthPublicState(res.state);
      await notifyBthPublicRefresh();
      setStatusNotice("تم إنهاء البث للجمهور.");
    } catch (e) {
      setStudioError(e instanceof Error ? e.message : "تعذر إنهاء البث.");
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMuted(true);
    startStream(input, true);
  };

  const handleToggleMute = () => {
    const nextMuted = !muted;
    handleMutedChange(nextMuted);
  };

  const handleMutedChange = (nextMuted: boolean) => {
    setMuted(nextMuted);
    if (stream && stream.kind === "embed" && !stream.canJsMute) {
      startStream(stream.sourceUrl, nextMuted);
    }
  };

  const handleRefresh = () => {
    if (localMedia) {
      setRefreshKey((k) => k + 1);
      return;
    }
    if (!stream) {
      if (input.trim()) {
        startStream(input, muted);
      } else {
        void loadPublicBroadcast();
      }
      return;
    }
    setError("");
    setRefreshKey((k) => k + 1);
  };

  const handleClear = () => {
    if (audienceLive) void handleStopAudience();
    stopViewer();
    stopBthSessionLocalMedia();
    setInput("");
    setBthStream(null);
    setError("");
    setStudioError("");
    setStatusNotice("");
    setMuted(true);
    setPlaybackState("idle");
  };

  const activeMediaStream = localMedia ?? remoteMedia;
  const isLocalPreview = Boolean(localMedia);
  const isPublicLive = audienceLive || Boolean(publicState?.active);
  const activeMediaLabel = localMedia
    ? captureSource === "camera"
      ? "الكاميرا الخلفية"
      : "الشاشة"
    : publicState?.active
      ? publicState.label
      : "بث مباشر";

  const broadcastHeading = audienceLive
    ? "البث مباشر للجمهور الآن"
    : localMedia
      ? captureSource === "camera"
        ? "معاينة الكاميرا الخلفية — خاص بك"
        : "معاينة الشاشة — خاص بك"
      : remoteMedia && publicState?.active
        ? publicState.label
        : stream
          ? `بث ${stream.label}`
          : null;

  const broadcastSubtitle = audienceLive
    ? `البث مستمر حتى عند التنقل داخل الموقع · ${formatBthViewerCount(viewerCount)}`
    : localMedia
      ? "معاينة خاصة قبل الظهور للجمهور"
      : stream
        ? playbackState === "error"
          ? "تعذر تشغيل الرابط الحالي؛ أعد المحاولة أو استبدل الرابط"
          : publicState?.active && publicState.mode === "link"
            ? `البث الرئيسي النشط للجمهور · ${formatBthViewerCount(viewerCount)}`
            : "رابط نشط لهذه الجلسة فقط"
        : "ALMOGHANI LIVE";
  const bthLogo = resolveRouteBrand(platform, "/bth").headerLogo;
  const bthLogoRadius = royalLogoShapeRadius(platform.logoShape);
  const bthStageStyle = royalBroadcastStageStyle(platform.broadcastScreen, { minimized });

  return (
    <div className="bth-studio bth-studio-royal" style={royalThemeStyle(platform)} dir="rtl">
      <SiteLiveTicker config={platform} position="above-header" />
      <SitePromoBanners config={platform} placement="top" />
      <header
        className={`bth-topbar ${platform.header.sticky ? "sticky top-0 z-40" : ""}`}
        style={platform.header.transparent ? { background: "color-mix(in srgb, var(--royal-bg) 72%, transparent)", backdropFilter: "blur(12px)" } : undefined}
      >
        <div className="bth-topbar-inner">
          <div className="bth-brand">
            <div className="bth-brand-mark" aria-hidden="true">
              <span className="bth-brand-wave" />
              {bthLogo ? (
                <img
                  src={bthLogo}
                  alt=""
                  style={{
                    width: `${Math.min(44, Math.max(24, platform.logoSize))}px`,
                    height: `${Math.min(44, Math.max(24, platform.logoSize))}px`,
                    borderRadius: bthLogoRadius,
                    objectFit: platform.logoShape === "free" ? "contain" : "cover",
                  }}
                />
              ) : (
                <Radio className="h-4 w-4" />
              )}
            </div>
            <div className="bth-brand-text">
              <div className="bth-wordmark" dir="ltr">
                <span>{platform.header.text || "ALMOGHANI"}</span>
                <strong>LIVE</strong>
              </div>
              <span className="bth-brand-sub">البث الشخصي</span>
            </div>
            <span className="bth-status-chip" data-state={playbackState} role="status" aria-live="polite">
              <span className="bth-status-dot" aria-hidden="true" />
              <span>{statusChip.ar}</span>
              <small dir="ltr">{statusChip.code}</small>
            </span>
            <span className="bth-viewer-chip" data-live={isPublicLive ? "true" : "false"} aria-live="polite" title="عدد المشاهدين الآن">
              <Eye className="h-3.5 w-3.5" />
              <span>{formatBthViewerCount(viewerCount)}</span>
            </span>
          </div>

          <nav className="bth-shortcuts" aria-label="اختصارات البث">
            <Link to="/" className="bth-shortcut-btn bth-shortcut-silver">
              <MonitorPlay className="h-3.5 w-3.5" />
              <span>{buttonLabels.previewSite}</span>
            </Link>
            <Link to="/bth-dashboard" className="bth-shortcut-btn bth-shortcut-silver">
              <LayoutDashboard className="h-3.5 w-3.5" />
              <span>{buttonLabels.broadcastPanel}</span>
            </Link>
            <Link to="/bth-dashboard" className="bth-shortcut-btn bth-shortcut-gold">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>{buttonLabels.controlPanel}</span>
            </Link>
          </nav>
        </div>
      </header>
      <SiteLiveTicker config={platform} position="below-header" />

      <main className="bth-main">
        <BthPlayer
          ref={playerRef}
          stream={stream}
          mediaStream={activeMediaStream}
          screenSharing={Boolean(localMedia) ? captureSource === "screen" : Boolean(remoteMedia && publicState?.active && publicState.mode === "webrtc" && publicState.source === "screen")}
          mediaLabel={activeMediaLabel}
          isLocalPreview={isLocalPreview}
          isAudienceLive={isPublicLive}
          viewerCount={viewerCount}
          minimized={minimized}
          onMinimizedChange={setBthMinimized}
          refreshKey={refreshKey}
          muted={muted}
          onToggleMute={handleToggleMute}
          onMutedChange={handleMutedChange}
          onRefresh={handleRefresh}
          onStateChange={setPlaybackState}
          stageStyle={bthStageStyle}
          showFrame={platform.broadcastScreen.showFrame}
        />

        <SitePromoBanners config={platform} placement="below-player" />

        {platform.broadcastScreen.showVisitorControls && (
        <section className="bth-controls-panel" aria-label="أزرار التحكم بالبث">
          <div className="bth-action-grid">
            <Button type="button" className="bth-action-btn bth-action-silver" onClick={handleRefresh}>
              <RefreshCw className="h-4 w-4" />
              <span>{buttonLabels.refreshStream}</span>
            </Button>
            <Button type="button" className="bth-action-btn bth-action-silver" onClick={() => playerRef.current?.toggleMinimize()}>
              {minimized ? <Maximize2 className="h-4 w-4" /> : <Minimize2 className="h-4 w-4" />}
              <span>{minimized ? buttonLabels.maximizeScreen : buttonLabels.minimizeScreen}</span>
            </Button>
          </div>

          <div className="bth-share-bar bth-main-share-bar" aria-label="رابط مشاركة البث للأصدقاء">
            <div className="bth-share-link-box">
              <span className="bth-share-label">رابط البث للأصدقاء</span>
              <input
                type="text"
                readOnly
                dir="ltr"
                value={shareUrl}
                aria-label="رابط البث المباشر"
                onFocus={(e) => e.currentTarget.select()}
                className="bth-share-input"
              />
            </div>
            <div className="bth-share-actions">
              <button
                type="button"
                className="bth-share-btn bth-share-copy"
                data-copied={copiedLink ? "true" : "false"}
                onClick={() => void handleCopyShareLink()}
              >
                {copiedLink ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                <span>{copiedLink ? "تم النسخ" : buttonLabels.copyLink}</span>
              </button>
              <button type="button" className="bth-share-btn" onClick={() => void handleShareLink()}>
                <Share2 className="h-4 w-4" />
                <span>{buttonLabels.shareLink}</span>
              </button>
            </div>
            {platform.bthSiteButtons.length > 0 && (
              <nav className="bth-site-links" aria-label="أزرار مواقعك وروابطك">
                {platform.bthSiteButtons.map((button) => button.title && button.href ? (
                  button.href.startsWith("https://") ? (
                    <a key={button.id} href={button.href} target="_blank" rel="noopener noreferrer" className="bth-share-btn bth-site-link">
                      <Link2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{button.title}</span>
                      <ArrowUpLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                    </a>
                  ) : <Link key={button.id} to={String(button.href)} className="bth-share-btn bth-site-link">
                    <Link2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{button.title}</span>
                    <ArrowUpLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </Link>
                ) : <button key={button.id} type="button" disabled className="bth-share-btn bth-site-link">{button.title || "زر جديد"}</button>)}
              </nav>
            )}
          </div>

          <div className="bth-share-bar" aria-label="رابط تضمين البث">
            <div className="bth-share-link-box">
              <span className="bth-share-label">رابط التضمين (للمواقع الأخرى)</span>
              <input
                type="text"
                readOnly
                dir="ltr"
                value={embedUrl}
                aria-label="رابط تضمين البث"
                onFocus={(e) => e.currentTarget.select()}
                className="bth-share-input"
              />
            </div>
            <div className="bth-share-actions">
              <button
                type="button"
                className="bth-share-btn bth-share-copy"
                data-copied={copiedEmbed === "url" ? "true" : "false"}
                onClick={() => void handleCopyEmbedUrl()}
              >
                {copiedEmbed === "url" ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                <span>{copiedEmbed === "url" ? "تم النسخ" : "نسخ الرابط"}</span>
              </button>
              <button
                type="button"
                className="bth-share-btn"
                data-copied={copiedEmbed === "code" ? "true" : "false"}
                onClick={() => void handleCopyEmbedCode()}
              >
                {copiedEmbed === "code" ? <Check className="h-4 w-4" /> : <Code2 className="h-4 w-4" />}
                <span>{copiedEmbed === "code" ? "تم نسخ الكود" : "كود التضمين"}</span>
              </button>
            </div>
          </div>

          {statusNotice && (
            <p role="status" className="bth-studio-notice">
              {statusNotice}
            </p>
          )}

          {studioError && (
            <p role="alert" className="bth-form-error">
              {studioError}
            </p>
          )}

        </section>
        )}

        <section className="bth-info-bar" aria-label="حالة البث الحالي">
          <div className="bth-info-copy">
            <Button asChild className="bth-shortcut-btn bth-shortcut-gold whitespace-normal h-auto text-center">
              <Link to="/ai">
                <MessageCircle className="h-4 w-4" />
                <span>دردش مع الذكاء الاصطناعي</span>
              </Link>
            </Button>
            {broadcastHeading && <h1>{broadcastHeading}</h1>}
            <p>{broadcastSubtitle}</p>
          </div>
          <div className="bth-info-actions">
            {(stream || localMedia || audienceLive) && (
              <button type="button" className="bth-ghost-btn" onClick={handleClear}>
                <X className="h-4 w-4" />
                <span>إيقاف</span>
              </button>
            )}

          </div>
        </section>

        <form onSubmit={handleSubmit} className="bth-source-panel" noValidate>
          <div className="bth-source-head">
            <label htmlFor="bth-stream-link" className="bth-source-label">
              <Link2 className="h-4 w-4" />
              <span>رابط مصدر البث</span>
            </label>
            <span className="bth-source-hint">{activeChip?.hint}</span>
          </div>

          <div className="bth-provider-row" role="group" aria-label="المنصات المدعومة">
            {BTH_PROVIDERS.map((chip) => {
              const active = selectedProvider === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  className="bth-provider-chip"
                  data-active={active ? "true" : "false"}
                  aria-pressed={active}
                  onClick={() => {
                    setSelectedProvider(chip.id);
                    setError("");
                    inputRef.current?.focus();
                  }}
                >
                  {chip.name}
                </button>
              );
            })}
          </div>

          <div className="bth-input-row">
            <div className="bth-input-wrap">
              <input
                ref={inputRef}
                id="bth-stream-link"
                type="url"
                dir="ltr"
                inputMode="url"
                autoComplete="off"
                spellCheck={false}
                placeholder={activeChip?.placeholder ?? "https://kick.com/..."}
                value={input}
                aria-invalid={Boolean(error)}
                aria-describedby="bth-stream-help"
                onChange={(e) => {
                  setInput(e.target.value);
                  if (error) setError("");
                }}
                className="bth-url-input"
              />
              {input && (
                <button
                  type="button"
                  className="bth-clear-input"
                  aria-label="مسح الرابط"
                  onClick={() => {
                    setInput("");
                    setError("");
                    inputRef.current?.focus();
                  }}
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <button type="submit" className="bth-gold-btn bth-play-submit">
              <Play className="h-4 w-4 fill-current" />
              <span>{buttonLabels.playStream}</span>
            </button>
          </div>

          {error ? (
            <p id="bth-stream-help" role="alert" className="bth-form-error">
              {error}
            </p>
          ) : (
            <p id="bth-stream-help" className="bth-form-helper">
              يبدأ البث مكتوماً؛ شغّل الصوت من المشغل. لإدارة القنوات الرئيسية للزوار افتح لوحة التحكم.
            </p>
          )}
        </form>

        {chatReady && (
          <Suspense fallback={null}>
            <BthAiChatLazy userId={user?.id ?? "guest"} authHint={aiAuthHint} />
          </Suspense>
        )}
      </main>
    </div>
  );
}