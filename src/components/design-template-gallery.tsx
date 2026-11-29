import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  Crown,
  Eye,
  Home,
  LayoutGrid,
  Monitor,
  Play,
  Radio,
  Search,
  ShieldCheck,
  Smartphone,
  Tv,
} from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import {
  DESIGN_TEMPLATE_STORAGE_KEY,
  designTemplates,
  isDesignTemplateId,
  templatePages,
  type DesignTemplate,
  type DesignTemplateId,
  type TemplatePage,
} from "@/lib/design-templates";
import arenaImage from "@/assets/broadcast-arena.jpg";
import stadiumImage from "@/assets/gold/sports-stadium.jpg";
import newsImage from "@/assets/gold/news-studio.jpg";
import mosqueImage from "@/assets/gold/islamic-mosque.jpg";

const categories = [
  { title: "القنوات الرياضية", image: stadiumImage },
  { title: "الأخبار", image: newsImage },
  { title: "القنوات الإسلامية", image: mosqueImage },
];

const channels = [
  { name: "MBC 1", group: "قنوات سعودية" },
  { name: "الجزيرة", group: "قنوات إخبارية" },
  { name: "العربية", group: "قنوات إخبارية" },
  { name: "روتانا سينما", group: "أفلام وترفيه" },
];

function BrandMark() {
  return (
    <div className="dt-brand" dir="ltr">
      <span className="dt-brand-mark">
        <Crown size={15} aria-hidden="true" />
      </span>
      <span>
        ALMOGHANI <small>LIVE</small>
      </span>
    </div>
  );
}

function HomePreview() {
  return (
    <>
      <div className="dt-home-grid">
        <div className="dt-home-copy">
          <p className="dt-eyebrow">مساحتك للمشاهدة</p>
          <h3>كل ما تحب مشاهدته، في مكان واحد.</h3>
          <p>
            القنوات والأفلام والمسلسلات مرتبة بطريقة أسهل، مع الوصول السريع إلى المحتوى الذي تريده.
          </p>
          <span className="dt-primary-action">
            استكشف القنوات <ArrowLeft size={13} />
          </span>
        </div>
        <div className="dt-visual">
          <img src={arenaImage} alt="استوديو بث المغني" />
          <span className="dt-visual-play">
            <Play size={22} fill="currentColor" />
          </span>
          <div className="dt-visual-label">
            <strong>شاشة المغني</strong>
            <small>اختر قناتك وابدأ المشاهدة</small>
          </div>
        </div>
      </div>
      <div className="dt-section-line">
        <h4>تصفح حسب اهتمامك</h4>
        <span>عرض كل الأقسام</span>
      </div>
      <div className="dt-category-grid">
        {categories.map((category) => (
          <div className="dt-category-card" key={category.title}>
            <img src={category.image} alt="" />
            <div>
              <strong>{category.title}</strong>
              <ChevronLeft size={13} />
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

function ChannelsPreview() {
  return (
    <>
      <div className="dt-page-heading">
        <p>مكتبة القنوات</p>
        <h3>اختر قناتك المفضلة</h3>
      </div>
      <div className="dt-channel-layout">
        <div className="dt-channel-player">
          <div>
            <Play size={36} />
            <strong>المشغّل يظهر هنا</strong>
            <p>اختر قناة من القائمة لبدء المشاهدة</p>
          </div>
        </div>
        <div className="dt-channel-list">
          <div className="dt-channel-list-title">القنوات المقترحة</div>
          {channels.map((channel) => (
            <div className="dt-channel-row" key={channel.name}>
              <span>
                <Tv size={14} />
              </span>
              <span>
                <strong>{channel.name}</strong>
                <small>{channel.group}</small>
              </span>
              <Play size={12} />
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

function SectionsPreview() {
  const sectionItems = [
    { title: "الرياضة", image: stadiumImage },
    { title: "الأخبار", image: newsImage },
    { title: "الإسلامية", image: mosqueImage },
    { title: "البث والترفيه", image: arenaImage },
  ];
  return (
    <>
      <div className="dt-page-heading">
        <p>كل المحتوى أمامك</p>
        <h3>أقسام الموقع</h3>
      </div>
      <div className="dt-sections-grid">
        {sectionItems.map((section) => (
          <div className="dt-section-tile" key={section.title}>
            <img src={section.image} alt="" />
            <div>
              <strong>{section.title}</strong>
              <ChevronLeft size={16} />
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

type TemplatePreviewProps = {
  template: DesignTemplate;
  page: TemplatePage;
  interactive: boolean;
  compact?: boolean;
  onPageChange?: (page: TemplatePage) => void;
};

function TemplatePreview({
  template,
  page,
  interactive,
  compact = false,
  onPageChange,
}: TemplatePreviewProps) {
  const pageIcon = { home: Home, channels: Tv, sections: LayoutGrid };
  return (
    <div
      className={`dt-preview ${template.className} ${compact ? "dt-preview-compact" : ""}`}
      aria-hidden={!interactive}
    >
      <div className="dt-topbar">
        <BrandMark />
        <nav className="dt-nav" aria-label="صفحات المعاينة">
          {templatePages.map((item) =>
            interactive ? (
              <button
                key={item.id}
                type="button"
                aria-pressed={page === item.id}
                onClick={() => onPageChange?.(item.id)}
              >
                {item.label}
              </button>
            ) : (
              <span key={item.id} data-active={page === item.id}>
                {item.label}
              </span>
            ),
          )}
        </nav>
        <span className="dt-search">
          <Search size={14} />
        </span>
      </div>
      <div className="dt-content">
        {page === "home" && <HomePreview />}
        {page === "channels" && <ChannelsPreview />}
        {page === "sections" && <SectionsPreview />}
      </div>
      {interactive && (
        <nav className="dt-mobile-nav" aria-label="التنقل في معاينة الجوال">
          {templatePages.map((item) => {
            const Icon = pageIcon[item.id];
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={page === item.id}
                onClick={() => onPageChange?.(item.id)}
              >
                <Icon size={17} />
                {item.label}
              </button>
            );
          })}
        </nav>
      )}
    </div>
  );
}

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
              موقعك، بهوية <span>تليق به.</span>
            </h1>
          </div>
          <div className="template-gallery-intro">
            <p>
              أربعة قوالب جاهزة للموقع كاملًا. افتح المعاينة، تنقّل بين الرئيسية والقنوات والأقسام،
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
                  <TemplatePreview template={template} page="home" interactive={false} compact />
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
                <TemplatePreview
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
