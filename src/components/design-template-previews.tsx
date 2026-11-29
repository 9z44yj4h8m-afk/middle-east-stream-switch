import type { ReactNode } from "react";
import {
  ArrowLeft,
  ChevronLeft,
  Crown,
  Film,
  Home,
  LayoutGrid,
  Play,
  Search,
  Sparkles,
  Tv,
} from "lucide-react";
import {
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
  { title: "الرياضة", image: stadiumImage },
  { title: "الأخبار", image: newsImage },
  { title: "الإسلامية", image: mosqueImage },
];

const channels = [
  { name: "MBC 1", group: "سعودية" },
  { name: "الجزيرة", group: "إخبارية" },
  { name: "العربية", group: "إخبارية" },
  { name: "روتانا سينما", group: "أفلام" },
];

const pageIcons = { home: Home, channels: Tv, sections: LayoutGrid };

type NavigationProps = {
  page: TemplatePage;
  interactive: boolean;
  onPageChange?: ((page: TemplatePage) => void) | undefined;
};

function BrandMark() {
  return (
    <div className="dt2-brand" dir="ltr">
      <span className="dt2-brand-mark">
        <Crown size={15} />
      </span>
      <span>
        ALMOGHANI <small>LIVE</small>
      </span>
    </div>
  );
}

function Navigation({
  page,
  interactive,
  onPageChange,
  className = "",
  icons = false,
}: NavigationProps & { className?: string; icons?: boolean }) {
  return (
    <nav className={`dt2-nav ${className}`} aria-label="صفحات المعاينة">
      {templatePages.map((item) => {
        const Icon = pageIcons[item.id];
        const content = (
          <>
            {icons && <Icon size={14} />}
            <span>{item.label}</span>
          </>
        );
        return interactive ? (
          <button
            key={item.id}
            type="button"
            aria-pressed={page === item.id}
            onClick={() => onPageChange?.(item.id)}
          >
            {content}
          </button>
        ) : (
          <span key={item.id} data-active={page === item.id}>
            {content}
          </span>
        );
      })}
    </nav>
  );
}

function PlayButton() {
  return (
    <span className="dt2-play">
      <Play size={20} fill="currentColor" />
    </span>
  );
}

function PageHeading({ eyebrow, centered = false }: { eyebrow: string; centered?: boolean }) {
  return (
    <div className={`dt2-page-heading ${centered ? "dt2-centered" : ""}`}>
      <p>{eyebrow}</p>
      <h3>{eyebrow === "مكتبة القنوات" ? "اختر قناتك المفضلة" : "أقسام الموقع"}</h3>
    </div>
  );
}

function ChannelList({ className = "" }: { className?: string }) {
  return (
    <div className={`dt2-channel-list ${className}`}>
      {channels.map((channel) => (
        <div className="dt2-channel-row" key={channel.name}>
          <span className="dt2-channel-icon">
            <Tv size={13} />
          </span>
          <span>
            <strong>{channel.name}</strong>
            <small>{channel.group}</small>
          </span>
          <Play size={11} />
        </div>
      ))}
    </div>
  );
}

function MajlisHome() {
  return (
    <>
      <div className="dt2-majlis-title">
        <p>مساحتك الخاصة للمشاهدة</p>
        <h3>المغني، بهيبة المجلس.</h3>
      </div>
      <div className="dt2-majlis-screen">
        <img src={arenaImage} alt="استوديو المغني" />
        <PlayButton />
        <div>
          <strong>شاشة المغني</strong>
          <span>ابدأ المشاهدة</span>
        </div>
      </div>
      <div className="dt2-majlis-category-row">
        {categories.map((category) => (
          <div key={category.title}>
            <img src={category.image} alt="" />
            <strong>{category.title}</strong>
            <ChevronLeft size={12} />
          </div>
        ))}
      </div>
    </>
  );
}

function MajlisChannels() {
  return (
    <>
      <PageHeading eyebrow="مكتبة القنوات" centered />
      <div className="dt2-majlis-screen dt2-majlis-channel-screen">
        <img src={arenaImage} alt="" />
        <PlayButton />
        <div>
          <strong>المشغّل يظهر هنا</strong>
          <span>اختر قناة من الأسفل</span>
        </div>
      </div>
      <ChannelList className="dt2-majlis-channel-grid" />
    </>
  );
}

function MajlisSections() {
  return (
    <>
      <PageHeading eyebrow="أقسام الموقع" centered />
      <div className="dt2-majlis-sections">
        {[...categories, { title: "الترفيه", image: arenaImage }].map((item) => (
          <div key={item.title}>
            <img src={item.image} alt="" />
            <span>
              <strong>{item.title}</strong>
              <ChevronLeft size={13} />
            </span>
          </div>
        ))}
      </div>
    </>
  );
}

