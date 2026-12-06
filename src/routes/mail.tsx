import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Home } from "lucide-react";
import { RoyalLogo, royalThemeStyle } from "@/components/royal-home";
import { SiteLiveTicker } from "@/components/site-live-chrome";
import { TempMailApp } from "@/components/temp-mail-app";
import { resolveRouteBrand, royalLogoShapeRadius } from "@/lib/royal-config";
import { royalConfigQuery } from "@/lib/royal-config-query";

export const Route = createFileRoute("/mail")({
  staticData: { sitemap: true },
  loader: ({ context }) => context.queryClient.ensureQueryData(royalConfigQuery),
  head: () => ({
    meta: [
      { title: "البريد المؤقت — المغني لايف" },
      {
        name: "description",
        content: "خدمة بريد إلكتروني مؤقت مجاني وفوري لاستقبال رسائل التفعيل والرموز بأمان.",
      },
      { property: "og:title", content: "البريد المؤقت — المغني لايف" },
      {
        property: "og:description",
        content: "أنشئ بريدًا مؤقتًا بضغطة زر واستقبل رسائل التفعيل فورًا دون استخدام بريدك الحقيقي.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: MailPage,
});

function MailPage() {
  const { data: platform } = useSuspenseQuery(royalConfigQuery);
  const brand = resolveRouteBrand(platform, "/mail");
  const logoRadius = royalLogoShapeRadius(platform.logoShape);

  return (
    <div className="royal-app royal-surface temp-mail-page" style={royalThemeStyle(platform)} dir="rtl">
      <SiteLiveTicker config={platform} position="above-header" />
      <header className="temp-mail-header">
        <div className="temp-mail-header-inner">
          <Link to="/" aria-label="الرئيسية" className="temp-mail-brand">
            {brand.headerLogo ? (
              <img
                src={brand.headerLogo}
                alt={brand.appName}
                style={{
                  width: `${Math.min(44, platform.logoSize)}px`,
                  height: `${Math.min(44, platform.logoSize)}px`,
                  borderRadius: logoRadius,
                  objectFit: platform.logoShape === "free" ? "contain" : "cover",
                }}
              />
            ) : (
              <RoyalLogo config={platform} />
            )}
            <span className="temp-mail-brand-badge">البريد المؤقت</span>
          </Link>

          <Link to="/" className="temp-mail-home-link">
            <Home className="h-4 w-4" />
            <span>الرئيسية</span>
          </Link>
        </div>
      </header>
      <SiteLiveTicker config={platform} position="below-header" />
      <TempMailApp />
    </div>
  );
}