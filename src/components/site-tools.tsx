import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Braces, Check, Copy, Download, Gauge, KeyRound, MessageCircle, Replace, Search, Square } from "lucide-react";
import {
  buildSeoTags, buildWhatsAppLink, emptySeo, hostOf, isHttpUrl, makePassword, streamVerdict, toMbps,
  SPEED_MAX_BYTES, SPEED_MAX_MS, SPEED_TOTAL_BYTES, type SeoInput,
} from "@/lib/site-tools";

export const TOOL_IDS = ["speed", "seo", "whatsapp", "json", "encode", "password"] as const;
export type ToolId = (typeof TOOL_IDS)[number];

const TOOLS: { id: ToolId; label: string; icon: typeof Gauge }[] = [
  { id: "speed", label: "فاحص السرعة", icon: Gauge },
  { id: "seo", label: "وسوم السيو", icon: Search },
  { id: "whatsapp", label: "رابط واتساب وQR", icon: MessageCircle },
  { id: "json", label: "منسّق JSON", icon: Braces },
  { id: "encode", label: "ترميز النصوص", icon: Replace },
  { id: "password", label: "مولّد كلمات المرور", icon: KeyRound },
];

const field = "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground outline-hidden focus:border-primary";
const primaryBtn = "inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-black text-primary-foreground disabled:opacity-50";
const softBtn = "inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-border bg-secondary px-4 text-sm font-bold text-foreground disabled:opacity-50";

function CopyButton({ text, label = "نسخ" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className={softBtn}
      disabled={!text}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          window.setTimeout(() => setDone(false), 1800);
        } catch {
          /* clipboard blocked */
        }
      }}
    >
      {done ? <Check className="size-4" /> : <Copy className="size-4" />}
      {done ? "تم النسخ" : label}
    </button>
  );
}

