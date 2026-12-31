import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Check, Code2, Copy, ExternalLink, Eye, LayoutDashboard, MonitorPlay, Radio, RefreshCw, ShieldCheck, Square } from "lucide-react";
import { AdminPasswordLogin } from "@/components/admin/password-login";
import { BthLogoEditor } from "@/components/bth-logo";
import { BthAppNameEditor } from "@/components/bth-app-name-editor";
import { BthLabelsEditor } from "@/components/bth-labels-editor";
import { BthSiteButtonsEditor } from "@/components/bth-site-buttons-editor";
import { BthBroadcastControls } from "@/components/bth-broadcast-controls";
import { useMember } from "@/components/member-provider";
import { supabase } from "@/integrations/supabase/client";
import { resolveRouteBrand } from "@/lib/royal-config";
import { royalConfigQuery } from "@/lib/royal-config-query";
import { saveBthPublicBroadcast } from "@/lib/bth-broadcast.functions";
import {
  BTH_APP_NAME_SETTING_KEY,
  DEFAULT_BTH_APP_NAME,
  normalizeBthAppName,
  type BthAppName,
} from "@/lib/bth-app-name";
import {
  BTH_LABELS_SETTING_KEY,
  DEFAULT_BTH_BUTTON_LABELS,
  normalizeBthButtonLabels,
  type BthButtonLabels,
} from "@/lib/bth-labels";
import { getBthSession, setBthAudienceLive, setBthMonitorMounted, setBthPublicState, setBthStream, stopBthSessionBroadcaster, useBthSession } from "@/lib/bth-session";
import { formatBthViewerCount, getBthSavedLink, getBthEmbedCode, getBthEmbedUrl, getBthOperationalStatus, getBthShareUrl, normalizeBthPublicBroadcast, type BthPublicBroadcast } from "@/lib/bth-stream";
import { BTH_NOTIFY_CHANNEL, notifyBthPublicRefresh } from "@/lib/bth-webrtc";

