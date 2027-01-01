import { useEffect, useImperativeHandle, useRef, useState, type CSSProperties, type Ref } from "react";
import { AlertTriangle, Eye, Maximize, Maximize2, Minimize2, PictureInPicture2, Radio, RefreshCw, Volume2, VolumeX } from "lucide-react";
import { BthLogoOverlay } from "./bth-logo";
import { Button } from "@/components/ui/button";
import {
  formatBthViewerCount,
  supportsFloatingVideo,
  toggleFloatingVideo,
  type BthStream,
  type FloatingVideoEl,
} from "@/lib/bth-stream";

export type BthPlaybackState = "idle" | "preview" | "loading" | "live" | "error";

export type BthPlayerHandle = {
  toggleMinimize: () => void;
  /** Opens the native floating window without shrinking the page; call it inside a click. */
  openFloating: () => Promise<boolean>;
};

type Props = {
  ref?: Ref<BthPlayerHandle>;
  stream: BthStream | null;
  mediaStream: MediaStream | null;
  screenSharing?: boolean;
  mediaLabel?: string;
  isLocalPreview?: boolean;
  isAudienceLive?: boolean;
  viewerCount?: number;
  minimized: boolean;
  onMinimizedChange: (next: boolean) => void;
  refreshKey: number;
  muted: boolean;
  onToggleMute: () => void;
  onMutedChange?: (muted: boolean) => void;
  onRefresh: () => void;
  onStateChange: (state: BthPlaybackState) => void;
  stageStyle?: CSSProperties | undefined;
  showFrame?: boolean | undefined;
  embedMode?: boolean;
};

