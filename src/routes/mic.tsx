import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { VoicePinGate } from "@/components/admin/voice-pin-gate";
import { MicVoiceChanger } from "@/components/admin/mic-voice-changer";
import { royalThemeStyle } from "@/components/royal-home";
import { SiteLiveTicker } from "@/components/site-live-chrome";
import { resolveRouteBrand, royalLogoShapeRadius } from "@/lib/royal-config";
import { royalConfigQuery } from "@/lib/royal-config-query";

export const Route = createFileRoute("/mic")({
  staticData: { sitemap: false },
  ssr: false,
  loader: ({ context }) => context.queryClient.ensureQueryData(royalConfigQuery),
  head: () => ({ meta: [
    { title: "تحويل الصوت — المغني لايف" },
    { name: "description", content: "حوّل صوتك من المايك إلى صوت بنت مباشرة وسجّله." },
    { property: "og:title", content: "تحويل الصوت — المغني لايف" },
    { property: "og:description", content: "مغيّر صوت مباشر من المايك داخل لوحة الأصوات." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  component: MicRoute,
});

function MicRoute() {
  const { data: platform } = useSuspenseQuery(royalConfigQuery);
  const micLogo = resolveRouteBrand(platform, "/mic").headerLogo;
  return (
    <div className="royal-app royal-surface min-h-screen" style={royalThemeStyle(platform)} dir="rtl">
      <SiteLiveTicker config={platform} position="above-header" />
      <SiteLiveTicker config={platform} position="below-header" />
      <VoicePinGate>
        <MicPage logo={micLogo} logoShape={platform.logoShape} />
      </VoicePinGate>
    </div>
  );
}

function MicPage({ logo, logoShape }: { logo: string; logoShape: "circle" | "rounded" | "free" }) {
  return <div dir="rtl" className="min-h-screen overflow-y-auto bg-background p-4">
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-2">
        {logo && <img src={logo} alt="" className="h-8 w-8 object-cover" style={{ borderRadius: royalLogoShapeRadius(logoShape) }} />}
        <Link to="/22" className="text-sm font-bold text-primary">→ رجوع للوحة الأصوات</Link>
      </div>
      <Link to="/admin" className="text-xs font-semibold text-muted-foreground hover:text-primary">لوحة التحكم الشاملة</Link>
    </div>
    <MicVoiceChanger />
  </div>;
}
