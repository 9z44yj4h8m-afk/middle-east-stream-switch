import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { BthPlayer, type BthPlaybackState } from "@/components/bth-player";
import { royalThemeStyle } from "@/components/royal-home";
import { supabase } from "@/integrations/supabase/client";
import { royalConfigQuery } from "@/lib/royal-config-query";
import {
  getBthLiveViewerCount,
  setBthPageMounted,
  setBthPublicState,
  useBthSession,
} from "@/lib/bth-session";
import {
  normalizeBthPublicBroadcast,
  parseBthStream,
  type BthStream,
} from "@/lib/bth-stream";
import { BTH_NOTIFY_CHANNEL, startBthViewer } from "@/lib/bth-webrtc";
import { getBthCardOrigin } from "@/lib/bth-card-origin.functions";
import { bthPlayerCardMeta } from "@/lib/bth-player-card";

export const Route = createFileRoute("/bth-embed")({
  staticData: { sitemap: false },
  loader: async ({ context }) => {
    const [, origin] = await Promise.all([context.queryClient.ensureQueryData(royalConfigQuery), getBthCardOrigin()]);
    return { origin };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: "تضمين البث المباشر — ALMOGHANI LIVE" },
      { name: "description", content: "مشغل مضمّن لبث المغني المباشر لعرضه داخل المواقع والصفحات الأخرى." },
      { property: "og:title", content: "تضمين البث المباشر — ALMOGHANI LIVE" },
      { property: "og:description", content: "مشغل مضمّن لبث المغني المباشر." },
      { property: "og:type", content: "website" },
      ...bthPlayerCardMeta(loaderData?.origin),
      { name: "robots", content: "noindex,nofollow" },
    ],
    links: [{ rel: "canonical", href: "https://almoghani.net/bth-embed" }],
  }),
  component: BthEmbedPage,
});

function BthEmbedPage() {
  const { data: platform } = useSuspenseQuery(royalConfigQuery);
  const session = useBthSession();
  const viewerRef = useRef<{ stop: () => void } | null>(null);
  const [stream, setStream] = useState<BthStream | null>(null);
  const [remoteMedia, setRemoteMedia] = useState<MediaStream | null>(null);
  const [muted, setMuted] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [, setPlaybackState] = useState<BthPlaybackState>("idle");

  const stopViewer = useCallback(() => {
    viewerRef.current?.stop();
    viewerRef.current = null;
    setRemoteMedia(null);
  }, []);

  const loadPublicBroadcast = useCallback(async () => {
    const { data } = await supabase
      .from("site_settings")
      .select("value")
      .eq("key", "bth_public_stream")
      .maybeSingle();
    const normalized = normalizeBthPublicBroadcast(data?.value);
    setBthPublicState(normalized);
    stopViewer();
    if (!normalized || !normalized.active) {
      setStream(null);
      return;
    }
    if (normalized.mode === "link") {
      const host = typeof window === "undefined" ? "almoghani.net" : window.location.hostname;
      const parsed = parseBthStream(normalized.sourceUrl, host, true);
      if (parsed.ok) {
        setMuted(parsed.stream.kind === "embed");
        setStream(parsed.stream);
        setRefreshKey((k) => k + 1);
      } else {
        setStream(null);
      }
      return;
    }
    setStream(null);
    setMuted(false);
    viewerRef.current = startBthViewer(normalized.sessionId, {
      onStream: (media) => {
        setRemoteMedia(media);
      },
      onEnded: () => {
        setRemoteMedia(null);
        setBthPublicState({ active: false, updatedAt: new Date().toISOString() });
      },
      onError: () => {
        setRemoteMedia(null);
      },
    });
  }, [stopViewer]);

  useEffect(() => {
    setBthPageMounted(true);
    void loadPublicBroadcast();
    const ch = supabase
      .channel(BTH_NOTIFY_CHANNEL, { config: { broadcast: { self: false } } })
      .on("broadcast", { event: "public-refresh" }, () => {
        void loadPublicBroadcast();
      })
      .subscribe();
    return () => {
      void supabase.removeChannel(ch);
      stopViewer();
      setBthPageMounted(false);
    };
  }, [loadPublicBroadcast, stopViewer]);

  const handleMutedChange = (nextMuted: boolean) => {
    setMuted(nextMuted);
    if (stream && stream.kind === "embed" && !stream.canJsMute) {
      const host = typeof window === "undefined" ? "almoghani.net" : window.location.hostname;
      const parsed = parseBthStream(stream.sourceUrl, host, nextMuted);
      if (parsed.ok) {
        setStream(parsed.stream);
        setRefreshKey((k) => k + 1);
      }
    }
  };

  const handleRefresh = () => {
    if (stream) {
      setRefreshKey((k) => k + 1);
      return;
    }
    void loadPublicBroadcast();
  };

  const { publicState } = session;
  const viewerCount = getBthLiveViewerCount(session);
  const isPublicLive = Boolean(publicState?.active);
  const screenSharing = Boolean(remoteMedia && publicState?.active && publicState.mode === "webrtc" && publicState.source === "screen");
  const mediaLabel = publicState?.active ? publicState.label : "بث مباشر";

  return (
    <main className="bth-embed-shell bth-studio-royal" style={royalThemeStyle(platform)} dir="rtl">
      <BthPlayer
        embedMode
        showFrame={false}
        stream={stream}
        mediaStream={remoteMedia}
        screenSharing={screenSharing}
        mediaLabel={mediaLabel}
        isLocalPreview={false}
        isAudienceLive={isPublicLive}
        viewerCount={viewerCount}
        minimized={false}
        onMinimizedChange={() => {}}
        refreshKey={refreshKey}
        muted={muted}
        onToggleMute={() => handleMutedChange(!muted)}
        onMutedChange={handleMutedChange}
        onRefresh={handleRefresh}
        onStateChange={setPlaybackState}
      />
    </main>
  );
}