import { useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Camera, Maximize2, Mic, MicOff, Minimize2, MonitorPlay, MonitorUp, Radio } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BthPlayer, type BthPlayerHandle } from "@/components/bth-player";
import { saveBthPublicBroadcast } from "@/lib/bth-broadcast.functions";
import type { BthButtonLabels } from "@/lib/bth-labels";
import {
  getBthSession, setBthAudienceLive, setBthCaptureSource, setBthLocalMedia,
  setBthMicEnabled, setBthMinimized, setBthPublicState, setBthStream, startBthSessionBroadcaster,
  stopBthSessionBroadcaster, stopBthSessionLocalMedia, useBthSession,
} from "@/lib/bth-session";
import { notifyBthPublicRefresh } from "@/lib/bth-webrtc";
import { combineBthCaptureAudio, stopBthCaptureMedia } from "@/lib/bth-media";

// Mounted only after the dashboard's existing owner verification.
export function BthBroadcastControls({ labels, onPublished }: { labels: BthButtonLabels; onPublished: () => void }) {
  const session = useBthSession();
  const playerRef = useRef<BthPlayerHandle>(null);
  const saveBroadcast = useServerFn(saveBthPublicBroadcast);
  const [busy, setBusy] = useState<"capture" | "publish" | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [muted, setMuted] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  async function startPreview() {
    setError("");
    setNotice("");
    setBusy("capture");
    let media: MediaStream | null = null;
    try {
      if (session.captureSource === "screen") {
        if (!navigator.mediaDevices?.getDisplayMedia) throw new Error("مشاركة الشاشة غير متاحة في هذا المتصفح؛ اختر الكاميرا.");
        media = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: { ideal: 30 } }, audio: true });
        const screenVideo = media.getVideoTracks()[0];
        if (screenVideo && "contentHint" in screenVideo) {
          try { screenVideo.contentHint = "detail"; } catch { /* unsupported browser hint */ }
        }
        let mic: MediaStream | null = null;
        if (session.micEnabled && navigator.mediaDevices?.getUserMedia) {
          try {
            mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
          } catch { setNotice("بدأت المعاينة بدون المايكروفون لعدم منح الإذن."); }
        }
        media = await combineBthCaptureAudio(media, mic);
        if (!media.getAudioTracks().length) setNotice("لم تتم مشاركة أي صوت. أعد اختيار تبويب مع تفعيل «مشاركة صوت التبويب»، أو فعّل المايك ثم ابدأ المعاينة مجدداً.");
      } else {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error("الوصول للكاميرا غير متاح في هذا المتصفح.");
        media = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } }, audio: session.micEnabled });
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
    } finally { setBusy(null); }
  }

  async function publish() {
    const current = getBthSession();
    if (!current.localMedia && !current.stream) { setError("ابدأ الشاشة أو الكاميرا، أو شغّل رابط البث أولاً."); return; }
    setBusy("publish");
    setError("");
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
      setNotice("تم بدء البث للجمهور.");
      onPublished();
    } catch (err) { setError(err instanceof Error ? err.message : "تعذر بدء بث الجمهور."); }
    finally { setBusy(null); }
  }

  return (
    <section className="bth-controls-panel" aria-label="بدء الشاشة وبث الجمهور">
      {(session.localMedia || session.stream) && <BthPlayer ref={playerRef} stream={session.stream} mediaStream={session.localMedia} screenSharing={Boolean(session.localMedia) && session.captureSource === "screen"} mediaLabel={session.captureSource === "camera" ? "الكاميرا" : "الشاشة"} isLocalPreview={Boolean(session.localMedia)} isAudienceLive={session.audienceLive} minimized={session.minimized} onMinimizedChange={setBthMinimized} muted={muted} onToggleMute={() => setMuted((value) => !value)} refreshKey={refreshKey} onRefresh={() => setRefreshKey((value) => value + 1)} onStateChange={() => {}} />}
      <div className="bth-source-switch" role="group" aria-label="مصدر البث من جهازك">
        <Button className="bth-provider-chip" data-active={session.captureSource === "screen"} aria-pressed={session.captureSource === "screen"} disabled={busy !== null || session.audienceLive} onClick={() => setBthCaptureSource("screen")}><MonitorUp />{labels.screenSource}</Button>
        <Button className="bth-provider-chip" data-active={session.captureSource === "camera"} aria-pressed={session.captureSource === "camera"} disabled={busy !== null || session.audienceLive} onClick={() => setBthCaptureSource("camera")}><Camera />{labels.cameraSource}</Button>
        <Button className="bth-provider-chip" data-active={session.micEnabled} aria-pressed={session.micEnabled} disabled={busy !== null || session.audienceLive} onClick={() => setBthMicEnabled(!session.micEnabled)}>{session.micEnabled ? <Mic /> : <MicOff />}{session.micEnabled ? "المايك مفعّل" : "المايك مغلق"}</Button>
      </div>
      <div className="bth-action-grid">
        <Button className="bth-action-btn bth-action-silver" disabled={busy !== null || session.audienceLive} onClick={() => void startPreview()}><MonitorPlay />{busy === "capture" ? "جارٍ التجهيز…" : labels.startBroadcast}</Button>
        <Button className="bth-gold-btn bth-action-btn" disabled={busy !== null || session.audienceLive} onClick={() => void publish()}><Radio />{busy === "publish" ? "جارٍ البدء…" : labels.startAudience}</Button>
        <Button type="button" className="bth-action-btn bth-action-silver" onClick={() => (playerRef.current ? playerRef.current.toggleMinimize() : setBthMinimized(!session.minimized))}>{session.minimized ? <Maximize2 className="h-4 w-4" /> : <Minimize2 className="h-4 w-4" />}<span>{session.minimized ? labels.maximizeScreen : labels.minimizeScreen}</span></Button>
      </div>
      {error && <p role="alert" className="bth-form-error">{error}</p>}
      {notice && <p role="status" className="bth-studio-notice">{notice}</p>}
    </section>
  );
}