function Card({ title, hint, children }: { title: string; hint: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-border bg-card p-4 sm:p-6">
      <h2 className="text-lg font-black text-primary sm:text-xl">{title}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{hint}</p>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function SpeedTool() {
  const [phase, setPhase] = useState<"idle" | "running" | "done" | "failed">("idle");
  const [mbps, setMbps] = useState(0);
  const [ping, setPing] = useState<number | null>(null);
  const abort = useRef<AbortController | null>(null);
  useEffect(() => () => abort.current?.abort(), []);

  async function run() {
    const controller = new AbortController();
    abort.current = controller;
    setPhase("running");
    setMbps(0);
    setPing(null);
    try {
      let best = Infinity;
      for (let i = 0; i < 3; i++) {
        const start = performance.now();
        const res = await fetch(`/api/public/speed-test?bytes=0&n=${Date.now()}-${i}`, { cache: "no-store", signal: controller.signal });
        await res.arrayBuffer();
        best = Math.min(best, performance.now() - start);
      }
      setPing(Math.round(best));
      let bytes = 0;
      const begin = performance.now();
      while (bytes < SPEED_TOTAL_BYTES && performance.now() - begin < SPEED_MAX_MS) {
        const res = await fetch(`/api/public/speed-test?bytes=${SPEED_MAX_BYTES}&n=${Date.now()}`, { cache: "no-store", signal: controller.signal });
        const reader = res.body?.getReader();
        if (!res.ok || !reader) throw new Error("no stream");
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          bytes += value.byteLength;
          setMbps(toMbps(bytes, performance.now() - begin));
          if (performance.now() - begin >= SPEED_MAX_MS) {
            await reader.cancel();
            break;
          }
        }
      }
      setMbps(toMbps(bytes, performance.now() - begin));
      setPhase("done");
    } catch {
      setPhase(controller.signal.aborted ? "idle" : "failed");
    }
  }

  const verdict = streamVerdict(mbps);
  return (
    <Card title="فاحص سرعة الإنترنت للبث" hint="يقيس سرعة التنزيل من جهازك في ثوانٍ ويخبرك بأعلى دقة بث تناسب اتصالك.">
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
        <div className="rounded-xl border border-border bg-surface-deep p-5 text-center">
          <p className="text-5xl font-black tabular-nums text-primary sm:text-6xl" dir="ltr" data-testid="speed-value">{mbps.toFixed(1)}</p>
          <p className="mt-1 text-sm font-bold text-muted-foreground">ميجابت في الثانية</p>
          <p className="mt-3 text-xs text-muted-foreground">زمن الاستجابة: <span dir="ltr">{ping === null ? "—" : `${ping} ms`}</span></p>
        </div>
        <div className="flex gap-2 sm:flex-col">
          {phase === "running" ? (
            <button type="button" className={softBtn} onClick={() => abort.current?.abort()}><Square className="size-4" />إيقاف</button>
          ) : (
            <button type="button" className={primaryBtn} onClick={run}><Gauge className="size-4" />{phase === "idle" ? "ابدأ الفحص" : "أعد الفحص"}</button>
          )}
        </div>
      </div>
      {phase === "running" && <p className="mt-4 text-sm font-bold text-muted-foreground" role="status">جارٍ القياس…</p>}
      {phase === "failed" && <p className="mt-4 text-sm font-bold text-destructive" role="alert">تعذّر إكمال الفحص. تأكد من اتصالك ثم أعد المحاولة.</p>}
      {phase === "done" && (
        <div className="mt-4 rounded-xl border border-primary/40 bg-secondary p-4" role="status">
          <p className="text-sm text-muted-foreground">أعلى دقة مناسبة لاتصالك</p>
          <p className="mt-1 text-2xl font-black text-foreground" dir="ltr" data-testid="speed-verdict">{verdict.label}</p>
          <p className="mt-1 text-sm text-muted-foreground">{verdict.note}</p>
          <div className="mt-3 grid grid-cols-4 gap-1.5" aria-hidden="true">
            {[1, 2, 3, 4].map((step) => <span key={step} className={`h-2 rounded-full ${verdict.level >= step ? "bg-primary" : "bg-border"}`} />)}
          </div>
          <Link to="/iptv" search={{ view: "live" }} className={`${primaryBtn} mt-4`}>شاهد القنوات الآن</Link>
        </div>
      )}
      <p className="mt-4 text-xs text-muted-foreground">القياس تقريبي ويتأثر بالأجهزة الأخرى على شبكتك، ويستهلك حتى 24 ميجابايت من باقتك في كل فحص.</p>
    </Card>
  );
}

function Counter({ value, max }: { value: string; max: number }) {
  return <span className={`text-xs tabular-nums ${value.length > max ? "font-bold text-destructive" : "text-muted-foreground"}`} dir="ltr">{value.length}/{max}</span>;
}

function SeoTool() {
  const [seo, setSeo] = useState<SeoInput>(emptySeo);
  const set = <K extends keyof SeoInput>(key: K, value: SeoInput[K]) => setSeo((old) => ({ ...old, [key]: value }));
  const code = buildSeoTags(seo);
  const title = seo.title.trim() || "عنوان صفحتك يظهر هنا";
  const description = seo.description.trim() || "وصف صفحتك يظهر هنا كما يراه الناس في نتائج البحث وعند مشاركة الرابط.";
  const host = hostOf(seo.url);
  const image = isHttpUrl(seo.image) ? seo.image.trim() : "";
  const picture = image ? <img src={image} alt="" className="aspect-[1.91/1] w-full object-cover" referrerPolicy="no-referrer" /> : <div className="grid aspect-[1.91/1] w-full place-items-center bg-muted text-xs text-muted-foreground">صورة المشاركة</div>;
  return (
    <Card title="مولّد وسوم السيو ومعاينة السوشيال ميديا" hint="اكتب بيانات صفحتك وانسخ الوسوم الجاهزة، وشاهد كيف يظهر رابطك في قوقل وواتساب وفيسبوك وإكس.">
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="grid gap-3">
          <label className="grid gap-1"><span className="flex items-center justify-between text-sm font-bold">عنوان الصفحة <Counter value={seo.title} max={60} /></span><input className={field} value={seo.title} maxLength={120} onChange={(e) => set("title", e.target.value)} placeholder="مثال: المغني لايف — بث مباشر" /></label>
          <label className="grid gap-1"><span className="flex items-center justify-between text-sm font-bold">وصف الصفحة <Counter value={seo.description} max={160} /></span><textarea className={`${field} min-h-24`} value={seo.description} maxLength={320} onChange={(e) => set("description", e.target.value)} placeholder="جملة أو جملتان تشرحان محتوى الصفحة" /></label>
          <label className="grid gap-1"><span className="text-sm font-bold">رابط الصفحة</span><input className={field} dir="ltr" inputMode="url" value={seo.url} onChange={(e) => set("url", e.target.value)} placeholder="https://example.com/page" /></label>
          <label className="grid gap-1"><span className="text-sm font-bold">رابط صورة المشاركة</span><input className={field} dir="ltr" inputMode="url" value={seo.image} onChange={(e) => set("image", e.target.value)} placeholder="https://example.com/cover.jpg" /><span className="text-xs text-muted-foreground">المقاس المفضل 1200×630 بكسل.</span></label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1"><span className="text-sm font-bold">اسم الموقع</span><input className={field} value={seo.siteName} onChange={(e) => set("siteName", e.target.value)} /></label>
            <label className="grid gap-1"><span className="text-sm font-bold">حساب إكس</span><input className={field} dir="ltr" value={seo.twitter} onChange={(e) => set("twitter", e.target.value)} placeholder="@username" /></label>
            <label className="grid gap-1"><span className="text-sm font-bold">نوع الصفحة</span><select className={field} value={seo.type} onChange={(e) => set("type", e.target.value as SeoInput["type"])}><option value="website">موقع</option><option value="article">مقال</option><option value="video.other">فيديو</option></select></label>
            <label className="grid gap-1"><span className="text-sm font-bold">لغة الصفحة</span><select className={field} value={seo.lang} onChange={(e) => set("lang", e.target.value as SeoInput["lang"])}><option value="ar">العربية</option><option value="en">English</option></select></label>
          </div>
          <label className="grid gap-1"><span className="text-sm font-bold">الكلمات المفتاحية</span><input className={field} value={seo.keywords} onChange={(e) => set("keywords", e.target.value)} placeholder="بث مباشر, قنوات, أفلام" /></label>
        </div>
        <div className="grid content-start gap-4">
          <div>
            <h3 className="mb-2 text-sm font-black text-muted-foreground">نتيجة قوقل</h3>
            <div className="rounded-lg border border-border bg-background p-3" data-testid="preview-google">
              <p className="truncate text-xs text-muted-foreground" dir="ltr">{host}</p>
              <p className="truncate text-lg font-bold text-primary">{title}</p>
              <p className="line-clamp-2 text-sm text-muted-foreground">{description}</p>
            </div>
          </div>
          <div>
            <h3 className="mb-2 text-sm font-black text-muted-foreground">واتساب وفيسبوك</h3>
            <div className="overflow-hidden rounded-lg border border-border bg-background" data-testid="preview-facebook">
              {picture}
              <div className="p-3"><p className="text-xs uppercase text-muted-foreground" dir="ltr">{host}</p><p className="truncate font-bold">{title}</p><p className="line-clamp-2 text-sm text-muted-foreground">{description}</p></div>
            </div>
          </div>
          <div>
            <h3 className="mb-2 text-sm font-black text-muted-foreground">إكس (تويتر)</h3>
            <div className="relative overflow-hidden rounded-2xl border border-border bg-background" data-testid="preview-x">
              {picture}
              <p className="absolute bottom-2 start-2 max-w-[90%] truncate rounded bg-background/85 px-2 py-0.5 text-xs font-bold">{title}</p>
            </div>
            <p className="mt-1 text-xs text-muted-foreground" dir="ltr">{host}</p>
          </div>
        </div>
      </div>
      <div className="mt-6">
        <div className="mb-2 flex items-center justify-between gap-2"><h3 className="text-sm font-black">الوسوم الجاهزة — ضعها داخل &lt;head&gt;</h3><CopyButton text={code} label="نسخ الوسوم" /></div>
        <pre dir="ltr" className="max-h-80 overflow-auto rounded-lg border border-border bg-surface-deep p-3 text-start text-xs leading-6" data-testid="seo-code"><code>{code}</code></pre>
      </div>
    </Card>
  );
}

function JsonTool() {
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const format = (space: number) => {
    try {
      setText(JSON.stringify(JSON.parse(text), null, space));
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "JSON غير صالح");
    }
  };
  return (
    <Card title="منسّق JSON" hint="الصق نص JSON لترتيبه أو ضغطه والتأكد من صحته. كل شيء يتم على جهازك.">
      <textarea aria-label="نص JSON" dir="ltr" className={`${field} min-h-64 font-mono text-start`} value={text} onChange={(e) => setText(e.target.value)} placeholder='{"name":"almoghani"}' />
      {error && <p className="mt-2 text-sm font-bold text-destructive" role="alert" dir="ltr">{error}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className={primaryBtn} disabled={!text.trim()} onClick={() => format(2)}>ترتيب</button>
        <button type="button" className={softBtn} disabled={!text.trim()} onClick={() => format(0)}>ضغط</button>
        <CopyButton text={text} />
      </div>
    </Card>
  );
}

const toBase64 = (value: string) => btoa(String.fromCharCode(...new TextEncoder().encode(value)));
const fromBase64 = (value: string) => new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(atob(value.trim()), (c) => c.charCodeAt(0)));

