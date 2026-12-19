import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ExternalLink, LayoutDashboard } from "lucide-react";
import { hubSections, loadedPaths, resolveHub } from "@/lib/owner-hub";
import "./owner-hub.css";

export function OwnerHub({ sectionId, panelId }: { sectionId?: string | undefined; panelId?: string | undefined }) {
  const { section, panel } = resolveHub(sectionId, panelId);
  const [opened, setOpened] = useState<string[]>([panel.path]);
  useEffect(() => { setOpened((list) => loadedPaths(list, panel.path)); }, [panel.path]);
  const frames = loadedPaths(opened, panel.path);

  return <main dir="rtl" className="owner-panel owner-hub">
    <header className="owner-hub-head">
      <LayoutDashboard aria-hidden className="h-6 w-6 shrink-0 text-primary" />
      <div className="min-w-0">
        <h1 className="truncate text-lg font-bold">لوحة التحكم الموحدة</h1>
        <p className="truncate text-xs text-muted-foreground">كل لوحات الموقع في مكان واحد</p>
      </div>
    </header>

    <nav aria-label="أقسام لوحة التحكم" className="owner-hub-tabs">
      {hubSections.map((s) => <Link key={s.id} to="/dashboard" search={{ s: s.id }} aria-current={s.id === section.id ? "page" : undefined} className="owner-hub-tab">{s.title}</Link>)}
    </nav>

    <section aria-label={section.title} className="owner-hub-bar">
      <div className="min-w-0">
        <h2 className="truncate text-base font-bold text-primary">{section.title}</h2>
        <p className="truncate text-xs text-muted-foreground">{section.note}</p>
      </div>
      <a href={panel.path} target="_blank" rel="noreferrer" className="owner-hub-open"><ExternalLink aria-hidden className="h-4 w-4" />فتح في صفحة كاملة</a>
      <div role="group" aria-label="لوحات القسم" className="owner-hub-panels">
        {section.panels.map((p) => <Link key={p.id} to="/dashboard" search={{ s: section.id, p: p.id }} aria-current={p.id === panel.id ? "true" : undefined} className="owner-hub-chip">{p.label}</Link>)}
      </div>
    </section>

    <div className="owner-hub-stage">
      {frames.map((path) => <iframe key={path} src={path} title={path === panel.path ? panel.label : "لوحة البث"} hidden={path !== panel.path} onLoad={(e) => { try { e.currentTarget.contentDocument?.documentElement.classList.add("owner-hub-framed"); } catch { /* cross-origin page: leave it as is */ } }} allow="camera; microphone; display-capture; fullscreen; picture-in-picture; autoplay; clipboard-write" className="owner-hub-frame" />)}
    </div>
  </main>;
}
