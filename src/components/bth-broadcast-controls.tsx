import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Camera, Link2, Maximize2, Mic, MicOff, Minimize2, MonitorPlay, MonitorUp, Radio } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BthPlayer, type BthPlayerHandle } from "@/components/bth-player";
import { saveBthPublicBroadcast } from "@/lib/bth-broadcast.functions";
import type { BthButtonLabels } from "@/lib/bth-labels";
import {
  getBthSession, setBthAudienceLive, setBthCaptureSource, setBthLocalMedia,
  setBthMicEnabled, setBthMinimized, setBthPublicState, setBthStream, startBthSessionBroadcaster,
  stopBthSessionBroadcaster, stopBthSessionLocalMedia, useBthSession,
} from "@/lib/bth-session";
import { BTH_PROVIDERS, parseBthStream, type BthProviderChip } from "@/lib/bth-stream";
import { notifyBthPublicRefresh } from "@/lib/bth-webrtc";
import { combineBthCaptureAudio, startBthCameraMedia, stopBthCaptureMedia } from "@/lib/bth-media";

// Mounted only after the dashboard's existing owner verification.
export function BthBroadcastControls({ labels, onPublished, savedLink = "" }: { labels: BthButtonLabels; onPublished: () => void; savedLink?: string }) {
  const session = useBthSession();
  const playerRef = useRef<BthPlayerHandle>(null);
  const saveBroadcast = useServerFn(saveBthPublicBroadcast);
  const [busy, setBusy] = useState<"capture" | "publish" | "link" | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [muted, setMuted] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [linkUrl, setLinkUrl] = useState(savedLink);
  const [pickedProvider, setPickedProvider] = useState<BthProviderChip["id"]>("kick");
  const linkTouched = useRef(false);

  // Show the owner's saved link once it loads, unless they already started typing.
  useEffect(() => {
    if (!linkTouched.current && savedLink) setLinkUrl(savedLink);
  }, [savedLink]);

  const linkHost = typeof window === "undefined" ? "almoghani.net" : window.location.hostname;
  const typedLink = linkUrl.trim() ? parseBthStream(linkUrl, linkHost, true) : null;
  const activeProvider = typedLink?.ok && typedLink.stream.kind === "embed" ? typedLink.stream.provider : pickedProvider;
  const providerChip = BTH_PROVIDERS.find((provider) => provider.id === activeProvider) ?? BTH_PROVIDERS[0];

  async function publishLink() {
    const parsed = parseBthStream(linkUrl, linkHost, true);
    if (!parsed.ok) { setNotice(""); setError(parsed.error); return; }
    setBusy("link");
    setError("");
    setNotice("");
    try {
      const result = await saveBroadcast({ data: { action: "start_link", sourceUrl: parsed.stream.sourceUrl } });
      stopBthSessionLocalMedia();
      setBthStream(parsed.stream);
      setBthPublicState(result.state);
      setBthAudienceLive(true);
      setRefreshKey((value) => value + 1);
      await notifyBthPublicRefresh();
      setNotice("تم تشغيل رابط البث للجمهور على موقعك.");
      onPublished();
    } catch (err) { setError(err instanceof Error ? err.message : "تعذر تشغيل رابط البث."); }
    finally { setBusy(null); }
  }

  async function startPreview() {
    setError("");
    setNotice("");
    setBusy("capture");
    let media: MediaStream | null = null;
    // Create AudioContext synchronously inside the click gesture so mixing never starts suspended.
    let preAudioCtx: AudioContext | null = null;
    if (session.captureSource === "screen" && typeof AudioContext !== "undefined") {
      try { preAudioCtx = new AudioContext(); } catch { preAudioCtx = null; }
    }
    try {
      if (session.captureSource === "screen") {
        if (!navigator.mediaDevices?.getDisplayMedia) throw new Error("مشاركة الشاشة غير متاحة في هذا المتصفح؛ اختر الكاميرا الخلفية.");
        const displayOptions = {
          video: { frameRate: { ideal: 30 } },
          audio: true,
          systemAudio: "include",
        } as DisplayMediaStreamOptions;
        media = await navigator.mediaDevices.getDisplayMedia(displayOptions);
        const screenVideo = media.getVideoTracks()[0];
        if (screenVideo && "contentHint" in screenVideo) {
          try { screenVideo.contentHint = "detail"; } catch { /* unsupported browser hint */ }
        }
        let mic: MediaStream | null = null;
        if (session.micEnabled && navigator.mediaDevices?.getUserMedia) {
          try {
            mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
          } catch {
            try {
              mic = await navigator.mediaDevices.getUserMedia({ audio: true });
            } catch {
              setNotice("بدأت المعاينة بدون المايكروفون لعدم منح الإذن.");
            }
          }
        }
        const ctxToPass = preAudioCtx;
        preAudioCtx = null;
        media = await combineBthCaptureAudio(media, mic, ctxToPass);
        if (!media.getAudioTracks().length) setNotice("لم تتم مشاركة أي صوت. أعد اختيار تبويب مع تفعيل «مشاركة صوت التبويب»، أو فعّل المايك ثم ابدأ المعاينة مجدداً.");
      } else {
        media = await startBthCameraMedia(session.micEnabled);
        if (!session.micEnabled) {
          setNotice("المايك مغلق حالياً؛ لن يسمع المشاهدون الصوت حتى تفعّل المايك وتعيد البدء.");
        } else if (!media.getAudioTracks().length) {
          setNotice("لم يتم التقاط صوت من المايكروفون؛ تأكد من منح إذن المايك ثم أعد البدء.");
        }
      }
      stopBthSessionLocalMedia();
      setBthStream(null);
      setBthAudienceLive(false);
      setBthLocalMedia(media, () => {
        const current = getBthSession();
        if (current.audienceLive) {
          void saveBroadcast({ data: { action: "stop" } }).then(async (result) => {
            setBthPublicState(result.state);
            await notifyBthPublicRefresh();
            onPublished();
          }).catch(() => setError("تعذر تحديث حالة البث بعد انتهاء مشاركة الشاشة."));
        }
        stopBthSessionBroadcaster();
        stopBthSessionLocalMedia();
      });
    } catch (err) {
      stopBthCaptureMedia(media);
      setError(err instanceof Error && err.name === "NotAllowedError" ? "لم تسمح بمشاركة الشاشة أو الكاميرا؛ حاول مجدداً وامنح الإذن." : err instanceof Error ? err.message : "تعذر بدء المعاينة.");
    } finally {
      if (preAudioCtx) void preAudioCtx.close().catch(() => {});
      setBusy(null);
    }
  }

  function toggleMic() {
    const next = !session.micEnabled;
    setBthMicEnabled(next);
    const current = getBthSession().localMedia;
    if (!current) return;
    const audioTracks = current.getAudioTracks();
    if (audioTracks.length > 0) {
      audioTracks.forEach((track) => { track.enabled = next; });
      setNotice(next ? "تم تشغيل الصوت للمشاهدين." : "تم كتم الصوت عن المشاهدين.");
    } else if (next) {
      setNotice("لتفعيل الصوت اضغط زر بدء المعاينة مجدداً بعد تفعيل المايك.");
    }
  }

  async function publish() {
    const current = getBthSession();
    if (!current.localMedia && !current.stream) { setError("ابدأ الشاشة أو الكاميرا، أو شغّل رابط البث أولاً."); return; }
    setBusy("publish");
    setError("");
    // Ask for the floating window now, while the click still counts as the owner's action.
    const floating = current.localMedia ? playerRef.current?.openFloating() ?? Promise.resolve(false) : null;
    try {
      if (current.localMedia) {
        const sessionId = `bth_${crypto.randomUUID()}`;
        const result = await saveBroadcast({ data: { action: "start_webrtc", sessionId, source: current.captureSource } });
        startBthSessionBroadcaster(current.localMedia, sessionId);
        setBthPublicState(result.state);
      } else if (current.stream) {
        const result = await saveBroadcast({ data: { action: "start_link", sourceUrl: current.stream.sourceUrl } });
        setBthPublicState(result.state);
      }
      setBthAudienceLive(true);
      await notifyBthPublicRefresh();
      const floatingOpened = floating ? await floating : null;
      setNotice(floatingOpened === null ? "تم بدء البث للجمهور." : floatingOpened
        ? "تم بدء البث للجمهور وفُتحت الصورة الصغيرة؛ أبقِها مفتوحة ليستمر البث عند خروجك من الصفحة."
        : "تم بدء البث للجمهور. المتصفح لم يفتح الصورة الصغيرة؛ أبقِ هذه الصفحة ظاهرة حتى لا ينقطع البث.");
      onPublished();
    } catch (err) { setError(err instanceof Error ? err.message : "تعذر بدء بث الجمهور."); }
    finally { setBusy(null); }
  }

  return (
    <section className="bth-controls-panel" aria-label="بدء الشاشة وبث الجمهور">
      {(session.localMedia || session.stream) && <BthPlayer ref={playerRef} stream={session.stream} mediaStream={session.localMedia} screenSharing={Boolean(session.localMedia) && session.captureSource === "screen"} mediaLabel={session.captureSource === "camera" ? "الكاميرا الخلفية" : "الشاشة"} isLocalPreview={Boolean(session.localMedia)} isAudienceLive={session.audienceLive} minimized={session.minimized} onMinimizedChange={setBthMinimized} muted={muted} onToggleMute={() => setMuted((value) => !value)} refreshKey={refreshKey} onRefresh={() => setRefreshKey((value) => value + 1)} onStateChange={() => {}} />}
      <div className="bth-source-switch" role="group" aria-label="مصدر البث من جهازك">
        <Button className="bth-provider-chip" data-active={session.captureSource === "screen"} aria-pressed={session.captureSource === "screen"} disabled={busy !== null || session.audienceLive} onClick={() => setBthCaptureSource("screen")}><MonitorUp />{labels.screenSource}</Button>
        <Button className="bth-provider-chip" data-active={session.captureSource === "camera"} aria-pressed={session.captureSource === "camera"} disabled={busy !== null || session.audienceLive} onClick={() => setBthCaptureSource("camera")}><Camera />{labels.cameraSource}</Button>
        <Button className="bth-provider-chip" data-active={session.micEnabled} aria-pressed={session.micEnabled} disabled={busy !== null || (session.audienceLive && !(session.localMedia?.getAudioTracks().length))} onClick={toggleMic}>{session.micEnabled ? <Mic /> : <MicOff />}{session.micEnabled ? "المايك مفعّل" : "المايك مغلق"}</Button>
      </div>
      <div className="bth-action-grid">
        <Button className="bth-action-btn bth-action-silver" disabled={busy !== null || session.audienceLive} onClick={() => void startPreview()}>{session.captureSource === "camera" ? <Camera /> : <MonitorPlay />}{busy === "capture" ? "جارٍ التجهيز…" : session.captureSource === "camera" ? "بدء الكاميرا الخلفية" : labels.startBroadcast}</Button>
        <Button className="bth-gold-btn bth-action-btn" disabled={busy !== null || session.audienceLive} onClick={() => void publish()}><Radio />{busy === "publish" ? "جارٍ البدء…" : labels.startAudience}</Button>
        <Button type="button" className="bth-action-btn bth-action-silver" onClick={() => (playerRef.current ? playerRef.current.toggleMinimize() : setBthMinimized(!session.minimized))}>{session.minimized ? <Maximize2 className="h-4 w-4" /> : <Minimize2 className="h-4 w-4" />}<span>{session.minimized ? labels.maximizeScreen : labels.minimizeScreen}</span></Button>
      </div>
      <div className="bth-link-source">
        <label className="bth-label-field">
          <span>رابط بث من منصة خارجية</span>
          <input className="bth-label-input" type="url" inputMode="url" dir="ltr" autoComplete="off" value={linkUrl} placeholder={providerChip?.placeholder ?? "https://"} maxLength={1000} onChange={(event) => { linkTouched.current = true; setLinkUrl(event.target.value); }} />
        </label>
        <div className="bth-source-switch" role="group" aria-label="منصة البث الخارجية">
          {BTH_PROVIDERS.map((provider) => (
            <Button key={provider.id} type="button" className="bth-provider-chip" data-active={provider.id === activeProvider} aria-pressed={provider.id === activeProvider} onClick={() => setPickedProvider(provider.id)}>{provider.name}</Button>
          ))}
        </div>
        <p className="bth-link-hint">{providerChip?.hint} — يُقبل أيضًا رابط m3u8 آمن يبدأ بـ https.</p>
        <Button type="button" className="bth-gold-btn bth-action-btn" disabled={busy !== null || !linkUrl.trim()} onClick={() => void publishLink()}><Link2 />{busy === "link" ? "جارٍ التشغيل…" : "بث الرابط للجمهور"}</Button>
      </div>
      {error && <p role="alert" className="bth-form-error">{error}</p>}
      {notice && <p role="status" className="bth-studio-notice">{notice}</p>}
    </section>
  );
}