function EncodeTool() {
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [error, setError] = useState(false);
  const run = (fn: (value: string) => string) => {
    try {
      setOutput(fn(input));
      setError(false);
    } catch {
      setOutput("");
      setError(true);
    }
  };
  return (
    <Card title="ترميز النصوص" hint="حوّل النص إلى Base64 أو ترميز الروابط والعكس، ويدعم العربية.">
      <textarea aria-label="النص" className={`${field} min-h-32`} value={input} onChange={(e) => setInput(e.target.value)} placeholder="اكتب أو الصق النص هنا" />
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className={primaryBtn} disabled={!input} onClick={() => run(toBase64)}>إلى Base64</button>
        <button type="button" className={softBtn} disabled={!input} onClick={() => run(fromBase64)}>من Base64</button>
        <button type="button" className={primaryBtn} disabled={!input} onClick={() => run(encodeURIComponent)}>ترميز رابط</button>
        <button type="button" className={softBtn} disabled={!input} onClick={() => run(decodeURIComponent)}>فك ترميز رابط</button>
      </div>
      {error && <p className="mt-2 text-sm font-bold text-destructive" role="alert">النص المدخل لا يصلح لهذا التحويل.</p>}
      <textarea aria-label="النتيجة" readOnly dir="auto" className={`${field} mt-3 min-h-32 font-mono`} value={output} />
      <div className="mt-3"><CopyButton text={output} label="نسخ النتيجة" /></div>
    </Card>
  );
}

