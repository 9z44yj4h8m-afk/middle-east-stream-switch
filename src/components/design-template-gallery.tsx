import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, Check, Crown, Eye, Monitor, ShieldCheck, Smartphone } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { DesignTemplatePreview } from "@/components/design-template-previews";
import {
  DESIGN_TEMPLATE_STORAGE_KEY,
  designTemplates,
  isDesignTemplateId,
  type DesignTemplate,
  type DesignTemplateId,
  type TemplatePage,
} from "@/lib/design-templates";

export function DesignTemplateGallery() {
  const [preview, setPreview] = useState<DesignTemplate | null>(null);
  const [page, setPage] = useState<TemplatePage>("home");
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [selectedId, setSelectedId] = useState<DesignTemplateId | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(DESIGN_TEMPLATE_STORAGE_KEY);
      if (isDesignTemplateId(saved)) setSelectedId(saved);
    } catch {
      // The gallery still works when private browsing blocks local storage.
    }
  }, []);

  const openPreview = (template: DesignTemplate) => {
    setPreview(template);
    setPage("home");
    setDevice("desktop");
  };

  const selectTemplate = (template: DesignTemplate) => {
    setSelectedId(template.id);
    try {
      window.localStorage.setItem(DESIGN_TEMPLATE_STORAGE_KEY, template.id);
    } catch {
      // Keep the current selection in memory when storage is unavailable.
    }
  };

  const selectedTemplate = designTemplates.find((template) => template.id === selectedId);

  return (
    <main className="template-gallery">
      <div className="template-gallery-shell">
        <header className="template-gallery-header">
          <Link to="/" className="template-gallery-brand" aria-label="العودة إلى المغني لايف">
            <span className="template-gallery-crown">
              <Crown size={19} />
            </span>
            <span>
              <strong>ALMOGHANI</strong>
              <small>DESIGN COLLECTION</small>
            </span>
          </Link>
          <Link to="/" className="template-gallery-back">
            الموقع الحالي <ArrowLeft size={16} />
          </Link>
        </header>

        <section className="template-gallery-hero" aria-labelledby="templates-title">
          <div>
            <p className="template-gallery-kicker">مجموعة التصميم الجديد · ٠١</p>
            <h1 id="templates-title">
              أربعة أشكال، <span>وليس أربعة ألوان.</span>
            </h1>
          </div>
          <div className="template-gallery-intro">
            <p>
              كل قالب له ترتيب وتنقّل مختلف. افتح المعاينة وتنقّل بين الرئيسية والقنوات والأقسام،
              وجرّب شكل الجوال والكمبيوتر قبل أن تختار.
            </p>
            <div className="template-gallery-steps" aria-label="خطوات الاختيار">
              <span>
                <b>١</b> شاهد
              </span>
              <span>
                <b>٢</b> قارن
              </span>
              <span>
                <b>٣</b> اختر
              </span>
            </div>
          </div>
        </section>

        <section className="template-gallery-grid" aria-label="القوالب المتاحة">
          {designTemplates.map((template) => {
            const selected = selectedId === template.id;
            return (
              <article
                className={`template-card ${selected ? "template-card-selected" : ""}`}
                key={template.id}
              >
                <div className="template-card-preview">
                  <DesignTemplatePreview
                    template={template}
                    page="home"
                    interactive={false}
                    compact
                  />
                </div>
                <div className="template-card-body">
                  {selected && (
                    <span className="template-card-selected-badge">
                      <Check size={13} /> اختيارك الحالي
                    </span>
                  )}
                  <div className="template-card-heading">
                    <div>
                      <h2>
                        {template.name}
                        <small>{template.englishName}</small>
                      </h2>
                      <p className="template-card-mood">{template.mood}</p>
                    </div>
                    <span className="template-card-number">/{template.number}</span>
                  </div>
                  <p className="template-card-description">{template.description}</p>
                  <div className="template-card-features">
                    {template.features.map((feature) => (
                      <span key={feature}>{feature}</span>
                    ))}
                  </div>
                  <div className="template-card-actions">
                    <button
                      className="template-card-preview-button"
                      type="button"
                      onClick={() => openPreview(template)}
                    >
                      <Eye size={16} /> معاينة كاملة
                    </button>
                    <button
                      className="template-card-select-button"
                      type="button"
                      onClick={() => selectTemplate(template)}
                      disabled={selected}
                    >
                      <Check size={16} /> {selected ? "تم الاختيار" : "اختيار القالب"}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </section>

        <div className="template-gallery-note">
          <ShieldCheck size={20} />
          <div>
            <strong>التصميم الحالي لم يتغيّر.</strong>
            <div>
              {selectedTemplate ? `اختيارك المحفوظ هو «${selectedTemplate.name}». ` : ""}اختيار
              القالب هنا يحفظ ذوقك فقط؛ عند طلب التطبيق سننقل الشكل المختار للموقع كاملًا مع بقاء
              القنوات والمحتوى والحسابات والروابط كما هي.
            </div>
          </div>
        </div>
      </div>

      <Dialog
        open={preview !== null}
        onOpenChange={(open) => {
          if (!open) setPreview(null);
        }}
      >
        {preview && (
          <DialogContent className="template-preview-dialog">
            <div className="template-dialog-toolbar">
              <div className="template-dialog-title">
                <DialogTitle>{preview.name}</DialogTitle>
                <DialogDescription>{preview.details}</DialogDescription>
              </div>
              <div className="template-device-switch" aria-label="مقاس المعاينة">
                <button
                  type="button"
                  aria-label="كمبيوتر"
                  aria-pressed={device === "desktop"}
                  onClick={() => setDevice("desktop")}
                >
                  <Monitor size={15} />
                  <span>كمبيوتر</span>
                </button>
                <button
                  type="button"
                  aria-label="جوال"
                  aria-pressed={device === "mobile"}
                  onClick={() => setDevice("mobile")}
                >
                  <Smartphone size={15} />
                  <span>جوال</span>
                </button>
              </div>
            </div>
            <div className="template-dialog-stage">
              <div
                className={`template-dialog-device ${device === "mobile" ? "template-dialog-device-mobile dt-dialog-device-mobile" : ""}`}
              >
                <DesignTemplatePreview
                  template={preview}
                  page={page}
                  interactive
                  onPageChange={setPage}
                />
              </div>
            </div>
            <div className="template-dialog-footer">
              <p>
                <strong>
                  {selectedId === preview.id ? "هذا هو اختيارك المحفوظ." : "أعجبك هذا الاتجاه؟"}
                </strong>
                <br />
                الاختيار لا يغيّر الموقع الحالي.
              </p>
              <button
                className="template-dialog-select"
                type="button"
                onClick={() => selectTemplate(preview)}
                disabled={selectedId === preview.id}
              >
                <Check size={16} />{" "}
                {selectedId === preview.id ? "تم اختيار هذا القالب" : `اختيار «${preview.name}»`}
              </button>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </main>
  );
}