function MajlisLayout({ page, navigation, mobileNavigation }: LayoutProps) {
  return (
    <div className="dt2-majlis-layout">
      <header className="dt2-majlis-header">
        <BrandMark />
        {navigation}
        <span className="dt2-search">
          <Search size={13} />
        </span>
      </header>
      <main className="dt2-majlis-content">
        {page === "home" ? (
          <MajlisHome />
        ) : page === "channels" ? (
          <MajlisChannels />
        ) : (
          <MajlisSections />
        )}
      </main>
      {mobileNavigation}
    </div>
  );
}

function PlatformHome() {
  return (
    <>
      <div className="dt2-platform-title">
        <div>
          <p>لوحة المشاهدة</p>
          <h3>القنوات أمامك، بلا تشتيت.</h3>
        </div>
        <span>
          تصفح الكل <ArrowLeft size={12} />
        </span>
      </div>
      <div className="dt2-platform-dashboard">
        <div className="dt2-platform-player">
          <img src={stadiumImage} alt="القنوات الرياضية" />
          <PlayButton />
          <div>
            <small>مساحة المشغّل</small>
            <strong>شاهد ما تختاره</strong>
          </div>
        </div>
        <div className="dt2-platform-quick">
          <p>وصول سريع</p>
          {channels.slice(0, 3).map((channel, index) => (
            <div key={channel.name}>
              <span>0{index + 1}</span>
              <strong>{channel.name}</strong>
              <Play size={10} />
            </div>
          ))}
        </div>
      </div>
      <div className="dt2-platform-ticker">
        <span>الأقسام</span>
        {categories.map((category) => (
          <strong key={category.title}>{category.title}</strong>
        ))}
      </div>
    </>
  );
}

function PlatformChannels() {
  return (
    <>
      <PageHeading eyebrow="مكتبة القنوات" />
      <div className="dt2-platform-channels">
        <div className="dt2-platform-player">
          <img src={arenaImage} alt="" />
          <PlayButton />
          <div>
            <small>مساحة المشغّل</small>
            <strong>جاهز للمشاهدة</strong>
          </div>
        </div>
        <ChannelList />
      </div>
    </>
  );
}

function PlatformSections() {
  return (
    <>
      <PageHeading eyebrow="أقسام الموقع" />
      <div className="dt2-platform-section-list">
        {[...categories, { title: "الترفيه", image: arenaImage }].map((item, index) => (
          <div key={item.title}>
            <span>0{index + 1}</span>
            <img src={item.image} alt="" />
            <strong>{item.title}</strong>
            <ChevronLeft size={15} />
          </div>
        ))}
      </div>
    </>
  );
}

function PlatformLayout({ page, navigation, mobileNavigation }: LayoutProps) {
  return (
    <div className="dt2-platform-layout">
      <aside className="dt2-platform-sidebar">
        <BrandMark />
        {navigation}
        <span className="dt2-platform-side-foot">
          ALMOGHANI
          <br />
          2026
        </span>
      </aside>
      <div className="dt2-platform-main">
        <header>
          <div className="dt2-platform-mobile-brand">
            <BrandMark />
          </div>
          <span className="dt2-platform-section-label">مساحة المشاهدة</span>
          <span className="dt2-search">
            <Search size={13} />
          </span>
        </header>
        <main>
          {page === "home" ? (
            <PlatformHome />
          ) : page === "channels" ? (
            <PlatformChannels />
          ) : (
            <PlatformSections />
          )}
        </main>
      </div>
      {mobileNavigation}
    </div>
  );
}

function HorizonHome() {
  return (
    <>
      <section className="dt2-horizon-hero">
        <img src={arenaImage} alt="استوديو بث المغني" />
        <div className="dt2-horizon-shade" />
        <div className="dt2-horizon-copy">
          <p>
            <Sparkles size={12} /> تجربة المغني
          </p>
          <h3>
            المشهد يبدأ
            <br />
            من هنا.
          </h3>
          <span>
            اكتشف القنوات <PlayButton />
          </span>
        </div>
      </section>
      <div className="dt2-horizon-rail">
        {categories.map((category) => (
          <div key={category.title}>
            <img src={category.image} alt="" />
            <span>
              {category.title}
              <ChevronLeft size={12} />
            </span>
          </div>
        ))}
      </div>
    </>
  );
}

function HorizonChannels() {
  return (
    <div className="dt2-horizon-inner">
      <PageHeading eyebrow="مكتبة القنوات" />
      <div className="dt2-horizon-channel-stage">
        <img src={arenaImage} alt="" />
        <PlayButton />
        <span>اختر قناة وابدأ المشاهدة</span>
      </div>
      <div className="dt2-horizon-channel-strip">
        {channels.map((channel) => (
          <div key={channel.name}>
            <Tv size={14} />
            <strong>{channel.name}</strong>
            <small>{channel.group}</small>
          </div>
        ))}
      </div>
    </div>
  );
}

