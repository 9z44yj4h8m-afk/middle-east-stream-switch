import { Link } from "@tanstack/react-router";
import { ArrowRight, ArrowUpLeft, LayoutDashboard, Settings2, ShieldCheck } from "lucide-react";
import { findSiteAdmin, siteAdminCatalog } from "@/lib/site-admin-catalog";
import "./owner-hub.css";

export function SiteAdminHome({ siteId }: { siteId: string }) {
  const site = findSiteAdmin(siteId);
  return <main dir="rtl" className="owner-panel site-admin-home">
    <header className="site-admin-header">
      <div className="site-admin-brand"><LayoutDashboard aria-hidden="true" /><span>ALMOGHANI <small>إدارة المواقع</small></span></div>
      <Link to={site.sitePath} className="site-admin-return"><ArrowRight aria-hidden="true" size={18} />الرجوع إلى الموقع</Link>
    </header>
    <div className="site-admin-body">
      <nav aria-label="مسار اللوحة" className="site-admin-breadcrumb"><Link to="/dashboard">لوحات المواقع</Link><span>/</span><span>{site.title}</span></nav>
      <section className="site-admin-welcome">
        <div><span className="site-admin-eyebrow"><ShieldCheck size={16} aria-hidden="true" />مساحة المالك</span><h1>{`لوحة ${site.title}`}</h1><p>{site.subtitle}</p></div>
        <LayoutDashboard className="site-admin-watermark" aria-hidden="true" />
      </section>
      <div className="site-admin-info"><div><span>الموقع المرتبط بهذه اللوحة</span><strong dir="ltr">{site.sitePath === "/" ? "almoghani.net" : `almoghani.net${site.sitePath}`}</strong></div><span className="site-admin-badge">لوحة مستقلة</span></div>
      <section aria-label="أدوات إدارة الموقع" className="site-admin-tools-section">
        <h2>أدوات الإدارة</h2><p className="site-admin-section-note">افتح الأداة المطلوبة من هنا، دون عرض صفحات المشاهدة داخل اللوحة.</p>
        {site.tools.length ? <div className="site-admin-grid">{site.tools.map((tool) => <Link key={tool.path} to={tool.path} className="site-admin-tool"><span className="site-admin-tool-icon"><Settings2 aria-hidden="true" size={22} /></span><h3>{tool.title}</h3><p>{tool.description}</p><span className="site-admin-tool-action">فتح الأداة <ArrowUpLeft size={17} aria-hidden="true" /></span></Link>)}</div> : <div className="site-admin-empty"><Settings2 aria-hidden="true" /><h3>لا توجد إعدادات إدارة مستقلة حاليًا</h3><p>هذه الصفحة هي تصميم رئيسية اللوحة. أدوات الاستخدام تبقى في الموقع نفسه.</p></div>}
      </section>
      <footer className="site-admin-footer"><ShieldCheck size={16} aria-hidden="true" />أدوات الإدارة الحالية تحتفظ بحماية المالك. بعض أدوات المحتوى مشتركة بين المواقع.</footer>
    </div>
  </main>;
}

export function SiteAdminIndex() {
  return <main dir="rtl" className="owner-panel site-admin-home">
    <header className="site-admin-header"><div className="site-admin-brand"><LayoutDashboard aria-hidden="true" /><span>ALMOGHANI <small>إدارة المواقع</small></span></div></header>
    <div className="site-admin-body"><section className="site-admin-welcome"><div><span className="site-admin-eyebrow">كل موقع بلوحته</span><h1>لوحات إدارة المواقع</h1><p>اختر الموقع لفتح لوحته المستقلة.</p></div><LayoutDashboard className="site-admin-watermark" aria-hidden="true" /></section>
      <div className="site-admin-grid site-admin-index">{siteAdminCatalog.map((site, index) => <Link key={site.id} to={site.adminPath} className="site-admin-tool"><span className="site-admin-number">{String(index + 1).padStart(2, "0")}</span><h2>{site.title}</h2><p>{site.subtitle}</p><code dir="ltr">{site.adminPath}</code><span className="site-admin-tool-action">دخول اللوحة <ArrowUpLeft size={17} aria-hidden="true" /></span></Link>)}</div>
    </div>
  </main>;
}
