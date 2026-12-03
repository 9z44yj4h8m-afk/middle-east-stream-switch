import { createFileRoute } from "@tanstack/react-router";
import { getRouterInstance } from "@tanstack/react-start";
import { liveSections } from "@/components/portal-page";
import { featuredChannels } from "@/lib/featured-channels";
import {
  isSitemapRouteIncluded,
  sitemapPathForLocation,
  sitemapStaticPaths,
  sitemapXML,
  type SitemapEntry,
} from "@/lib/sitemap";

const BASE_URL = "https://almoghani.net";

export const Route = createFileRoute("/sitemap.xml")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async () => {
        if (!BASE_URL) {
          return new Response("Sitemap domain not configured", {
            status: 503,
            headers: { "Cache-Control": "no-store" },
          });
        }
        const router = await getRouterInstance();
        const entries: SitemapEntry[] = sitemapStaticPaths(router).map((path) => ({ path }));

        const sectionRouteId = "/channels/$section";
        if (isSitemapRouteIncluded(router.routesById[sectionRouteId])) {
          for (const section of liveSections) {
            const location = router.buildLocation({
              to: "/channels/$section",
              params: { section: section.slug },
              search: () => ({}),
              hash: "",
            });
            const path = sitemapPathForLocation(router, location, sectionRouteId);
            if (path) entries.push({ path });
          }
        }

        const featuredRouteId = "/featured/$channel";
        if (isSitemapRouteIncluded(router.routesById[featuredRouteId])) {
          for (const channel of featuredChannels) {
            const location = router.buildLocation({
              to: "/featured/$channel",
              params: { channel: channel.id },
              search: () => ({}),
              hash: "",
            });
            const path = sitemapPathForLocation(router, location, featuredRouteId);
            if (path) entries.push({ path });
          }
        }

        if (entries.length === 0) {
          return new Response(
            'No pages are included in this sitemap. Check route decisions and ancestor exclusions. Setting "exclude-subtree" on the root excludes the entire site.',
            { status: 404, headers: { "Cache-Control": "no-store" } },
          );
        }
        return new Response(sitemapXML(BASE_URL, entries), {
          headers: { "Content-Type": "application/xml", "Cache-Control": "public, max-age=3600" },
        });
      },
    },
  },
});