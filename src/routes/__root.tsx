import { QueryClient, QueryClientProvider, useQuery, useQueryErrorResetBoundary } from "@tanstack/react-query";
import { BroadcastHeader, BroadcastFooter } from "@/components/broadcast-shell";
import { MobileBottomNav } from "@/components/mobile-bottom-nav";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import {
  clearStaleRouterReloadKeys,
  clearModuleReloadUrl,
  isModuleLoadError,
  isNetworkLoadError,
  reloadFreshModules,
  tryRecoverModuleLoadError,
} from "@/lib/module-reload";
import { MemberProvider } from "@/components/member-provider";
import { useSiteConfig } from "@/lib/site-config";
import { sitePaletteDeclarations } from "@/lib/site-palette";
import { IosInstallBanner } from "@/components/ios-install-banner";
import { BthFloatingDock } from "@/components/bth-floating-dock";
import { SiteContentUpdates } from "@/components/site-content-updates";
import { SiteLiveHeadSync } from "@/components/site-live-chrome";
import { Toaster } from "@/components/ui/sonner";
import { getGateStatus } from "@/lib/site-gate.functions";
import { redirect } from "@tanstack/react-router";
import { royalConfigQuery, siteShellModeQuery } from "@/lib/royal-config-query";
import { defaultRoyalConfig, resolveRouteBrand } from "@/lib/royal-config";
import { SiteLanguageControl } from "@/components/site-language-control";

