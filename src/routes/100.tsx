import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { VoicePinGate } from "@/components/admin/voice-pin-gate";
import { VoicePanelEditor } from "@/components/admin/voice-panel-editor";
import { useMember } from "@/components/member-provider";
import { AdminPasswordLogin } from "@/components/admin/password-login";
import { royalThemeStyle } from "@/components/royal-home";
import { SiteLiveTicker } from "@/components/site-live-chrome";
import { resolveRouteBrand } from "@/lib/royal-config";
import { royalConfigQuery } from "@/lib/royal-config-query";

export const Route = createFileRoute("/100")({
  staticData: { sitemap: false },
  ssr: false,
  head: () => ({ meta: [
    { title: "لوحة خصائص الأصوات — المغني لايف" },
    { name: "description", content: "لوحة المالك لإضافة الأصوات وحذفها وتعديل تصميم ونصوص لوحة الأصوات." },
    { property: "og:title", content: "لوحة خصائص الأصوات — المغني لايف" },
    { property: "og:description", content: "إدارة أصوات ونصوص وألوان لوحة الأصوات." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  component: () => <VoicePinGate><PanelSettingsPage /></VoicePinGate>,
});

function PanelSettingsPage() {
  const { user, ready } = useMember();
  const { data: platform } = useQuery(royalConfigQuery);
  const [admin, setAdmin] = useState<boolean | null>(null);
  useEffect(() => {
    let alive = true; setAdmin(null);
    if (user) void supabase.rpc("claim_owner_admin").then(({ data }) => { if (alive) setAdmin(!!data); });
    return () => { alive = false; };
  }, [user]);
  if (!ready) return null;
  if (!user || admin === false) return <AdminPasswordLogin />;
  if (admin === null) return <div dir="rtl" className="grid min-h-screen place-items-center">جارٍ التحقق…</div>;
  const logo = platform ? resolveRouteBrand(platform, "/100").headerLogo : "";
  return (
    <div className="royal-app min-h-screen" style={platform ? royalThemeStyle(platform) : undefined} dir="rtl">
      <SiteLiveTicker config={platform} position="above-header" />
      <SiteLiveTicker config={platform} position="below-header" />
      <VoicePanelEditor logo={logo} logoShape={platform?.logoShape} />
    </div>
  );
}