function WhatsAppTool() {
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [qr, setQr] = useState("");
  const link = buildWhatsAppLink(phone, message) ?? "";

  useEffect(() => {
    if (!link) {
      setQr("");
      return;
    }
    let live = true;
    // The QR library is loaded only when a link exists and draws the image on this device.
    void import("qrcode")
      .then((lib) => lib.toDataURL(link, { width: 640, margin: 2, errorCorrectionLevel: "M", color: { dark: "#075E54", light: "#ffffff" } }))
      .then((url) => { if (live) setQr(url); })
      .catch(() => { if (live) setQr(""); });
    return () => { live = false; };
  }, [link]);

  return (
    <Card title="مولّد رابط واتساب ورمز QR" hint="اكتب رقمك فيظهر رابط محادثة مباشر ورمز QR جاهز للطباعة أو النشر. كل شيء يُصنع على جهازك ولا يُحفظ عندنا.">
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="grid content-start gap-3">
          <label className="grid gap-1"><span className="text-sm font-bold">رقم الجوال مع رمز الدولة</span><input className={field} dir="ltr" type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="966500000000" /><span className="text-xs text-muted-foreground">مثال للسعودية: 966 ثم الرقم بدون الصفر الأول.</span></label>
          <label className="grid gap-1"><span className="text-sm font-bold">الرسالة الترحيبية (اختياري)</span><textarea className={`${field} min-h-24`} maxLength={1000} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="مرحبًا، أود الاستفسار عن..." /></label>
          {phone.trim() && !link && <p role="alert" className="text-sm font-bold text-destructive">اكتب الرقم كاملًا مع رمز الدولة وبدون صفر في أوله.</p>}
          <output aria-label="رابط واتساب" dir="ltr" className="block min-h-11 break-all rounded-lg border border-border bg-surface-deep p-3 font-mono text-sm" data-testid="whatsapp-link">{link}</output>
          <div className="flex flex-wrap gap-2">
            <CopyButton text={link} label="نسخ الرابط" />
            {link && <a className={softBtn} href={link} target="_blank" rel="noopener noreferrer">تجربة الرابط</a>}
          </div>
        </div>
        <div className="grid content-start justify-items-center gap-3">
          <div className="grid aspect-square w-full max-w-64 place-items-center rounded-xl border border-border bg-white p-2">
            {qr ? <img src={qr} alt="رمز QR لرابط واتساب" className="size-full" data-testid="whatsapp-qr" /> : <span className="px-4 text-center text-sm text-neutral-500">يظهر رمز QR هنا بعد كتابة الرقم</span>}
          </div>
          {qr && <a className={primaryBtn} href={qr} download="whatsapp-qr.png"><Download className="size-4" />تنزيل صورة QR</a>}
        </div>
      </div>
    </Card>
  );
}

