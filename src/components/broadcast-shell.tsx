import { useQuery } from "@tanstack/react-query";
import { useSiteConfig } from "@/lib/site-config";
import { Link, useRouterState } from "@tanstack/react-router";
import { ChevronLeft, Radio, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { royalConfigQuery } from "@/lib/royal-config-query";
import { resolveRouteBrand } from "@/lib/royal-config";

export function BroadcastWordmark({ compact = false }: { compact?: boolean }) {
  const { data } = useSiteConfig();
  const { data: platform } = useQuery(royalConfigQuery);
  const path = useRouterState({ select: (s) => s.location.pathname });
  const logoSrc = platform ? resolveRouteBrand(platform, path).headerLogo : "";
  const name = data?.texts.siteName?.trim() || "ALMOGHANI LIVE";
  const cut = name.lastIndexOf(" ");
  const first = cut > 0 ? name.slice(0, cut) : name;
  const last = cut > 0 ? name.slice(cut) : "";
  return <span className={`broadcast-brand ${compact ? "broadcast-brand-compact" : ""}`} dir="ltr">{logoSrc && <img src={logoSrc} alt="" className={compact ? "h-6 w-6 rounded object-contain me-1.5 inline-block align-middle" : "h-8 w-8 rounded object-contain me-2 inline-block align-middle"} />}<span>{first}<Radio className="brand-signal" aria-hidden="true" /></span><small>{last.trim() || "LIVE"} PLAY ▸</small></span>;
}

export function BroadcastHeader() {
  const path = useRouterState({ select: s => s.location.pathname });
  if (path === "/" || path === "/live" || path.startsWith("/channels/")) return null;
  return <header className="broadcast-site-header"><Link to="/" aria-label="ALMOGHANI LIVE"><BroadcastWordmark /></Link><Button asChild variant="outline" className="broadcast-search-link"><Link to="/live"><span>ابحث عن القنوات والبرامج…</span><Search /></Link></Button><Link to="/" className="broadcast-mini-brand"><BroadcastWordmark compact /></Link></header>;
}

export function BroadcastFooter() {
  return <footer className="broadcast-footer"><Link to="/" aria-label="ALMOGHANI LIVE"><BroadcastWordmark compact /></Link><Button asChild variant="broadcast" className="contact-cta"><Link to="/contact">للتواصل<ChevronLeft /></Link></Button></footer>;
}