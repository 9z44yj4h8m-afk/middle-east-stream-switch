import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { siteShellModeQuery } from "@/lib/royal-config-query";
import { defaultRoyalConfig } from "@/lib/royal-config";
import { aleemPaletteCss } from "./palette";
import documentHtml from "./document.html?raw";
import { siteLanguageFrameScript } from "@/lib/site-language-dom";
import { clearAleemBookingLog, lockAleemPanel, saveAleemSiteState, submitAleemBooking, unlockAleemPanel } from "./gate.functions";
import { ALEEM_MAX_STATE_LENGTH, encodeAleemState, isAleemClearBookings, isAleemLock, readAleemBooking, readAleemSaveRequest, readAleemUnlock } from "./storage";

export function AleemPage({
  initialPanelHtml,
  initialState,
  initialBookings,
}: {
  initialPanelHtml: string | null;
  initialState: string | null;
  initialBookings: unknown[];
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const { data: shell } = useQuery(siteShellModeQuery);
  const paletteCss = aleemPaletteCss((shell?.platform ?? defaultRoyalConfig).theme);
  const [document, setDocument] = useState<string | null>(null);
  const unlockPanel = useServerFn(unlockAleemPanel);
  const lockPanel = useServerFn(lockAleemPanel);
  const saveSiteState = useServerFn(saveAleemSiteState);
  const initialPanelRef = useRef(initialPanelHtml);
  const initialStateRef = useRef(initialState);
  const initialBookingsRef = useRef(initialBookings);
  const sendBooking = useServerFn(submitAleemBooking);
  const clearBookings = useServerFn(clearAleemBookingLog);

  useEffect(() => {
    const bootstrap = `<script>window.aleemInitialState=${encodeAleemState(initialStateRef.current)};window.aleemInitialPanel=${encodeAleemState(initialPanelRef.current)};window.aleemInitialBookings=${encodeAleemState(JSON.stringify(initialBookingsRef.current))};</script>`;
    const policy = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline' https://fonts.googleapis.com https://cdnjs.cloudflare.com; font-src https://fonts.gstatic.com https://cdnjs.cloudflare.com; img-src 'self' data: blob: https:; frame-src https://www.openstreetmap.org; connect-src 'none'; form-action 'none'; base-uri 'none'">`;
    setDocument(documentHtml.replace("<head>", `<head>${policy}${bootstrap}`).replace("</head>", `<style>${paletteCss}</style></head>`).replace("</body>", `${siteLanguageFrameScript()}</body>`));
    const receive = (event: MessageEvent<unknown>) => {
      if (event.source !== frame.current?.contentWindow) return;
      const pin = readAleemUnlock(event.data);
      if (pin) {
        void unlockPanel({ data: { pin } })
          .then((result) => {
            frame.current?.contentWindow?.postMessage({ type: "aleem:unlock-result", ok: result.ok, dashboardHtml: result.dashboardHtml, bookings: result.bookings }, "*");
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
      const booking = readAleemBooking(event.data);
      if (booking) {
        void sendBooking({ data: booking })
          .then((result) => frame.current?.contentWindow?.postMessage({ type: "aleem:booking-result", ok: result.ok }, "*"))
          .catch(() => frame.current?.contentWindow?.postMessage({ type: "aleem:booking-result", ok: false }, "*"));
        return;
      }
      if (isAleemClearBookings(event.data)) {
        void clearBookings()
          .then((result) =>
            frame.current?.contentWindow?.postMessage({ type: "aleem:bookings", cleared: true, ok: result.ok, bookings: result.bookings }, "*"),
          )
          .catch(() => undefined);
        return;
      }
      if (event.data && typeof event.data === "object" && "type" in event.data && event.data.type === "aleem:save") {
        const raw = event.data as { value?: unknown; requestId?: unknown };
        const requestId = typeof raw.requestId === "string" && raw.requestId.length <= 64 ? raw.requestId : null;
        const saveReq = readAleemSaveRequest(event.data);
        if (!saveReq) {
          const error = typeof raw.value === "string" && raw.value.length > ALEEM_MAX_STATE_LENGTH ? "too_large" : "invalid";
          frame.current?.contentWindow?.postMessage({ type: "aleem:save-result", requestId, ok: false, error }, "*");
          return;
        }
        void saveSiteState({ data: { value: saveReq.value } })
          .then((result) => {
            frame.current?.contentWindow?.postMessage(
              { type: "aleem:save-result", requestId: saveReq.requestId, ok: result.ok, error: result.ok ? null : result.error },
              "*",
            );
          })
          .catch(() => {
            frame.current?.contentWindow?.postMessage(
              { type: "aleem:save-result", requestId: saveReq.requestId, ok: false, error: "save_failed" },
              "*",
            );
          });
      }
    };
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, [clearBookings, lockPanel, paletteCss, saveSiteState, sendBooking, unlockPanel]);

  if (!document) return <div className="fixed inset-0 flex items-center justify-center bg-background text-foreground" dir="rtl">جارٍ فتح عليم…</div>;
  return <iframe ref={frame} data-site-language-frame="true" title="شركة عليم العقارية" srcDoc={document} sandbox="allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads" className="fixed inset-0 z-40 h-dvh w-full border-0 bg-background" />;
}