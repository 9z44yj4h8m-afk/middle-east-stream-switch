import { createFileRoute } from "@tanstack/react-router";
import { SiteTools, TOOL_IDS, type ToolId } from "@/components/site-tools";

const title = "أدوات المغني المجانية — فاحص السرعة ورابط واتساب وQR";
const description = "أدوات مجانية لزوار المغني: فاحص سرعة الإنترنت للبث، مولّد رابط واتساب ورمز QR، مولّد وسوم السيو، وأدوات للمطورين.";

export const Route = createFileRoute("/tools")({
  staticData: { sitemap: true },
  validateSearch: (search: Record<string, unknown>): { tool?: ToolId } => {
    const tool = TOOL_IDS.find((id) => id === search["tool"]);
    return tool ? { tool } : {};
  },
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: function ToolsPage() {
    return <SiteTools tool={Route.useSearch().tool ?? "speed"} />;
  },
});
