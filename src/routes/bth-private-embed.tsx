import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { AdminPasswordLogin } from "@/components/admin/password-login";
import { useMember } from "@/components/member-provider";
import { BthPlayer } from "@/components/bth-player";
import { checkBthOwner } from "@/lib/bth-broadcast.functions";
import { getPrivateBroadcast } from "@/lib/bth-private.functions";

export const Route = createFileRoute("/bth-private-embed")({
  ssr: false,
  staticData: { sitemap: false },
  head: () => ({ meta: [
    { title: "المشاهدة الخاصة — المغني" },
    { name: "description", content: "شاشة مشاهدة خاصة بدخول مالك الموقع." },
    { property: "og:title", content: "المشاهدة الخاصة — المغني" },
    { property: "og:description", content: "شاشة خاصة بالمالك، غير متاحة للجمهور." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex,nofollow" },
  ] }),
  component: PrivateEmbed,
});

function PrivateEmbed() {
  const { user, ready } = useMember();
  const checkOwner = useServerFn(checkBthOwner);
  const getPlayback = useServerFn(getPrivateBroadcast);
  const owner = useQuery({ queryKey: ["private-broadcast-owner", user?.id], queryFn: () => checkOwner(), enabled: ready && Boolean(user), retry: false });
  const playback = useQuery({ queryKey: ["private-broadcast-playback", user?.id], queryFn: () => getPlayback(), enabled: ready && Boolean(user) && owner.data?.isAdmin === true, retry: false, gcTime: 0 });
  const [muted, setMuted] = useState(true);
  const [minimized, setMinimized] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  if (!ready || (user && owner.isPending)) return <div className="bth-studio" role="status">جارٍ التحقق من دخول المالك…</div>;
  if (!user || !owner.data?.isAdmin) return <div className="bth-studio"><AdminPasswordLogin /></div>;
  return <main className="bth-studio" dir="rtl">
    <h1 className="text-center text-xl font-bold py-4">المشاهدة الخاصة</h1>
    <p className="text-center text-sm mb-4">لك فقط؛ لا يغيّر بث المتابعين.</p>
    {playback.isPending && <p role="status">جارٍ تجهيز المشاهدة…</p>}
    {playback.isError && <p role="alert">تعذّر تجهيز المشاهدة الخاصة؛ حاول التحديث.</p>}
    <BthPlayer stream={playback.data ? { kind: "video", provider: "direct", label: "المشاهدة الخاصة", streamUrl: playback.data.playbackUrl, sourceUrl: playback.data.playbackUrl } : null}
      mediaStream={null} minimized={minimized} onMinimizedChange={setMinimized} muted={muted} onToggleMute={() => setMuted((value) => !value)} onMutedChange={setMuted}
      refreshKey={refreshKey} onRefresh={() => { setRefreshKey((value) => value + 1); void playback.refetch(); }} onStateChange={() => {}} />
  </main>;
}
