import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";
import { RawHtmlPage } from "@/components/raw-html-page";
import { supabase } from "@/integrations/supabase/client";

type AssistantWindow = Window & { almoghaniAssistantToken?: () => Promise<string | null> };

export const Route = createFileRoute("/ai1")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "مساعد المغني الذكي — برمجة وتصميم" },
      {
        name: "description",
        content: "مساعد عربي احترافي للبرمجة وتصميم المواقع والتطبيقات، مع خطط احترافية لمنصتي X وSnapchat.",
      },
      { property: "og:title", content: "مساعد المغني الذكي — برمجة وتصميم" },
      {
        property: "og:description",
        content: "مساعد عربي احترافي للبرمجة وتصميم المواقع والتطبيقات، مع خطط احترافية لمنصتي X وSnapchat.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: function Ai1Page() {
    // The static page asks this window for the signed-in session, so it never reads stored tokens itself.
    useEffect(() => {
      const host = window as AssistantWindow;
      host.almoghaniAssistantToken = async () => (await supabase.auth.getSession()).data.session?.access_token ?? null;
      return () => {
        delete host.almoghaniAssistantToken;
      };
    }, []);
    return <RawHtmlPage src="/ai1.html" title="مساعد المغني الذكي" />;
  },
});