export function BthPlayer({
  ref,
  stream,
  mediaStream,
  screenSharing = false,
  mediaLabel,
  isLocalPreview = false,
  isAudienceLive = false,
  viewerCount = 0,
  minimized,
  onMinimizedChange,
  refreshKey,
  muted,
  onToggleMute,
  onMutedChange,
  onRefresh,
  onStateChange,
  stageStyle,
  showFrame = true,
  embedMode = false,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const prevMutedRef = useRef(muted);
  const [status, setStatus] = useState<BthPlaybackState>("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const [notice, setNotice] = useState("");
  const [pipReady, setPipReady] = useState(false);
  const [stageAspect, setStageAspect] = useState<number | null>(null);

  const hasActiveMedia = Boolean(mediaStream || stream);
  const activeTag = mediaStream ? mediaLabel || "البث المباشر" : stream?.label;
  const setMutedState = (next: boolean) => {
    if (onMutedChange) onMutedChange(next);
    else if (next !== mutedRef.current) onToggleMute();
  };
  const setMutedStateRef = useRef(setMutedState);
  setMutedStateRef.current = setMutedState;

  const updateStatus = (next: BthPlaybackState) => {
    setStatus(next);
    onStateChange(next);
  };

  useEffect(() => {
    setNotice("");
    setErrorMsg("");
    setStageAspect(null);

    if (mediaStream) {
      const video = videoRef.current;
      if (video) {
        video.srcObject = mediaStream;
        if (!isLocalPreview) {
          mediaStream.getAudioTracks?.().forEach((track) => { track.enabled = true; });
          video.volume = 1;
        }
        video.muted = isLocalPreview ? true : mutedRef.current;
        const syncVideo = () => {
          setPipReady(supportsFloatingVideo(video as FloatingVideoEl, document));
          if (video.videoWidth > 0 && video.videoHeight > 0) {
            const ratio = video.videoWidth / video.videoHeight;
            setStageAspect(Math.min(21 / 9, Math.max(4 / 3, ratio)));
          }
        };
        const ensurePlay = () => {
          syncVideo();
          if (!isLocalPreview) {
            mediaStream.getAudioTracks?.().forEach((track) => { track.enabled = true; });
            video.volume = 1;
            video.muted = mutedRef.current;
          } else {
            video.muted = true;
          }
          if (!video.paused) return;
          void video.play().catch(() => {
            if (!isLocalPreview && !mutedRef.current) {
              video.muted = true;
              setMutedStateRef.current(true);
              void video.play().catch(() => {});
            }
          });
        };
        video.addEventListener("loadedmetadata", syncVideo);
        video.addEventListener("loadeddata", ensurePlay);
        video.addEventListener("canplay", ensurePlay);
        video.addEventListener("resize", syncVideo);
        mediaStream.addEventListener?.("addtrack", ensurePlay);
        ensurePlay();
        syncVideo();
        updateStatus(isAudienceLive || !isLocalPreview ? "live" : "preview");
        return () => {
          video.removeEventListener("loadedmetadata", syncVideo);
          video.removeEventListener("loadeddata", ensurePlay);
          video.removeEventListener("canplay", ensurePlay);
          video.removeEventListener("resize", syncVideo);
          mediaStream.removeEventListener?.("addtrack", ensurePlay);
          video.srcObject = null;
        };
      }
      updateStatus(isAudienceLive || !isLocalPreview ? "live" : "preview");
      return;
    }

    if (!stream) {
      setPipReady(false);
      updateStatus("idle");
      return;
    }
    if (stream.kind === "embed") {
      setPipReady(false);
      updateStatus("loading");
      return;
    }

    const video = videoRef.current;
    if (!video) return;
    let cancelled = false;
    let hls: { destroy: () => void } | null = null;
    updateStatus("loading");

    const fail = (message: string) => {
      if (cancelled) return;
      setErrorMsg(message);
      updateStatus("error");
    };
    const onPlaying = () => {
      if (!cancelled) {
        setErrorMsg("");
        updateStatus("live");
      }
    };
    const onMeta = () => {
      if (!cancelled) setPipReady(supportsFloatingVideo(video as FloatingVideoEl, document));
    };
    const onErr = () => fail("تعذر تشغيل رابط البث المباشر. تحقق من توفر البث وأعد المحاولة.");

    video.disableRemotePlayback = true;
    video.volume = 1;
    video.muted = mutedRef.current;
    video.addEventListener("playing", onPlaying);
    video.addEventListener("loadedmetadata", onMeta);
    video.addEventListener("error", onErr);

    const playWithAudioFallback = () => {
      void video.play().catch(() => {
        if (!mutedRef.current) {
          video.muted = true;
          setMutedStateRef.current(true);
          void video.play().catch(() => {});
        }
      });
    };

    const startNative = () => {
      video.src = stream.streamUrl;
      playWithAudioFallback();
    };

    void (async () => {
      const isHls = /\.m3u8(\?|$)/i.test(stream.streamUrl);
      const nativeHls = Boolean(video.canPlayType("application/vnd.apple.mpegurl"));
      if (isHls && !nativeHls) {
        const Hls = (await import("hls.js")).default;
        if (cancelled) return;
        if (Hls.isSupported()) {
          const instance = new Hls({ enableWorker: true, lowLatencyMode: true });
          hls = instance;
          instance.on(Hls.Events.ERROR, (_e, data) => {
            if (!data.fatal) return;
            if (nativeHls) {
              instance.destroy();
              hls = null;
              startNative();
              return;
            }
            fail("انقطع البث أو الرابط غير متاح حالياً.");
          });
          instance.loadSource(stream.streamUrl);
          instance.attachMedia(video);
          playWithAudioFallback();
          return;
        }
      }
      startNative();
    })().catch(() => fail("تعذر تحميل مشغل البث."));

    return () => {
      cancelled = true;
      video.removeEventListener("playing", onPlaying);
      video.removeEventListener("loadedmetadata", onMeta);
      video.removeEventListener("error", onErr);
      hls?.destroy();
      video.pause();
      video.removeAttribute("src");
      video.load();
    };
  }, [mediaStream, isLocalPreview, stream, refreshKey]);

  useEffect(() => {
    if (!mediaStream) return;
    updateStatus(isAudienceLive || !isLocalPreview ? "live" : "preview");
  }, [mediaStream, isAudienceLive, isLocalPreview]);

  useEffect(() => {
    const mutedChanged = prevMutedRef.current !== muted;
    prevMutedRef.current = muted;
    if (mediaStream && videoRef.current) {
      videoRef.current.muted = isLocalPreview ? true : muted;
      if (!isLocalPreview && !muted && mutedChanged) {
        mediaStream.getAudioTracks?.().forEach((track) => { track.enabled = true; });
        videoRef.current.volume = 1;
        void videoRef.current.play().catch(() => {
          if (videoRef.current) videoRef.current.muted = true;
          setMutedStateRef.current(true);
          setNotice("اضغط «تشغيل صوت البث» لسماع الصوت.");
        });
      }
    } else if (stream?.kind === "video" && videoRef.current) {
      videoRef.current.muted = muted;
      if (!muted && mutedChanged) {
        videoRef.current.volume = 1;
        void videoRef.current.play().catch(() => {
          if (videoRef.current) videoRef.current.muted = true;
          setMutedStateRef.current(true);
          setNotice("اضغط «تشغيل صوت البث» لسماع الصوت.");
        });
      }
    } else if (stream?.kind === "embed" && stream.canJsMute && iframeRef.current?.contentWindow) {
      iframeRef.current.contentWindow.postMessage(
        JSON.stringify({ event: "command", func: muted ? "mute" : "unMute", args: [] }),
        "https://www.youtube.com",
      );
      if (!muted) {
        iframeRef.current.contentWindow.postMessage(
          JSON.stringify({ event: "command", func: "playVideo", args: [] }),
          "https://www.youtube.com",
        );
      }
    }
  }, [muted, stream, mediaStream, isLocalPreview]);

  const handleFullscreen = () => {
    setNotice("");
    const vid = videoRef.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
    if ((mediaStream || stream?.kind === "video") && vid && typeof vid.webkitEnterFullscreen === "function" && !containerRef.current?.requestFullscreen) {
      vid.webkitEnterFullscreen();
      return;
    }
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
      return;
    }
    if (!containerRef.current?.requestFullscreen) {
      setNotice("ملء الشاشة غير متاح على هذا المتصفح؛ استخدم زر ملء الشاشة داخل المشغل.");
      return;
    }
    void containerRef.current.requestFullscreen().catch(() => {
      setNotice("تعذر تفعيل ملء الشاشة من الخارج؛ استخدم زر المشغل.");
    });
  };

  const handleToggleAudio = () => {
    const nextMuted = !muted;
    const video = videoRef.current;
    if (video && !isLocalPreview) {
      video.muted = nextMuted;
      if (!nextMuted) {
        mediaStream?.getAudioTracks?.().forEach((track) => { track.enabled = true; });
        video.volume = 1;
        void video.play().then(() => {
          const hasVideo = Boolean(mediaStream?.getVideoTracks?.().length);
          const hasAudio = Boolean(mediaStream?.getAudioTracks?.().length);
          if (mediaStream && hasVideo && !hasAudio) {
            setNotice("البث الحالي بدون صوت من جهاز المذيع؛ تأكد من تفعيل المايك في لوحة البث.");
          } else {
            setNotice("");
          }
        }).catch(() => {
          video.muted = true;
          setMutedState(true);
          setNotice("تعذر تشغيل الصوت؛ اضغط مرة أخرى داخل المشغل.");
        });
      } else {
        setNotice("");
      }
    }
    setMutedState(nextMuted);
  };

  useEffect(() => {
    const video = videoRef.current as FloatingVideoEl | null;
    if (!video) return;
    const enter = () => onMinimizedChange(true);
    // Closing the floating window pauses the video in some browsers; a live picture must carry on.
    const leave = () => {
      onMinimizedChange(false);
      if (mediaStream && video.paused) void video.play().catch(() => {});
    };
    const syncPresentation = () => onMinimizedChange(video.webkitPresentationMode === "picture-in-picture");
    video.addEventListener("enterpictureinpicture", enter);
    video.addEventListener("leavepictureinpicture", leave);
    video.addEventListener("webkitpresentationmodechanged", syncPresentation);
    return () => {
      video.removeEventListener("enterpictureinpicture", enter);
      video.removeEventListener("leavepictureinpicture", leave);
      video.removeEventListener("webkitpresentationmodechanged", syncPresentation);
    };
  }, [mediaStream, stream, onMinimizedChange]);

  const handlePiP = () => {
    setNotice("");
    onMinimizedChange(!minimized);
    const canNativePip = Boolean((mediaStream || stream?.kind === "video") && videoRef.current && pipReady);
    if (canNativePip && videoRef.current) {
      const video = videoRef.current as FloatingVideoEl;
      const isFloating = document.pictureInPictureElement === video || video.webkitPresentationMode === "picture-in-picture";
      if (minimized && !isFloating) return;
      void toggleFloatingVideo(video, document).catch(() => { /* retain in-page minimization when native PiP is unavailable */ });
    }
  };

  const openFloating = async () => {
    const video = videoRef.current as FloatingVideoEl | null;
    if (!video || !(mediaStream || stream?.kind === "video")) return false;
    if (document.pictureInPictureElement === video || video.webkitPresentationMode === "picture-in-picture") return true;
    if (!supportsFloatingVideo(video, document)) return false;
    try { await toggleFloatingVideo(video, document); return true; } catch { return false; }
  };

  useImperativeHandle(ref, () => ({ toggleMinimize: handlePiP, openFloating }), [mediaStream, stream, pipReady, minimized]);

  // While the owner's own capture is on air, let the browser open the floating window by itself
  // when the owner leaves the tab (Chrome's automatic picture-in-picture), so the page stays active.
  useEffect(() => {
    if (!isLocalPreview || !isAudienceLive || !mediaStream) return;
    const mediaSession = typeof navigator !== "undefined" ? navigator.mediaSession : undefined;
    if (!mediaSession) return;
    const action = "enterpictureinpicture" as MediaSessionAction;
    try {
      mediaSession.setActionHandler(action, () => { void openFloating(); });
    } catch { return; /* browser has no automatic picture-in-picture */ }
    return () => { try { mediaSession.setActionHandler(action, null); } catch { /* nothing to clear */ } };
  }, [isLocalPreview, isAudienceLive, mediaStream]);

  const signalLabel =
    status === "live"
      ? isAudienceLive
        ? "مباشر للجمهور"
        : "إشارة متصلة"
      : status === "preview"
        ? "معاينة خاصة — لم يبدأ للجمهور"
        : status === "loading"
          ? "جارٍ تحميل البث"
          : status === "error"
            ? "انقطاع الإشارة"
            : "بانتظار الإشارة";

  const mergedStageStyle: CSSProperties | undefined = minimized
    ? undefined
    : embedMode
      ? undefined
      : stageStyle || stageAspect
      ? {
          ...(stageStyle ?? {}),
          ...(stageAspect && !stageStyle?.aspectRatio ? { aspectRatio: String(stageAspect) } : {}),
        }
      : undefined;

  return (
    <section
      className="bth-player-card"
      data-minimized={minimized ? "true" : "false"}
      data-embed={embedMode ? "true" : "false"}
      style={showFrame ? undefined : { border: 0, boxShadow: "none", padding: 0, background: "transparent" }}
      aria-label="مشغل البث المباشر"
    >
      <div
        ref={containerRef}
        className="bth-stage"
        data-screen-sharing={screenSharing ? "true" : "false"}
        data-has-video={mediaStream || stream?.kind === "video" ? "true" : "false"}
        style={mergedStageStyle}
      >
        {!hasActiveMedia && (
          <div className="bth-idle-stage">
            <div className="bth-rings" aria-hidden="true">
              <span className="bth-ring bth-ring-1" />
              <span className="bth-ring bth-ring-2" />
              <span className="bth-ring bth-ring-3" />
            </div>
            <div className="bth-idle-emblem" aria-hidden="true">
              <Radio className="h-7 w-7" />
            </div>
            <p className="bth-idle-title">لا يوجد بث نشط حالياً</p>
            <p className="bth-idle-sub">
              {embedMode ? "سيبدأ البث تلقائياً فور تشغيله من المذيع" : "اضغط «بداية البث» لمعاينة الشاشة أو الكاميرا الخلفية، أو الصق رابط بثك بالأسفل"}
            </p>
          </div>
        )}

        {!mediaStream && stream?.kind === "embed" && (
          <iframe
            ref={iframeRef}
            key={`${stream.embedUrl}-${refreshKey}`}
            src={stream.embedUrl}
            title={`بث ${stream.label}`}
            className="bth-media"
            allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            onLoad={() => updateStatus("live")}
            onError={() => {
              setErrorMsg("تعذر تحميل مشغل المنصة. تأكد من أن البث عام ومتاح للتضمين.");
              updateStatus("error");
            }}
          />
        )}

        {!isLocalPreview && muted && (mediaStream || stream?.kind === "video" || (stream?.kind === "embed" && stream.provider !== "x")) && (
          <Button type="button" className="bth-audio-enable bth-gold-btn" onClick={handleToggleAudio}>
            <Volume2 className="h-4 w-4" /> تشغيل صوت البث
          </Button>
        )}

        {(mediaStream || stream?.kind === "video") && (
          <video
            ref={videoRef}
            controls={!isLocalPreview}
            muted={isLocalPreview ? true : muted}
            autoPlay
            playsInline
            onVolumeChange={(event) => {
              if (isLocalPreview) return;
              const el = event.currentTarget;
              const effectiveMuted = el.muted || el.volume === 0;
              if (effectiveMuted !== mutedRef.current) {
                setMutedState(effectiveMuted);
              }
            }}
            className="bth-media"
            aria-label={activeTag ? `بث ${activeTag}` : "معاينة البث المباشر"}
          />
        )}

        {hasActiveMedia && (isLocalPreview || isAudienceLive) && (
          <div className="bth-stage-meta">
            <span className="bth-stage-badge" data-live={isAudienceLive ? "true" : "false"}>
              {isAudienceLive ? "مباشر للجمهور" : `معاينة ${mediaLabel || "البث"} — خاص بك`}
            </span>
            {isAudienceLive && (
              <span className="bth-stage-viewers" aria-label={`عدد المشاهدين ${viewerCount}`}>
                <Eye className="h-3.5 w-3.5" />
                <span>{formatBthViewerCount(viewerCount)}</span>
              </span>
            )}
          </div>
        )}

        <BthLogoOverlay />

        {status === "error" && errorMsg && (
          <div className="bth-error-overlay" role="alert">
            <AlertTriangle className="h-8 w-8 text-[var(--bth-gold)]" />
            <p className="bth-error-title">تعذر تشغيل البث</p>
            <p className="bth-error-desc">{errorMsg}</p>
            <button type="button" onClick={onRefresh} className="bth-gold-btn">
              <RefreshCw className="h-4 w-4" />
              إعادة المحاولة
            </button>
          </div>
        )}
      </div>

      <div className="bth-player-bar">
        <div className="bth-signal-indicator" data-state={status}>
          <span className="bth-signal-dot" aria-hidden="true" />
          <span>{signalLabel}</span>
          {activeTag && <span className="bth-provider-tag">{activeTag}</span>}
        </div>

        <div className="bth-player-tools">
          <button
            type="button"
            className="bth-tool-btn"
            disabled={!hasActiveMedia || isLocalPreview}
            onClick={handleToggleAudio}
            aria-label={muted ? "تشغيل الصوت" : "كتم الصوت"}
            title={muted ? "تشغيل الصوت" : "كتم الصوت"}
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          {embedMode ? (
            <button
              type="button"
              className="bth-tool-btn"
              onClick={onRefresh}
              aria-label="تحديث البث"
              title="تحديث البث"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              className="bth-tool-btn"
              onClick={handlePiP}
              aria-label={minimized ? "تكبير الشاشة" : "تصغير الشاشة"}
              title={minimized ? "تكبير الشاشة" : "تصغير الشاشة"}
            >
              {minimized ? <Maximize2 className="h-4 w-4" /> : pipReady ? <PictureInPicture2 className="h-4 w-4" /> : <Minimize2 className="h-4 w-4" />}
            </button>
          )}
          <button
            type="button"
            className="bth-tool-btn"
            disabled={!hasActiveMedia}
            onClick={handleFullscreen}
            aria-label="ملء الشاشة"
            title="ملء الشاشة"
          >
            <Maximize className="h-4 w-4" />
          </button>
        </div>
      </div>

      {notice && (
        <p role="status" className="bth-player-notice">
          {notice}
        </p>
      )}
    </section>
  );
}