function HorizonSections() {
  return (
    <div className="dt2-horizon-inner">
      <PageHeading eyebrow="أقسام الموقع" />
      <div className="dt2-horizon-masonry">
        {[...categories, { title: "الترفيه", image: arenaImage }].map((item) => (
          <div key={item.title}>
            <img src={item.image} alt="" />
            <span>
              <strong>{item.title}</strong>
              <ArrowLeft size={14} />
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function HorizonLayout({ page, navigation, mobileNavigation }: LayoutProps) {
  return (
    <div className="dt2-horizon-layout">
      <header className="dt2-horizon-header">
        <BrandMark />
        {navigation}
        <span className="dt2-search">
          <Search size={13} />
        </span>
      </header>
      <main>
        {page === "home" ? (
          <HorizonHome />
        ) : page === "channels" ? (
          <HorizonChannels />
        ) : (
          <HorizonSections />
        )}
      </main>
      {mobileNavigation}
    </div>
  );
}

function OasisHome() {
  return (
    <>
      <div className="dt2-oasis-greeting">
        <p>أهلًا بك في المغني</p>
        <h3>ماذا تحب أن تشاهد اليوم؟</h3>
      </div>
      <div className="dt2-oasis-bento">
        <div className="dt2-oasis-welcome">
          <span>
            <Film size={18} />
          </span>
          <h4>
            كل المحتوى
            <br />
            في مكان واحد.
          </h4>
          <p>قنوات وأفلام ومسلسلات، مرتبة بطريقتك.</p>
          <strong>
            ابدأ الآن <ArrowLeft size={12} />
          </strong>
        </div>
        <div className="dt2-oasis-feature">
          <img src={stadiumImage} alt="القنوات الرياضية" />
          <PlayButton />
          <div>
            <small>اختيار اليوم</small>
            <strong>القنوات الرياضية</strong>
          </div>
        </div>
        {categories.slice(1).map((category) => (
          <div className="dt2-oasis-small-card" key={category.title}>
            <img src={category.image} alt="" />
            <span>
              {category.title}
              <ChevronLeft size={12} />
            </span>
          </div>
        ))}
      </div>
    </>
  );
}

function OasisChannels() {
  return (
    <>
      <PageHeading eyebrow="مكتبة القنوات" />
      <div className="dt2-oasis-channel-player">
        <PlayButton />
        <strong>المشغّل يظهر هنا</strong>
        <span>اختر من القنوات بالأسفل</span>
      </div>
      <ChannelList className="dt2-oasis-channel-grid" />
    </>
  );
}

function OasisSections() {
  return (
    <>
      <PageHeading eyebrow="أقسام الموقع" />
      <div className="dt2-oasis-section-bento">
        {[...categories, { title: "الترفيه", image: arenaImage }].map((item) => (
          <div key={item.title}>
            <img src={item.image} alt="" />
            <span>
              <strong>{item.title}</strong>
              <ChevronLeft size={14} />
            </span>
          </div>
        ))}
      </div>
    </>
  );
}

function OasisLayout({ page, navigation, mobileNavigation }: LayoutProps) {
  return (
    <div className="dt2-oasis-layout">
      <header className="dt2-oasis-header">
        <BrandMark />
        {navigation}
        <span className="dt2-search">
          <Search size={13} />
        </span>
      </header>
      <main>
        {page === "home" ? (
          <OasisHome />
        ) : page === "channels" ? (
          <OasisChannels />
        ) : (
          <OasisSections />
        )}
      </main>
      {mobileNavigation}
    </div>
  );
}

type LayoutProps = { page: TemplatePage; navigation: ReactNode; mobileNavigation: ReactNode };
const layouts: Record<DesignTemplateId, (props: LayoutProps) => ReactNode> = {
  majlis: MajlisLayout,
  platform: PlatformLayout,
  horizon: HorizonLayout,
  oasis: OasisLayout,
};

export function DesignTemplatePreview({
  template,
  page,
  interactive,
  compact = false,
  onPageChange,
}: {
  template: DesignTemplate;
  page: TemplatePage;
  interactive: boolean;
  compact?: boolean;
  onPageChange?: ((page: TemplatePage) => void) | undefined;
}) {
  const Layout = layouts[template.id];
  const navigation = (
    <Navigation
      page={page}
      interactive={interactive}
      onPageChange={onPageChange}
      icons={template.id === "platform"}
    />
  );
  const mobileNavigation = interactive ? (
    <Navigation
      className="dt2-mobile-nav"
      page={page}
      interactive
      onPageChange={onPageChange}
      icons
    />
  ) : null;
  return (
    <div
      className={`dt-preview dt2-preview ${template.className} dt2-${template.id} ${compact ? "dt-preview-compact dt2-compact" : ""}`}
      aria-hidden={!interactive}
    >
      <Layout page={page} navigation={navigation} mobileNavigation={mobileNavigation} />
    </div>
  );
}
