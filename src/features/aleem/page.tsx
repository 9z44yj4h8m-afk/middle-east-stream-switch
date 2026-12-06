import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import documentHtml from "./document.html?raw";
import { lockAleemPanel, unlockAleemPanel } from "./gate.functions";
import { ALEEM_STORAGE_KEY, encodeAleemState, isAleemLock, readAleemSave, readAleemUnlock } from "./storage";

export function AleemPage({ initialPanelHtml }: { initialPanelHtml: string | null }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [document, setDocument] = useState<string | null>(null);
  const unlockPanel = useServerFn(unlockAleemPanel);
  const lockPanel = useServerFn(lockAleemPanel);
  const initialPanelRef = useRef(initialPanelHtml);

  useEffect(() => {
    let saved: string | null = null;
    try {
      saved = window.localStorage.getItem(ALEEM_STORAGE_KEY);
      if (saved && !readAleemSave({ type: "aleem:save", value: saved })) saved = null;
    } catch { /* Storage can be unavailable in private browsing. */ }
    const bootstrap = `<script>window.aleemInitialState=${encodeAleemState(saved)};window.aleemInitialPanel=${encodeAleemState(initialPanelRef.current)};</script>`;
    const policy = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline' https://fonts.googleapis.com https://cdnjs.cloudflare.com; font-src https://fonts.gstatic.com https://cdnjs.cloudflare.com; img-src 'self' data: blob: https:; frame-src https://www.openstreetmap.org; connect-src 'none'; form-action 'none'; base-uri 'none'">`;
    setDocument(documentHtml.replace("<head>", `<head>${policy}${bootstrap}`));
    const receive = (event: MessageEvent<unknown>) => {
      if (event.source !== frame.current?.contentWindow) return;
      const pin = readAleemUnlock(event.data);
      if (pin) {
        void unlockPanel({ data: { pin } })
          .then((result) => {
            frame.current?.contentWindow?.postMessage({ type: "aleem:unlock-result", ok: result.ok, dashboardHtml: result.dashboardHtml }, "*");
          })
          .catch(() => {
            frame.current?.contentWindow?.postMessage({ type: "aleem:unlock-result", ok: false, dashboardHtml: null }, "*");
          });
        return;
      }
      if (isAleemLock(event.data)) {
        void lockPanel()
          .finally(() => {
            frame.current?.contentWindow?.postMessage({ type: "aleem:locked" }, "*");
          });
        return;
      }
      const value = readAleemSave(event.data);
      if (!value) return;
      try { window.localStorage.setItem(ALEEM_STORAGE_KEY, value); } catch { /* Leave the current session usable. */ }
    };
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, [lockPanel, unlockPanel]);

  if (!document) return <div className="fixed inset-0 flex items-center justify-center bg-background text-foreground" dir="rtl">جارٍ فتح عليم…</div>;
  return <iframe ref={frame} title="شركة عليم العقارية" srcDoc={document} sandbox="allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox" className="fixed inset-0 z-40 h-dvh w-full border-0 bg-background" />;
}