let gateUnlocked = false;

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  const { reset: resetQueryErrors } = useQueryErrorResetBoundary();
  const networkLoadFailed = isNetworkLoadError(error);
  const moduleLoadFailed = isModuleLoadError(error);
  const [recovering, setRecovering] = useState(moduleLoadFailed);

  useEffect(() => {
    if (!networkLoadFailed) return;
    const recover = () => {
      resetQueryErrors();
      void router.invalidate({ sync: true }).then(reset).catch(() => {});
    };
    window.addEventListener("online", recover);
    return () => window.removeEventListener("online", recover);
  }, [networkLoadFailed, resetQueryErrors, router, reset]);

  useEffect(() => {
    if (
      moduleLoadFailed &&
      tryRecoverModuleLoadError(window.location.pathname, reloadFreshModules)
    ) {
      setRecovering(true);
      return;
    }
    setRecovering(false);
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error, moduleLoadFailed]);

  if (moduleLoadFailed && recovering) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4" dir="rtl">
        <div className="max-w-md text-center">
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            جارٍ تحديث الصفحة…
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            يتم تحميل أحدث نسخة من الصفحة تلقائيًا.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4" dir="rtl">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          تعذّر تحميل الصفحة
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {moduleLoadFailed
            ? "تغيّرت ملفات الصفحة بعد تحديث جديد. اضغط تحديث الصفحة لإعادة التحميل."
            : networkLoadFailed ? "تعذّر الاتصال مؤقتًا. تأكد من اتصال الإنترنت ثم اضغط إعادة المحاولة." : "حدث خطأ أثناء فتح الصفحة. يمكنك إعادة المحاولة أو العودة للرئيسية."}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (moduleLoadFailed) {
                reloadFreshModules();
                return;
              }
              resetQueryErrors();
              void router.invalidate({ sync: true }).then(reset).catch(() => {});
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {moduleLoadFailed ? "تحديث الصفحة" : "إعادة المحاولة"}
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            الرئيسية
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  staticData: { sitemap: false },
  beforeLoad: async ({ location }) => {
    const p = location.pathname;
    if (p !== "/22") return;
    if (typeof window !== "undefined" && gateUnlocked) return;
    const { unlocked } = await getGateStatus();
    if (!unlocked) throw redirect({ to: "/unlock", search: { to: location.href } });
    if (typeof window !== "undefined") gateUnlocked = true;
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(siteShellModeQuery),
  head: ({ matches, loaderData }) => {
    const leafPath = matches[matches.length - 1]?.pathname ?? "/";
    const isRoyalHost = loaderData?.isRoyalHost ?? false;
    const platform = loaderData?.platform ?? defaultRoyalConfig;
    const brand = resolveRouteBrand(platform, leafPath, {
      isRoyalHost,
      bthOverride: loaderData?.customBthAppName ?? null,
    });
    const manifestHref = `/api/public/app-manifest?start=${encodeURIComponent(leafPath)}`;
    return ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      // Live CDNs (e.g. MBC) return 403 when a foreign Referer is sent; iPhone native video can't override it per request.
      { name: "referrer", content: "no-referrer" },
      { title: "المغني لايف" },
      { name: "description", content: "منصة عربية لمشاهدة البث المباشر داخل الموقع." },
      { name: "author", content: "المغني لايف" },
      { name: "theme-color", content: platform.theme.background },
      { name: "mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" },
      { name: "apple-mobile-web-app-title", content: brand.shortName },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "المغني لايف" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "Organization",
              "@id": "https://almoghani.net/#organization",
              name: "المغني لايف",
              alternateName: ["ALMOGHANI LIVE", "Almoghani Live", "almoghani.net"],
              url: "https://almoghani.net",
              logo: "https://almoghani.net/icon-512.png",
              email: "ahmed@almoghani.net",
              sameAs: ["https://x.com/Op430", "https://www.snapchat.com/add/Ls460g", "https://wa.me/966557073007"],
            },
            {
              "@type": "WebSite",
              "@id": "https://almoghani.net/#website",
              url: "https://almoghani.net",
              name: "المغني لايف",
              alternateName: ["ALMOGHANI LIVE", "almoghani.net"],
              inLanguage: ["ar", "en"],
              publisher: { "@id": "https://almoghani.net/#organization" },
            },
          ],
        }),
      },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      ...(brand.hasCustomIcon || isRoyalHost
        ? [{ rel: "icon", href: brand.favicon, type: "image/png" }]
        : [
            { rel: "icon", href: "/favicon-32.png", type: "image/png", sizes: "32x32" },
            { rel: "icon", href: "/favicon.png", type: "image/png" },
          ]),
      { rel: "manifest", href: manifestHref },
      { rel: "apple-touch-icon", href: brand.hasCustomIcon || isRoyalHost ? brand.appIcon : "/apple-touch-icon.png" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700;800&family=Barlow+Condensed:wght@600;700;800;900&family=Outfit:wght@600;700;800;900&family=Cairo:wght@600;700;800;900&family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&family=Amiri+Quran&family=Tajawal:wght@400;700;900&family=Almarai:wght@400;700;800&family=Noto+Kufi+Arabic:wght@400;700;900&family=Changa:wght@400;700;800&family=Readex+Pro:wght@400;700&family=El+Messiri:wght@400;700&display=swap" },
    ],
    });
  },
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <head>
        <HeadContent />
      </head>
      <body className="site-palette">
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  // /ahmed shows the owner's separate site untouched, so nothing of this site is drawn over it.
  const mirroredSite = useRouterState({ select: (state) => state.location.pathname === "/ahmed" || state.location.pathname === "/player" });
  const embeddedChat = useRouterState({ select: (state) => state.location.pathname.endsWith("/admin") || state.location.pathname === "/admin" || state.location.pathname === "/platform-admin" || state.location.pathname === "/admin_ai" || state.location.pathname === "/manage-channels" || state.location.pathname === "/iptv" || state.location.pathname === "/control" || state.location.pathname === "/" || state.location.pathname === "/live" || state.location.pathname === "/chat" || state.location.pathname === "/live-chat" || state.location.pathname === "/voice-chat" || state.location.pathname === "/22" || state.location.pathname === "/100" || state.location.pathname === "/mic" || state.location.pathname === "/ai" || state.location.pathname === "/ai1" || state.location.pathname === "/bth" || state.location.pathname === "/bth-embed" || state.location.pathname === "/bth-private-embed" || state.location.pathname === "/call" || state.location.pathname === "/bth-dashboard" || state.location.pathname === "/mail" || state.location.pathname === "/sms" || state.location.pathname === "/aleem" || state.location.pathname === "/aleem1" || state.location.pathname === "/ahmed" || state.location.pathname === "/player" || state.location.pathname === "/bein" || state.location.pathname === "/panel" || state.location.pathname === "/dashboard" || state.location.pathname === "/Share" || state.location.pathname === "/code" || state.location.pathname === "/studio" || state.location.pathname === "/html" || state.location.pathname === "/paint" || state.location.pathname === "/sport" || state.location.pathname === "/templates" || state.location.pathname === "/designs" || state.location.pathname === "/unlock" });

  useEffect(() => {
    const onPreloadError = (event: Event) => {
      if (tryRecoverModuleLoadError(window.location.pathname, reloadFreshModules)) {
        event.preventDefault();
      }
    };
    window.addEventListener("vite:preloadError", onPreloadError);
    // TanStack Router stores a permanent sessionStorage flag on Safari's generic
    // "Importing a module script failed." message; clear it once the page mounts cleanly
    // so future deploys/rebuilds can recover instead of throwing a blank-screen error.
    const cleanupTimer = window.setTimeout(() => {
      clearStaleRouterReloadKeys();
      clearModuleReloadUrl();
    }, 3000);
    return () => {
      window.removeEventListener("vite:preloadError", onPreloadError);
      window.clearTimeout(cleanupTimer);
    };
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      {mirroredSite ? null : <SiteLanguageControl />}
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <MemberProvider><SiteDesignStyle /><SiteLiveHeadSync /><SiteContentUpdates />{embeddedChat ? <Outlet /> : <><div className="broadcast-app"><BroadcastHeader /><div className="broadcast-content"><Outlet /></div><MobileBottomNav /><BroadcastFooter /></div><IosInstallBanner /></>}<BthFloatingDock /><Toaster position="top-center" dir="rtl" /></MemberProvider>
    </QueryClientProvider>
  );
}

function SiteDesignStyle() {
  const { data } = useSiteConfig();
  const { data: platform } = useQuery(royalConfigQuery);
  const shell = Route.useLoaderData();
  const palette = sitePaletteDeclarations((platform ?? shell?.platform ?? defaultRoyalConfig).theme);
  const d = data?.design;
  if (!d) return <style>{`:root{${palette}}`}</style>;
  const safe = (f?: string) => (f && /^[A-Za-z ]{2,40}$/.test(f) ? f : "");
  const body = safe(d.fontBody), heading = safe(d.fontHeading);
  const scale = typeof d.fontScale === "number" && d.fontScale >= 85 && d.fontScale <= 130 ? d.fontScale : 0;
  let extra = "";
  if (body) extra += `body,.font-sans{font-family:"${body}",sans-serif !important;}`;
  if (heading) extra += `h1,h2,h3,.font-display{font-family:"${heading}",sans-serif !important;}`;
  if (typeof d.radius === "number" && d.radius >= 0 && d.radius <= 32) extra += `.rounded-lg,.rounded-xl,.rounded-2xl,.rounded-3xl{border-radius:${d.radius}px !important;}`;
  if (scale) extra += `html{font-size:${scale}%;}`;
  return <style>{`:root{${palette}}${extra}`}</style>;
}
