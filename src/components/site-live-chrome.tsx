import { useEffect, type CSSProperties } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouterState } from "@tanstack/react-router";
import {
  parseTickerItems,
  readRoyalLocalCache,
  resolveRouteBrand,
  ROYAL_LIVE_EVENT,
  ROYAL_LOCAL_CACHE_KEY,
  royalFontScalePercent,
  royalLogoShapeRadius,
  type BroadcastScreenSettings,
  type RoyalConfig,
  type RoyalItem,
} from "@/lib/royal-config";
import { royalConfigQuery, siteShellModeQuery } from "@/lib/royal-config-query";

/** Computes live inline style for broadcast player stages (BTH & Live) from admin Broadcast Studio settings. */
export function royalBroadcastStageStyle(
  screen: BroadcastScreenSettings | undefined,
  opts?: { minimized?: boolean; dynamicAspect?: number | null },
): CSSProperties | undefined {
  if (!screen || opts?.minimized) return undefined;
  const style: CSSProperties = {
    borderRadius: `${screen.borderRadius}px`,
    maxHeight: `${screen.playerHeight}px`,
  };
  if (screen.aspectRatio === "full") {
    style.aspectRatio = "auto";
    style.height = `${screen.playerHeight}px`;
  } else if (screen.aspectRatio === "9/16") {
    style.aspectRatio = "9 / 16";
  } else if (screen.aspectRatio === "4/3") {
    style.aspectRatio = "4 / 3";
  } else if (opts?.dynamicAspect) {
    style.aspectRatio = String(opts.dynamicAspect);
  } else {
    style.aspectRatio = "16 / 9";
  }
  if (!screen.showFrame) {
    style.border = "0";
    style.boxShadow = "none";
  }
  return style;
}

/** Live marquee ticker shared across /, /bth, /live, /100, and /mic. */
export function SiteLiveTicker({
  config,
  position,
}: {
  config: RoyalConfig | undefined;
  position: "above-header" | "below-header";
}) {
  const ticker = config?.ticker;
  if (!ticker?.enabled || ticker.position !== position) return null;
  const items = parseTickerItems(ticker.text);
  if (!items.length) return null;
  const duration = ticker.speed === "slow" ? "34s" : ticker.speed === "fast" ? "12s" : "22s";
  const content = items.join("   ✦   ");
  return (
    <div
      className="site-live-ticker"
      role="region"
      aria-label="شريط الأخبار والتنبيهات"
      dir={ticker.direction}
      style={
        {
          "--ticker-bg": ticker.bgColor,
          "--ticker-fg": ticker.textColor,
          "--ticker-duration": duration,
        } as CSSProperties
      }
    >
      <div className="site-live-ticker-track" data-dir={ticker.direction}>
        <span>{content}</span>
        <span aria-hidden="true">{content}</span>
      </div>
    </div>
  );
}

/** Live promo banners rendered at the configured placement (top / below-hero / below-player). */
export function SitePromoBanners({
  config,
  placement,
}: {
  config: RoyalConfig | undefined;
  placement: RoyalItem["placement"];
}) {
  const list = (config?.banners ?? []).filter(
    (b) => b.enabled && (b.placement ?? "below-hero") === placement,
  );
  if (!list.length) return null;
  return (
    <section className="royal-banners" aria-label="البنرات الإعلانية">
      {list.map((b) => (
        <a
          key={b.id}
          href={b.href}
          style={b.accentColor ? { borderColor: b.accentColor } : undefined}
        >
          {b.image && <img src={b.image} alt={b.title} loading="lazy" />}
          <div className="royal-banner-copy">
            <h2>{b.title}</h2>
            {b.description && <p>{b.description}</p>}
          </div>
        </a>
      ))}
    </section>
  );
}

/** Dynamically syncs CSS variables, font scale, logo metrics, PWA head tags, and cross-tab localStorage updates in real time. */
export function SiteLiveHeadSync() {
  const queryClient = useQueryClient();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { data: platform } = useQuery(royalConfigQuery);

  useEffect(() => {
    const applyConfig = (next: RoyalConfig) => {
      queryClient.setQueryData(royalConfigQuery.queryKey, next);
      queryClient.setQueryData(siteShellModeQuery.queryKey, (prev) =>
        prev ? { ...prev, platform: next } : prev,
      );
    };
    const onCustom = (event: Event) => {
      const detail = (event as CustomEvent<RoyalConfig>).detail;
      if (detail) applyConfig(detail);
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key !== ROYAL_LOCAL_CACHE_KEY) return;
      const cached = readRoyalLocalCache();
      if (cached) applyConfig(cached);
    };
    window.addEventListener(ROYAL_LIVE_EVENT, onCustom);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(ROYAL_LIVE_EVENT, onCustom);
      window.removeEventListener("storage", onStorage);
    };
  }, [queryClient]);

  useEffect(() => {
    if (!platform) return;
    const root = document.documentElement;
    const t = platform.theme;
    root.style.setProperty("--royal-bg", t.background);
    root.style.setProperty("--royal-panel", t.panel);
    root.style.setProperty("--royal-primary", t.primary);
    root.style.setProperty("--royal-secondary", t.secondary);
    root.style.setProperty("--royal-text", t.text);
    root.style.setProperty("--royal-muted", t.muted);
    root.style.setProperty("--royal-border", t.border);
    root.style.setProperty("--royal-radius", `${t.radius}px`);
    root.style.setProperty("--royal-font", t.font);
    root.style.setProperty("--royal-logo-size", `${platform.logoSize}px`);
    root.style.setProperty("--royal-logo-radius", royalLogoShapeRadius(platform.logoShape));
    const pct = royalFontScalePercent(t.fontScale);
    root.style.fontSize = pct === 100 ? "" : `${pct}%`;

    const brand = resolveRouteBrand(platform, pathname);
    const setMeta = (selector: string, attr: "content" | "href", value: string) => {
      const el = document.querySelector(selector);
      if (el && value) el.setAttribute(attr, value);
    };
    setMeta('meta[name="apple-mobile-web-app-title"]', "content", brand.shortName);
    setMeta('meta[name="theme-color"]', "content", t.background);
    if (brand.hasCustomIcon) {
      setMeta('link[rel="apple-touch-icon"]', "href", brand.appIcon);
      setMeta('link[rel="icon"]', "href", brand.favicon);
    }
    const manifestEl = document.querySelector('link[rel="manifest"]');
    if (manifestEl) {
      const base = `/api/public/app-manifest?start=${encodeURIComponent(pathname)}&v=${encodeURIComponent(brand.appName)}`;
      manifestEl.setAttribute("href", base);
    }
    if (brand.hasRouteOverride && brand.appName) {
      document.title = brand.appName;
    }
  }, [platform, pathname]);

  return null;
}