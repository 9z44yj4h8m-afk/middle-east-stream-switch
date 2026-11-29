import { useEffect, useRef, useState } from "react";
import { Download, Film, ImagePlus, LoaderCircle, Pause, RefreshCw, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { readAiAttachment, type AiAttachment } from "@/lib/ai-attachments";

type Job = {
  token: string;
  status: "queued" | "in_progress" | "completed" | "failed";
  progress: number;
};
async function callVideo(body: object): Promise<Response> {
  const { data } = await supabase.auth.getSession();
  if (!data.session) throw new Error("سجّل الدخول أولًا لإنشاء الفيديو.");
  const response = await fetch("/api/public/ai-video", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      Authorization: `Bearer ${data.session.access_token}`,
    },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(typeof error.error === "string" ? error.error : "تعذّر الاتصال بخدمة الفيديو.");
  }
  return response;
}

export function AiVideoStudio({ userId }: { userId: string | null }) {
  const [prompt, setPrompt] = useState("");
  const [ratio, setRatio] = useState<"16:9" | "9:16">("9:16");
  const [image, setImage] = useState<AiAttachment | null>(null);
  const [job, setJob] = useState<Job | null>(null);
  const [busy, setBusy] = useState(false);
  const [polling, setPolling] = useState(false);
  const [error, setError] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [reading, setReading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const key = `almoghani-video:${userId ?? "guest"}`;
  const [loadedKey, setLoadedKey] = useState("");

  useEffect(() => {
    setJob(null);
    setPolling(false);
    setVideoUrl("");
    setImage(null);
    setError("");
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const saved: Job = JSON.parse(raw);
        if (typeof saved.token === "string") setJob(saved);
      }
    } catch {
      /* unavailable */
    }
    setLoadedKey(key);
  }, [key]);
  useEffect(() => {
    if (loadedKey === key && job) {
      try {
        localStorage.setItem(key, JSON.stringify(job));
      } catch {
        /* unavailable */
      }
    }
  }, [job, key, loadedKey]);
  useEffect(
    () => () => {
      if (videoUrl) URL.revokeObjectURL(videoUrl);
    },
    [videoUrl],
  );

  const token = job?.token;
  useEffect(() => {
    if (!polling || !token) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    let checks = 0;
    async function check() {
      try {
        const response = await callVideo({ action: "status", token });
        const status: Pick<Job, "status" | "progress"> & { error?: string } = await response.json();
        if (cancelled) return;
        setJob((prev) =>
          prev && prev.token === token
            ? { ...prev, status: status.status, progress: status.progress }
            : prev,
        );
        if (status.status === "completed" || status.status === "failed") {
          setPolling(false);
          if (status.error) setError(status.error);
          return;
        }
        checks += 1;
        if (checks >= 60) {
          setPolling(false);
          return;
        }
        timer = setTimeout(() => void check(), 5000);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "تعذّر متابعة الطلب.");
          setPolling(false);
        }
      }
    }
    timer = setTimeout(() => void check(), 1500);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [polling, token]);

  async function generate() {
    if (!userId) {
      setError("سجّل الدخول أولًا لإنشاء الفيديو.");
      return;
    }
    setBusy(true);
    setError("");
    setVideoUrl("");
    try {
      const response = await callVideo({
        action: "generate",
        prompt,
        aspectRatio: ratio,
        ...(image ? { image } : {}),
      });
      const result: Job = await response.json();
      setJob(result);
      setPolling(result.status !== "completed" && result.status !== "failed");
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذّر إنشاء الفيديو.");
    } finally {
      setBusy(false);
    }
  }
  async function openVideo() {
    if (!job) return;
    setBusy(true);
    setError("");
    try {
      const response = await callVideo({ action: "download", token: job.token });
      setVideoUrl(URL.createObjectURL(await response.blob()));
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذّر تنزيل الفيديو.");
    } finally {
      setBusy(false);
    }
  }
  const pending = job?.status === "queued" || job?.status === "in_progress";
  return (
    <section className="ai-video-studio" aria-label="استوديو الفيديو">
      <div className="ai-studio-heading">
        <Film />
        <div>
          <h2>استوديو الفيديو</h2>
          <span>6 ثوانٍ · 720p</span>
        </div>
      </div>
      <label className="ai-studio-label" htmlFor="video-prompt">
        وصف المشهد
      </label>
      <textarea
        id="video-prompt"
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
        placeholder="مثال: حرّك الصورة ببطء، مع اقتراب الكاميرا وإضاءة سينمائية…"
        maxLength={4000}
        disabled={busy || pending}
      />
      <div className="ai-video-options">
        <div className="ai-video-ratios" role="group" aria-label="مقاس الفيديو">
          <Button
            variant={ratio === "9:16" ? "default" : "outline"}
            onClick={() => setRatio("9:16")}
            disabled={busy || pending}
          >
            9:16 عمودي
          </Button>
          <Button
            variant={ratio === "16:9" ? "default" : "outline"}
            onClick={() => setRatio("16:9")}
            disabled={busy || pending}
          >
            16:9 أفقي
          </Button>
        </div>
        <Button
          variant="outline"
          onClick={() => fileRef.current?.click()}
          disabled={reading || busy || pending}
        >
          <ImagePlus />
          {image ? "تغيير الصورة" : "صورة البداية"}
        </Button>
      </div>
      <input
        ref={fileRef}
        className="hidden"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        aria-label="صورة بداية الفيديو"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          setReading(true);
          setError("");
          try {
            const attachment = await readAiAttachment(file);
            if (!attachment.mediaType.startsWith("image/")) throw new Error("اختر صورة فقط.");
            setImage(attachment);
          } catch (err) {
            setError(err instanceof Error ? err.message : "تعذّر قراءة الصورة.");
          } finally {
            setReading(false);
          }
        }}
      />
      {image && (
        <div className="ai-video-image">
          <img src={image.data} alt="صورة البداية" />
          <span>{image.name}</span>
          <Button
            variant="ghost"
            size="icon"
            title="إزالة الصورة"
            aria-label="إزالة الصورة"
            onClick={() => setImage(null)}
            disabled={busy || pending}
          >
            <X />
          </Button>
        </div>
      )}
      <p className="ai-video-credit-note">
        إنشاء الفيديو يستخدم رصيد الذكاء الاصطناعي. قد يستغرق عدة دقائق.
      </p>
      {error && (
        <p role="alert" className="almoghani-ai-error">
          {error}
        </p>
      )}
      {job && (
        <div className="ai-video-job" role="status">
          <strong>
            {job.status === "completed"
              ? "الفيديو جاهز"
              : job.status === "failed"
                ? "لم يكتمل الفيديو"
                : "الفيديو قيد الإنشاء"}
          </strong>
          {pending && (
            <>
              <progress max={100} value={Math.min(100, Math.max(0, job.progress || 0))} />
              <Button
                variant="outline"
                onClick={() => {
                  setError("");
                  setPolling(!polling);
                }}
              >
                {polling ? <Pause /> : <RefreshCw />}
                {polling ? "إيقاف المتابعة" : "متابعة النتيجة"}
              </Button>
            </>
          )}
          {job.status === "completed" && !videoUrl && (
            <Button onClick={() => void openVideo()} disabled={busy}>
              {busy ? <LoaderCircle className="animate-spin" /> : <Film />}عرض الفيديو
            </Button>
          )}
        </div>
      )}
      {videoUrl && (
        <>
          <video src={videoUrl} controls playsInline className="ai-video-result" />
          <Button asChild variant="outline">
            <a href={videoUrl} download="almoghani-video.mp4">
              <Download />
              تنزيل الفيديو
            </a>
          </Button>
        </>
      )}
      <Button
        className="ai-video-generate"
        onClick={() => void generate()}
        disabled={busy || reading || pending || prompt.trim().length < 3}
      >
        {busy ? <LoaderCircle className="animate-spin" /> : <Film />}
        {image ? "تحويل الصورة إلى فيديو" : "إنشاء فيديو من الوصف"}
      </Button>
    </section>
  );
}
