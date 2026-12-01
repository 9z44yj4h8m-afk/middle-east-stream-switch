import { useState, type Dispatch, type SetStateAction } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Megaphone, MonitorPlay, Play, Radio, Square, Volume2, VolumeX } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { saveBthPublicBroadcast } from "@/lib/bth-broadcast.functions";
import { parseBthStream } from "@/lib/bth-stream";
import { notifyBthPublicRefresh } from "@/lib/bth-webrtc";
import { parseTickerItems, type RoyalConfig } from "@/lib/royal-config";

type Props = {
  draft: RoyalConfig;
  setDraft: Dispatch<SetStateAction<RoyalConfig>>;
  onNotice: (msg: string) => void;
};

const card = "rounded-2xl border border-border bg-card/65 p-4 sm:p-5 space-y-4 backdrop-blur-md";
const input = "h-11 w-full rounded-xl border border-border bg-background/80 px-3 text-sm text-foreground outline-none focus:border-primary";

export function StudioBroadcastAndTickerPanel({ draft, setDraft, onNotice }: Props) {
  const saveBroadcast = useServerFn(saveBthPublicBroadcast);
  const [liveUrl, setLiveUrl] = useState("");
  const [liveBusy, setLiveBusy] = useState(false);

  const bs = draft.broadcastScreen;
  const tk = draft.ticker;

  const updateScreen = (patch: Partial<RoyalConfig["broadcastScreen"]>) =>
    setDraft((c) => ({ ...c, broadcastScreen: { ...c.broadcastScreen, ...patch } }));
  const updateTicker = (patch: Partial<RoyalConfig["ticker"]>) =>
    setDraft((c) => ({ ...c, ticker: { ...c.ticker, ...patch } }));

  async function publishLinkBroadcast() {
    const host = typeof window !== "undefined" ? window.location.hostname : "almoghani.net";
    const parsed = parseBthStream(liveUrl, host, bs.defaultMuted);
    if (!parsed.ok) {
      toast.error(parsed.error);
      onNotice(parsed.error);
      return;
    }
    setLiveBusy(true);
    try {
      await saveBroadcast({ data: { action: "start-link", url: parsed.stream.sourceUrl, label: parsed.stream.label } });
      await notifyBthPublicRefresh();
      toast.success("تم تشغيل البث للجمهور على /bth ✓");
      onNotice("تم تشغيل رابط البث للجمهور على /bth ✓");
    } catch {
      toast.error("تعذّر تشغيل البث حاليًا.");
    } finally {
      setLiveBusy(false);
    }
  }

  async function stopPublicBroadcast() {
    setLiveBusy(true);
    try {
      await saveBroadcast({ data: { action: "stop" } });
      await notifyBthPublicRefresh();
      toast.success("تم إيقاف البث العام على /bth ✓");
      onNotice("تم إيقاف البث العام على /bth ✓");
    } catch {
      toast.error("تعذّر إيقاف البث حاليًا.");
    } finally {
      setLiveBusy(false);
    }
  }

  const tickerPreview = parseTickerItems(tk.text).join("   ✦   ");

  return (
    <div className="space-y-6">
      <section className={card} aria-label="استوديو شاشة العرض والبث">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MonitorPlay className="h-5 w-5 text-primary" />
            <h3 className="text-lg font-black">التحكم الكامل في شاشة العرض وطريقة البث (/bth و/live والرئيسية)</h3>
          </div>
          <Button asChild size="sm" variant="outline">
            <Link to="/bth-dashboard">
              <Radio className="h-4 w-4" />
              فتح استوديو بث الشاشة والكاميرا الخلفية
            </Link>
          </Button>
        </div>

        <div className="space-y-2 text-sm">
          <span className="block font-semibold">نسبة أبعاد شاشة العرض</span>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {(
              [
                { id: "16/9", label: "16:9 عريض" },
                { id: "9/16", label: "9:16 طولي للجوال" },
                { id: "4/3", label: "4:3 كلاسيكي" },
                { id: "full", label: "ملء العرض Full" },
              ] as const
            ).map((opt) => (
              <Button
                key={opt.id}
                type="button"
                size="sm"
                variant={bs.aspectRatio === opt.id ? "default" : "outline"}
                onClick={() => updateScreen({ aspectRatio: opt.id })}
              >
                {opt.label}
              </Button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-2 text-sm">
            <span className="flex items-center justify-between font-semibold">
              <span>ارتفاع المشغّل الأقصى</span>
              <span dir="ltr" className="text-primary">{bs.playerHeight}px</span>
            </span>
            <input type="range" min={220} max={760} step={10} value={bs.playerHeight} onChange={(e) => updateScreen({ playerHeight: Number(e.target.value) })} className="w-full accent-primary" />
          </label>
          <label className="space-y-2 text-sm">
            <span className="flex items-center justify-between font-semibold">
              <span>استدارة حواف الشاشة</span>
              <span dir="ltr" className="text-primary">{bs.borderRadius}px</span>
            </span>
            <input type="range" min={0} max={32} step={2} value={bs.borderRadius} onChange={(e) => updateScreen({ borderRadius: Number(e.target.value) })} className="w-full accent-primary" />
          </label>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <label className="flex items-center justify-between rounded-xl border border-border bg-background/50 p-3 text-sm">
            <span>إظهار إطار الشاشة</span>
            <Switch dir="ltr" checked={bs.showFrame} onCheckedChange={(v) => updateScreen({ showFrame: v })} />
          </label>
          <label className="flex items-center justify-between rounded-xl border border-border bg-background/50 p-3 text-sm">
            <span className="flex items-center gap-1.5">
              {bs.defaultMuted ? <VolumeX className="h-4 w-4 text-muted-foreground" /> : <Volume2 className="h-4 w-4 text-primary" />}
              كتم الصوت افتراضيًا
            </span>
            <Switch dir="ltr" checked={bs.defaultMuted} onCheckedChange={(v) => updateScreen({ defaultMuted: v })} />
          </label>
          <label className="flex items-center justify-between rounded-xl border border-border bg-background/50 p-3 text-sm">
            <span>إظهار أزرار التحكم للزوار</span>
            <Switch dir="ltr" checked={bs.showVisitorControls} onCheckedChange={(v) => updateScreen({ showVisitorControls: v })} />
          </label>
        </div>

        <div className="space-y-3 border-t border-border pt-4">
          <span className="block text-sm font-semibold">طريقة ومصدر البث السريع</span>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {(
              [
                { id: "screen", label: "مشاركة الشاشة / الكاميرا" },
                { id: "hls", label: "رابط M3U8 / HLS" },
                { id: "mp4", label: "فيديو MP4" },
                { id: "embed", label: "YouTube / Kick / Twitch / X" },
              ] as const
            ).map((src) => (
              <Button
                key={src.id}
                type="button"
                size="sm"
                variant={bs.sourceMode === src.id ? "default" : "outline"}
                onClick={() => updateScreen({ sourceMode: src.id })}
              >
                {src.label}
              </Button>
            ))}
          </div>

          {bs.sourceMode === "screen" ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-background/60 p-3 text-sm">
              <span className="text-muted-foreground">لبدء مشاركة شاشة الجوال أو الكاميرا الخلفية للجمهور مباشرة افتح استوديو البث.</span>
              <div className="flex gap-2">
                <Button asChild size="sm"><Link to="/bth-dashboard"><Play className="h-4 w-4" />بدء من استوديو البث</Link></Button>
                <Button type="button" size="sm" variant="outline" disabled={liveBusy} onClick={() => void stopPublicBroadcast()}><Square className="h-4 w-4" />إيقاف البث العام</Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              <input
                type="url"
                dir="ltr"
                className={`${input} flex-1 min-w-[220px]`}
                placeholder={bs.sourceMode === "hls" ? "https://.../playlist.m3u8" : bs.sourceMode === "mp4" ? "https://.../video.mp4" : "https://youtube.com/... أو kick.com/..."}
                value={liveUrl}
                onChange={(e) => setLiveUrl(e.target.value)}
              />
              <Button type="button" disabled={liveBusy || !liveUrl.trim()} onClick={() => void publishLinkBroadcast()}>
                <Play className="h-4 w-4" />
                تشغيل البث للجمهور
              </Button>
              <Button type="button" variant="outline" disabled={liveBusy} onClick={() => void stopPublicBroadcast()}>
                <Square className="h-4 w-4" />
                إيقاف البث
              </Button>
            </div>
          )}
        </div>
      </section>

      <section className={card} aria-label="الشريط المتحرك للأخبار والتنبيهات">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Megaphone className="h-5 w-5 text-primary" />
            <h3 className="text-lg font-black">الشريط المتحرك للأخبار والتنبيهات (يظهر في الروابط الخمسة)</h3>
          </div>
          <label className="flex items-center gap-2 text-sm font-bold">
            <span>{tk.enabled ? "مفعّل" : "مخفي"}</span>
            <Switch dir="ltr" checked={tk.enabled} onCheckedChange={(v) => updateTicker({ enabled: v })} />
          </label>
        </div>

        <label className="block space-y-1.5 text-sm">
          <span className="font-semibold">عبارات الشريط المتحرك (افصل بين الجمل بـ | أو سطر جديد)</span>
          <textarea
            className={`${input} min-h-[84px] py-2.5`}
            maxLength={600}
            value={tk.text}
            onChange={(e) => updateTicker({ text: e.target.value })}
          />
        </label>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <label className="space-y-1 text-sm">
            <span className="font-semibold">مكان الشريط</span>
            <select className={input} value={tk.position} onChange={(e) => updateTicker({ position: e.target.value as RoyalConfig["ticker"]["position"] })}>
              <option value="above-header">أعلى الهيدر</option>
              <option value="below-header">أسفل الهيدر</option>
            </select>
          </label>
          <label className="space-y-1 text-sm">
            <span className="font-semibold">سرعة الحركة</span>
            <select className={input} value={tk.speed} onChange={(e) => updateTicker({ speed: e.target.value as RoyalConfig["ticker"]["speed"] })}>
              <option value="slow">بطيء</option>
              <option value="medium">متوسط</option>
              <option value="fast">سريع</option>
            </select>
          </label>
          <label className="space-y-1 text-sm">
            <span className="font-semibold">اتجاه الحركة</span>
            <select className={input} value={tk.direction} onChange={(e) => updateTicker({ direction: e.target.value as RoyalConfig["ticker"]["direction"] })}>
              <option value="rtl">من اليمين لليسار</option>
              <option value="ltr">من اليسار لليمين</option>
            </select>
          </label>
          <label className="flex items-center justify-between rounded-xl border border-border bg-background/50 px-3 py-2 text-sm">
            <span className="font-semibold">لون الخلفية</span>
            <input type="color" aria-label="لون خلفية الشريط" value={tk.bgColor} onChange={(e) => updateTicker({ bgColor: e.target.value })} className="h-9 w-12 cursor-pointer rounded bg-transparent" />
          </label>
          <label className="flex items-center justify-between rounded-xl border border-border bg-background/50 px-3 py-2 text-sm">
            <span className="font-semibold">لون النص</span>
            <input type="color" aria-label="لون نص الشريط" value={tk.textColor} onChange={(e) => updateTicker({ textColor: e.target.value })} className="h-9 w-12 cursor-pointer rounded bg-transparent" />
          </label>
        </div>

        {tickerPreview && (
          <div className="rounded-xl border border-border px-3 py-2 text-xs font-bold truncate" style={{ background: tk.bgColor, color: tk.textColor }}>
            {tickerPreview}
          </div>
        )}
      </section>
    </div>
  );
}