function PasswordTool() {
  const [length, setLength] = useState(16);
  const [options, setOptions] = useState({ upper: true, digits: true, symbols: true });
  const [value, setValue] = useState("");
  const [uuid, setUuid] = useState("");
  const toggles: { key: keyof typeof options; label: string }[] = [{ key: "upper", label: "أحرف كبيرة" }, { key: "digits", label: "أرقام" }, { key: "symbols", label: "رموز" }];
  return (
    <Card title="مولّد كلمات المرور والمعرّفات" hint="كلمة مرور قوية أو معرّف UUID يُولَّدان على جهازك ولا يُرسلان لأي مكان.">
      <label className="grid gap-1"><span className="text-sm font-bold">الطول: <span dir="ltr">{length}</span></span><input type="range" min={8} max={48} value={length} onChange={(e) => setLength(Number(e.target.value))} className="accent-primary" /></label>
      <div className="mt-3 flex flex-wrap gap-4">
        {toggles.map(({ key, label }) => <label key={key} className="flex items-center gap-2 text-sm font-bold"><input type="checkbox" className="size-4 accent-primary" checked={options[key]} onChange={(e) => setOptions((old) => ({ ...old, [key]: e.target.checked }))} />{label}</label>)}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className={primaryBtn} onClick={() => setValue(makePassword(length, options))}>ولّد كلمة مرور</button>
        <CopyButton text={value} />
      </div>
      <output aria-label="كلمة المرور" dir="ltr" className="mt-3 block min-h-11 break-all rounded-lg border border-border bg-surface-deep p-3 font-mono text-sm" data-testid="password-value">{value}</output>
      <div className="mt-5 flex flex-wrap gap-2 border-t border-border pt-4">
        <button type="button" className={softBtn} onClick={() => setUuid(crypto.randomUUID())}>ولّد UUID</button>
        <CopyButton text={uuid} />
      </div>
      <output aria-label="UUID" dir="ltr" className="mt-3 block min-h-11 break-all rounded-lg border border-border bg-surface-deep p-3 font-mono text-sm">{uuid}</output>
    </Card>
  );
}

export function SiteTools({ tool }: { tool: ToolId }) {
  return (
    <main dir="rtl" className="min-h-dvh bg-background text-foreground">
      <div className="mx-auto max-w-5xl px-3 py-6 sm:px-6 sm:py-10">
        <h1 className="text-2xl font-black text-primary sm:text-4xl">أدوات المغني المجانية</h1>
        <p className="mt-2 text-sm text-muted-foreground sm:text-base">أدوات سريعة تعمل من متصفحك مباشرة دون تسجيل.</p>
        <nav aria-label="الأدوات" className="mt-5 flex gap-2 overflow-x-auto pb-2">
          {TOOLS.map(({ id, label, icon: Icon }) => (
            <Link key={id} to="/tools" search={{ tool: id }} aria-current={tool === id ? "page" : undefined} className={`inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm font-bold ${tool === id ? "border-primary bg-primary text-primary-foreground" : "border-border bg-secondary text-foreground"}`}>
              <Icon className="size-4" />{label}
            </Link>
          ))}
        </nav>
        <div className="mt-4">
          {tool === "speed" && <SpeedTool />}
          {tool === "seo" && <SeoTool />}
          {tool === "whatsapp" && <WhatsAppTool />}
          {tool === "json" && <JsonTool />}
          {tool === "encode" && <EncodeTool />}
          {tool === "password" && <PasswordTool />}
        </div>
      </div>
    </main>
  );
}
