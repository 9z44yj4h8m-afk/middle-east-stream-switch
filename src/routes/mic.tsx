import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { VoicePinGate } from "@/components/admin/voice-pin-gate";
import { MicVoiceChanger } from "@/components/admin/mic-voice-changer";
import { royalThemeStyle } from "@/components/royal-home";
import { royalConfigQuery } from "@/lib/royal-config-query";

export const Route = createFileRoute("/mic")({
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
  return (
    <div className="royal-surface min-h-screen" style={royalThemeStyle(platform)} dir="rtl">
      <VoicePinGate>
        <MicPage />
      </VoicePinGate>
    </div>
  );
}

function MicPage() {
  return <div dir="rtl" className="min-h-screen overflow-y-auto bg-background p-4">
    <Link to="/22" className="inline-block mb-3 text-sm text-primary">→ رجوع للوحة الأصوات</Link>
    <MicVoiceChanger />
  </div>;
}
