import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight, Monitor, ShieldCheck, SlidersHorizontal, Smartphone } from "lucide-react";
import { royalConfigQuery } from "@/lib/royal-config-query";
import { useCatalog } from "@/lib/site-config";
import {
  getSiteTemplate,
  isShowcaseTemplateId,
  siteTemplates,
  type ShowcaseTemplateId,
} from "@/lib/site-templates";
import { SiteTemplateRenderer } from "./studio-glass-app";
import "./site-templates.css";

export function DesignShowcase({ initialTemplate }: { initialTemplate?: string }) {
  const { data: config } = useSuspenseQuery(royalConfigQuery);
  const catalog = useCatalog();
  const [activeId, setActiveId] = useState<ShowcaseTemplateId>(() =>
    isShowcaseTemplateId(initialTemplate) ? initialTemplate : "shahid-cinema",
  );
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const active = getSiteTemplate(activeId);

  return (
    <div className="st-showcase-shell" dir="rtl">
      <header className="st-switcher-bar" aria-label="شريط اختيار القالب للمعاينة">
        <div className="st-switcher-inner">
          <div className="st-switcher-pills" role="group" aria-label="القوالب المتاحة">
            {siteTemplates.map((template) => (
              <button
                key={template.id}
                type="button"
                className="st-switcher-pill"
                aria-pressed={activeId === template.id}
                onClick={() => setActiveId(template.id)}
              >
                <span
                  className="st-swatch-dot"
                  style={{ background: template.theme.primary }}
                  aria-hidden="true"
                />
                <span>{template.number} · {template.name}</span>
              </button>
            ))}
          </div>

          <div className="st-switcher-controls">
            <div className="st-device-toggle" role="group" aria-label="مقاس العرض">
              <button
                type="button"
                aria-pressed={device === "desktop"}
                onClick={() => setDevice("desktop")}
              >
                <Monitor size={14} />
                كمبيوتر
              </button>
              <button
                type="button"
                aria-pressed={device === "mobile"}
                onClick={() => setDevice("mobile")}
              >
                <Smartphone size={14} />
                جوال
              </button>
            </div>

            <Link
              to="/platform-admin"
              search={{ applyTemplate: active.id }}
              className="st-switcher-pill"
            >
              <SlidersHorizontal size={14} />
              تجربة في اللوحة
            </Link>

            <Link to="/" className="st-switcher-pill">
              <ArrowRight size={14} />
              الموقع الحالي
            </Link>
          </div>
        </div>

        <div className="st-switcher-note">
          <span>
            <strong style={{ color: "#fff" }}>{active.name}</strong> ({active.styleLabel}) —{" "}
            {active.description}
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "#86efac" }}>
            <ShieldCheck size={14} />
            معاينة فقط · لم يتغيّر موقعك الحالي ولم يتم النشر
          </span>
        </div>
      </header>

      {device === "mobile" ? (
        <div className="st-stage-mobile">
          <div className="st-phone-frame">
            <SiteTemplateRenderer
              templateId={active.id}
              config={config}
              catalog={catalog}
              themeOverride={active.theme}
            />
          </div>
        </div>
      ) : (
        <SiteTemplateRenderer
          templateId={active.id}
          config={config}
          catalog={catalog}
          themeOverride={active.theme}
        />
      )}
    </div>
  );
}