export const Route = createFileRoute("/bth-dashboard")({
  staticData: { sitemap: false },
  ssr: false,
  head: () => ({
    meta: [
      { title: "لوحة البث المباشر — ALMOGHANI LIVE" },
      { name: "description", content: "لوحة المالك لمراقبة حالة بث المغني وعدد المشاهدين الحقيقيين." },
      { property: "og:title", content: "لوحة البث المباشر — ALMOGHANI LIVE" },
      { property: "og:description", content: "مراقبة حالة البث والمشاهدين وفتح استوديو المغني." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: BthDashboardPage,
});

const STATUS_COPY = {
  offline: { title: "البث متوقف", code: "OFFLINE", detail: "لا يوجد بث منشور للجمهور حالياً." },
  waiting: { title: "بانتظار المذيع", code: "WAITING", detail: "البث منشور، لكن جهاز المذيع غير متصل الآن." },
  live: { title: "البث مباشر الآن", code: "LIVE", detail: "جهاز المذيع متصل والبث متاح للجمهور." },
  link: { title: "بث الرابط مفعّل", code: "LINK LIVE", detail: "رابط البث منشور للجمهور على صفحة المشاهدة." },
} as const;

function formatDate(value: string | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("ar-SA", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

function BthDashboardPage() {
  const { user, ready } = useMember();
  const { data: platform } = useQuery(royalConfigQuery);
  const session = useBthSession();
  const stopBroadcast = useServerFn(saveBthPublicBroadcast);
  const [checked, setChecked] = useState<{ userId: string; admin: boolean } | null>(null);
  const [publicState, setPublicState] = useState<BthPublicBroadcast | null>(null);
  const [buttonLabels, setButtonLabels] = useState<BthButtonLabels>({ ...DEFAULT_BTH_BUTTON_LABELS });
  const [appName, setAppName] = useState<BthAppName>({ ...DEFAULT_BTH_APP_NAME });
  const { presenceViewers, hostOnline } = session;
  const [loading, setLoading] = useState(true);
  const [stopping, setStopping] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copiedEmbed, setCopiedEmbed] = useState<"url" | "code" | null>(null);
  const [error, setError] = useState("");

  const verified = Boolean(user && checked?.userId === user.id && checked.admin);

  useEffect(() => {
    setChecked(null);
    if (!user) return;
    let active = true;
    void supabase.rpc("has_role", { _user_id: user.id, _role: "admin" }).then(({ data, error: roleError }) => {
      if (active) setChecked({ userId: user.id, admin: !roleError && data === true });
    });
    return () => { active = false; };
  }, [user]);

  const loadState = useCallback(async () => {
    setLoading(true);
    const { data, error: readError } = await supabase
      .from("site_settings")
      .select("key, value")
      .in("key", ["bth_public_stream", BTH_LABELS_SETTING_KEY, BTH_APP_NAME_SETTING_KEY]);
    if (readError) setError("تعذر تحديث حالة البث حالياً.");
    else {
      const streamRow = data?.find((row) => row.key === "bth_public_stream");
      const labelsRow = data?.find((row) => row.key === BTH_LABELS_SETTING_KEY);
      const appNameRow = data?.find((row) => row.key === BTH_APP_NAME_SETTING_KEY);
      setPublicState(normalizeBthPublicBroadcast(streamRow?.value));
      setButtonLabels(normalizeBthButtonLabels(labelsRow?.value));
      setAppName(normalizeBthAppName(appNameRow?.value));
      setError("");
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!verified) return;
    void loadState();
    setBthMonitorMounted(true);
    const channel = supabase
      .channel(BTH_NOTIFY_CHANNEL, { config: { broadcast: { self: false } } })
      .on("broadcast", { event: "public-refresh" }, () => { void loadState(); })
      .subscribe();
    return () => {
      setBthMonitorMounted(false);
      void supabase.removeChannel(channel);
    };
  }, [loadState, verified]);

  if (!ready || (user && checked?.userId !== user.id)) {
    return <div className="bth-studio bth-dashboard-loading" role="status">جارٍ التحقق من دخول المالك…</div>;
  }
  if (!user || !checked?.admin) {
    return <div className="bth-studio"><div className="bth-dashboard-login"><AdminPasswordLogin /></div></div>;
  }

  const status = getBthOperationalStatus(publicState, hostOnline || (session.audienceLive && publicState?.active === true));
  const copy = STATUS_COPY[status];
  const viewerCount = publicState?.active ? Math.max(presenceViewers, session.audienceLive ? session.peerCount : 0) : 0;
  const shareUrl = getBthShareUrl(window.location.origin, window.location.hostname);
  const embedUrl = getBthEmbedUrl(window.location.origin, window.location.hostname);
  const embedCode = getBthEmbedCode(embedUrl);
  const stateDate = publicState?.active ? publicState.startedAt : publicState?.updatedAt;
  const chipState = status === "live" ? "live" : status === "waiting" ? "loading" : status === "link" ? "preview" : "idle";

  async function copyTextSafe(text: string) {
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
  }

  async function copyLink() {
    await copyTextSafe(shareUrl);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2200);
  }

  async function copyEmbed(kind: "url" | "code") {
    await copyTextSafe(kind === "url" ? embedUrl : embedCode);
    setCopiedEmbed(kind);
    window.setTimeout(() => setCopiedEmbed(null), 2200);
  }

  async function stopPublicBroadcast() {
    setStopping(true);
    setError("");
    try {
      const result = await stopBroadcast({ data: { action: "stop" } });
      setPublicState(result.state);
      setBthPublicState(result.state);
      const current = getBthSession();
      if (current.stream && !current.localMedia) {
        // A stopped link must not keep playing in the owner's own preview.
        setBthStream(null);
        setBthAudienceLive(false);
      } else if (current.audienceLive) stopBthSessionBroadcaster();
      await notifyBthPublicRefresh();
    } catch {
      setError("تعذر إيقاف البث؛ حاول مرة أخرى.");
    } finally {
      setStopping(false);
    }
  }

  return (
    <div className="bth-studio bth-dashboard" dir="rtl">
      <header className="bth-topbar">
        <div className="bth-topbar-inner">
          <div className="bth-brand">
            <div className="bth-brand-mark" aria-hidden="true"><span className="bth-brand-wave" />{platform && resolveRouteBrand(platform, "/bth-dashboard").headerLogo ? <img src={resolveRouteBrand(platform, "/bth-dashboard").headerLogo} alt="" className="h-7 w-7 rounded object-contain" /> : <LayoutDashboard className="h-4 w-4" />}</div>
            <div className="bth-brand-text">
              <div className="bth-wordmark" dir="ltr"><span>ALMOGHANI</span><strong>LIVE</strong></div>
              <span className="bth-brand-sub">لوحة البث</span>
            </div>
            <span className="bth-status-chip" data-state={chipState} role="status"><span className="bth-status-dot" />{copy.title}</span>
          </div>
          <nav className="bth-shortcuts" aria-label="اختصارات لوحة البث">
            <Link to="/bth" className="bth-shortcut-btn bth-shortcut-silver"><MonitorPlay className="h-3.5 w-3.5" />فتح البث</Link>
            <Link to="/bth-private-embed" className="bth-shortcut-btn bth-shortcut-silver"><Eye className="h-3.5 w-3.5" />المشاهدة الخاصة</Link>
            <Link to="/admin" className="bth-shortcut-btn bth-shortcut-gold"><ShieldCheck className="h-3.5 w-3.5" />لوحة الموقع</Link>
          </nav>
        </div>
      </header>

      <main className="bth-main bth-dashboard-main">
        <section className="bth-dashboard-hero" data-status={status}>
          <div className="bth-dashboard-signal" aria-hidden="true"><span /><span /><Radio /></div>
          <div className="bth-dashboard-hero-copy">
            <span className="bth-dashboard-eyebrow">حالة البث الحقيقية</span>
            <h1>{copy.title}</h1>
            <p>{copy.detail}</p>
          </div>
          <div className="bth-dashboard-viewers" aria-live="polite">
            <Eye />
            <strong>{viewerCount}</strong>
            <span>{formatBthViewerCount(viewerCount)}</span>
            <small>متصلون الآن</small>
          </div>
        </section>

        <section className="bth-dashboard-stats" aria-label="تفاصيل البث">
          <article><span>مصدر البث</span><strong>{publicState?.active ? publicState.label : "لا يوجد بث"}</strong><small>{publicState?.active ? publicState.mode === "webrtc" ? "من شاشة أو كاميرا المذيع" : "من رابط خارجي" : "متوقف"}</small></article>
          <article><span>حالة المذيع</span><strong>{publicState?.active && publicState.mode === "webrtc" ? hostOnline || session.audienceLive ? "متصل" : "غير متصل" : publicState?.active ? "الرابط منشور" : "متوقف"}</strong><small>تتحدث الحالة تلقائياً</small></article>
          <article><span>{publicState?.active ? "وقت بدء البث" : "آخر تحديث"}</span><strong>{formatDate(stateDate)}</strong><small>بتوقيت جهازك</small></article>
        </section>

        <BthBroadcastControls labels={buttonLabels} savedLink={getBthSavedLink(publicState)} onPublished={() => void loadState()} />

        <section className="bth-dashboard-actions" aria-label="إجراءات البث">
          <Link to="/bth" className="bth-gold-btn bth-dashboard-action"><Radio />فتح صفحة البث</Link>
          <button type="button" className="bth-action-btn bth-action-silver" onClick={() => void loadState()} disabled={loading}><RefreshCw className={loading ? "bth-spin" : ""} />{loading ? "جارٍ التحديث…" : "تحديث الحالة"}</button>
          <button type="button" className="bth-action-btn bth-action-silver" onClick={() => void copyLink()}>{copied ? <Check /> : <Copy />}{copied ? "تم نسخ الرابط" : "نسخ رابط البث"}</button>
          {publicState?.active && <button type="button" className="bth-action-btn bth-action-live" onClick={() => void stopPublicBroadcast()} disabled={stopping}><Square />{stopping ? "جارٍ الإيقاف…" : "إنهاء بث الجمهور"}</button>}
        </section>

        <section className="bth-controls-panel bth-embed-panel" aria-label="رابط وكود التضمين">
          <div className="bth-share-bar">
            <div className="bth-share-link-box">
              <span className="bth-share-label">رابط التضمين المباشر</span>
              <input type="text" readOnly dir="ltr" value={embedUrl} aria-label="رابط التضمين المباشر" onFocus={(e) => e.currentTarget.select()} className="bth-share-input" />
            </div>
            <div className="bth-share-actions">
              <button type="button" className="bth-share-btn bth-share-copy" data-copied={copiedEmbed === "url" ? "true" : "false"} onClick={() => void copyEmbed("url")}>
                {copiedEmbed === "url" ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                <span>{copiedEmbed === "url" ? "تم النسخ" : "نسخ الرابط"}</span>
              </button>
              <a href={embedUrl} target="_blank" rel="noreferrer" className="bth-share-btn">
                <ExternalLink className="h-4 w-4" />
                <span>معاينة</span>
              </a>
            </div>
          </div>
          <div className="bth-share-bar">
            <div className="bth-share-link-box">
              <span className="bth-share-label">كود التضمين (HTML)</span>
              <input type="text" readOnly dir="ltr" value={embedCode} aria-label="كود التضمين HTML" onFocus={(e) => e.currentTarget.select()} className="bth-share-input" />
            </div>
            <div className="bth-share-actions">
              <button type="button" className="bth-share-btn bth-share-copy" data-copied={copiedEmbed === "code" ? "true" : "false"} onClick={() => void copyEmbed("code")}>
                {copiedEmbed === "code" ? <Check className="h-4 w-4" /> : <Code2 className="h-4 w-4" />}
                <span>{copiedEmbed === "code" ? "تم النسخ" : "نسخ الكود"}</span>
              </button>
            </div>
          </div>
        </section>

        {error && <p className="bth-form-error" role="alert">{error}</p>}

        <BthLabelsEditor labels={buttonLabels} onSaved={setButtonLabels} />
        {platform && <>
          <BthSiteButtonsEditor config={platform} />
          <BthSiteButtonsEditor config={platform} group="bthExtraButtons" />
        </>}
        <BthLogoEditor />
        <BthAppNameEditor appName={appName} onSaved={setAppName} />

        <p className="bth-dashboard-note">عدد المشاهدين يُحسب من المتصلين الفعليين بصفحة البث فقط، ولا يتضمن المالك أو الزيارات السابقة.</p>
      </main>
    </div>
  );
}
