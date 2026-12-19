import { useEffect, useRef, useState } from "react";
import { Languages } from "lucide-react";
import { createLanguageDom, readSiteLanguage, type SiteLanguage } from "@/lib/site-language-dom";
import "./site-language-control.css";

export function SiteLanguageControl() {
  const [language, setLanguage] = useState<SiteLanguage>("ar");
  const [ready, setReady] = useState(false);
  const apply = useRef<(next: SiteLanguage) => void>(() => {});
  useEffect(() => {
    let alive = true;
    let cleanup = () => {};
    void import("@/lib/ui-translations.json").then(({ default: dictionary }) => {
      if (!alive) return;
      const controller = createLanguageDom(document, dictionary);
      const frames = new Map<HTMLIFrameElement, ReturnType<typeof createLanguageDom>>();
      let current = readSiteLanguage(document.cookie);
      const syncFrame = (frame: HTMLIFrameElement) => {
        try {
          const doc = frame.contentDocument;
          if (doc?.documentElement && !frame.closest("[data-no-translate],.ai-output-iframe")) {
            let child = frames.get(frame);
            if (!child) { child = createLanguageDom(doc, dictionary); frames.set(frame, child); }
            child.setLanguage(current);
          }
        } catch { /* External video/web pages retain their own language. */ }
        // Only our explicitly marked opaque-origin srcdoc receives public UI labels.
        if (frame.hasAttribute("data-site-language-frame")) frame.contentWindow?.postMessage({ type: "almoghani:language", language: current, dictionary }, "*");
      };
      const syncFrames = () => {
        for (const [frame, child] of frames) if (!frame.isConnected) { child.destroy(); frames.delete(frame); }
        document.querySelectorAll("iframe").forEach(syncFrame);
      };
      const frameLoad = (event: Event) => {
        if (event.target instanceof HTMLIFrameElement) {
          frames.get(event.target)?.destroy(); frames.delete(event.target); syncFrame(event.target);
        }
      };
      const frameReady = (event: MessageEvent) => {
        if (event.data?.type !== "almoghani:language-ready") return;
        document.querySelectorAll<HTMLIFrameElement>("iframe[data-site-language-frame]").forEach((frame) => { if (frame.contentWindow === event.source) syncFrame(frame); });
      };
      const observer = new MutationObserver((records) => {
        if (records.some((record) => Array.from(record.addedNodes).some((node) => node instanceof Element && (node.tagName === "IFRAME" || node.querySelector("iframe"))))) syncFrames();
      });
      observer.observe(document.body, { childList: true, subtree: true });
      document.addEventListener("load", frameLoad, true);
      window.addEventListener("message", frameReady);
      apply.current = (next) => {
        current = next;
        document.cookie = `almoghani_language=${next}; Path=/; Max-Age=31536000; SameSite=Lax; Secure`;
        controller.setLanguage(next); syncFrames(); setLanguage(next);
      };
      controller.setLanguage(current); syncFrames(); setLanguage(current); setReady(true);
      cleanup = () => { controller.destroy(); frames.forEach((child) => child.destroy()); observer.disconnect(); document.removeEventListener("load", frameLoad, true); window.removeEventListener("message", frameReady); };
    });
    return () => { alive = false; cleanup(); };
  }, []);
  return <nav className="site-language-control" aria-label="Language / اللغة" data-no-translate="true" dir="ltr">
    <Languages size={17} aria-hidden="true" />
    <button type="button" lang="ar" disabled={!ready} aria-pressed={language === "ar"} onClick={() => apply.current("ar")}>العربية</button>
    <button type="button" lang="en" disabled={!ready} aria-pressed={language === "en"} onClick={() => apply.current("en")}>English</button>
  </nav>;
}