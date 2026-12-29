import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import documentHtml from "./document.html?raw";
import {
  deleteAleem1PanelLead, getAleem1State, lockAleem1Panel, saveAleem1State, setAleem1PanelPin, submitAleem1Lead, unlockAleem1Panel,
} from "./gate.functions";
import { encodeAleem1Bootstrap } from "./storage";

type Initial = { unlocked: boolean; state: string | null; leads: unknown[] };
type Message = { type?: unknown; requestId?: unknown; pin?: unknown; value?: unknown; lead?: unknown; id?: unknown };

const POLICY =
  `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src data: blob: https:; frame-src https://maps.google.com https://www.google.com; connect-src 'none'; form-action 'none'; base-uri 'none'">`;

export function Aleem1Page({ initial }: { initial: Initial }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const initialRef = useRef(initial);
  const [srcDoc, setSrcDoc] = useState<string | null>(null);
  const unlock = useServerFn(unlockAleem1Panel);
  const lock = useServerFn(lockAleem1Panel);
  const save = useServerFn(saveAleem1State);
  const setPin = useServerFn(setAleem1PanelPin);
  const sendLead = useServerFn(submitAleem1Lead);
  const removeLead = useServerFn(deleteAleem1PanelLead);
  const refresh = useServerFn(getAleem1State);

  useEffect(() => {
    const bootstrap = `<script>window.aleem1Initial=${encodeAleem1Bootstrap(initialRef.current)};</script>`;
    setSrcDoc(documentHtml.replace("<head>", `<head>${POLICY}${bootstrap}`));

    const post = (data: Record<string, unknown>) => frame.current?.contentWindow?.postMessage(data, "*");
    const receive = (event: MessageEvent<unknown>) => {
      if (event.source !== frame.current?.contentWindow) return;
      const data = event.data as Message | null;
      if (!data || typeof data !== "object" || typeof data.type !== "string") return;
      const requestId = typeof data.requestId === "string" && data.requestId.length <= 64 ? data.requestId : null;
      if (!requestId) return;
      const reply = (work: Promise<Record<string, unknown>>) =>
        void work
          .then((result) => post({ type: "aleem1:result", requestId, ...result }))
          .catch(() => post({ type: "aleem1:result", requestId, ok: false, error: "save_failed" }));
      const str = (value: unknown) => (typeof value === "string" ? value : "");
      switch (data.type) {
        case "aleem1:unlock": return reply(unlock({ data: { pin: str(data.pin) } }));
        case "aleem1:lock": return reply(lock());
        case "aleem1:save": return reply(save({ data: { value: str(data.value) } }));
        case "aleem1:set-pin": return reply(setPin({ data: { pin: str(data.pin) } }));
        case "aleem1:lead": return reply(sendLead({ data: data.lead }));
        case "aleem1:delete-lead": return reply(removeLead({ data: { id: str(data.id) } }));
        default: return;
      }
    };
    // When a visitor returns to the tab, show the owner's latest saved edits without a manual reload.
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      void refresh().then((latest) => post({ type: "aleem1:state", state: latest.state })).catch(() => undefined);
    };
    window.addEventListener("message", receive);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("message", receive);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [lock, refresh, removeLead, save, sendLead, setPin, unlock]);

  if (!srcDoc) return <div className="fixed inset-0 flex items-center justify-center bg-background text-foreground" dir="rtl">جارٍ فتح الصفحة…</div>;
  return (
    <iframe
      ref={frame}
      title="شركة عليم العقارية"
      srcDoc={srcDoc}
      sandbox="allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads"
      className="fixed inset-0 z-40 h-dvh w-full border-0 bg-background"
    />
  );
}
