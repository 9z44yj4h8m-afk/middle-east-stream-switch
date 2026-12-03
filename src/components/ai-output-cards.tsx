import { useEffect, useRef, useState } from "react";
import {
  Check,
  Download,
  Eye,
  FileCode2,
  Film,
  FolderPlus,
  Image as ImageIcon,
  LoaderCircle,
  Pause,
  RefreshCw,
  X,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import type {
  AiGeneratedFile,
  AiGeneratedImage,
  AiGeneratedVideo,
} from "@/lib/ai-media-outputs";

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function saveBlobToLibrary(
  userId: string,
  blob: Blob,
  filename: string,
): Promise<void> {
  const safe = filename.replace(/[^a-z0-9_.-]/gi, "_") || "almoghani-output";
  const path = `${userId}/${crypto.randomUUID()}-${safe}`;
  const { error } = await supabase.storage.from("ai-library").upload(path, blob, {
    contentType: blob.type || "application/octet-stream",
  });
  if (error) throw new Error("تعذّر الحفظ في المكتبة.");
  const { error: rowErr } = await supabase
    .from("ai_library_files")
    .insert({ user_id: userId, name: filename, path, size: blob.size });
  if (rowErr) {
    await supabase.storage.from("ai-library").remove([path]);
    throw new Error("تعذّر تسجيل الملف في المكتبة.");
  }
}

function FileOutputCard({ file, userId }: { file: AiGeneratedFile; userId: string | null }) {
  const qc = useQueryClient();
  const [preview, setPreview] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const canPreview = file.mimeType === "text/html" || file.mimeType === "image/svg+xml";
  const sizeKb = Math.max(1, Math.ceil(new TextEncoder().encode(file.content).byteLength / 1024));

  async function handleSave() {
    if (!userId || saving) return;
    setSaving(true);
    setErr("");
    try {
      const blob = new Blob([file.content], { type: file.mimeType });
      await saveBlobToLibrary(userId, blob, file.name);
      setSaved(true);
      void qc.invalidateQueries({ queryKey: ["ai-library-files", userId] });
    } catch (e) {
      setErr(e instanceof Error ? e.message : "تعذّر الحفظ.");
    } finally {
      setSaving(false);
    }
  }

  const previewDoc =
    file.mimeType === "image/svg+xml"
      ? `<!doctype html><html><body style="margin:0;display:grid;place-items:center;min-height:100vh;background:#111">${file.content}</body></html>`
      : file.content;

  return (
    <div className="ai-output-card">
      <div className="ai-output-row">
        <FileCode2 className="ai-output-icon" />
        <div className="ai-output-info">
          <strong>{file.name}</strong>
          <span>
            {file.description ? `${file.description} · ` : ""}
            {sizeKb} كيلوبايت
          </span>
        </div>
      </div>
      <div className="ai-output-actions">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() =>
            triggerDownload(
              new Blob([file.content], { type: `${file.mimeType};charset=utf-8` }),
              file.name,
            )
          }
        >
          <Download />
          تنزيل الملف
        </Button>
        {canPreview && (
          <Button type="button" variant="outline" size="sm" onClick={() => setPreview(!preview)}>
            {preview ? <X /> : <Eye />}
            {preview ? "إغلاق المعاينة" : "معاينة"}
          </Button>
        )}
        {userId && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={saving || saved}
            onClick={() => void handleSave()}
          >
            {saved ? <Check /> : saving ? <LoaderCircle className="animate-spin" /> : <FolderPlus />}
            {saved ? "حُفظ بالمكتبة" : "حفظ بالمكتبة"}
          </Button>
        )}
      </div>
      {err && <p className="ai-output-err">{err}</p>}
      {preview && canPreview && (
        <iframe
          title={`معاينة ${file.name}`}
          className="ai-output-iframe"
          sandbox={file.mimeType === "text/html" ? "allow-scripts" : ""}
          referrerPolicy="no-referrer"
          srcDoc={`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob: https:; font-src https:; connect-src 'none'; form-action 'none'; base-uri 'none'">${previewDoc}`}
        />
      )}
    </div>
  );
}

function ImageOutputCard({ image, userId }: { image: AiGeneratedImage; userId: string | null }) {
  const qc = useQueryClient();
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  async function toBlob(): Promise<Blob> {
    const res = await fetch(image.url);
    return res.blob();
  }

  async function handleDownload() {
    try {
      triggerDownload(await toBlob(), image.filename);
    } catch {
      setErr("تعذّر تنزيل الصورة.");
    }
  }

  async function handleSave() {
    if (!userId || saving) return;
    setSaving(true);
    setErr("");
    try {
      await saveBlobToLibrary(userId, await toBlob(), image.filename);
      setSaved(true);
      void qc.invalidateQueries({ queryKey: ["ai-library-files", userId] });
    } catch (e) {
      setErr(e instanceof Error ? e.message : "تعذّر حفظ الصورة.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="ai-output-card">
      <img src={image.url} alt={image.prompt} className="ai-output-image" />
      <div className="ai-output-actions">
        <Button type="button" variant="outline" size="sm" onClick={() => void handleDownload()}>
          <Download />
          تنزيل الصورة
        </Button>
        {userId && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={saving || saved}
            onClick={() => void handleSave()}
          >
            {saved ? <Check /> : saving ? <LoaderCircle className="animate-spin" /> : <ImageIcon />}
            {saved ? "حُفظت بالمكتبة" : "حفظ بالمكتبة"}
          </Button>
        )}
      </div>
      {err && <p className="ai-output-err">{err}</p>}
    </div>
  );
}

function VideoOutputCard({
  video,
  userId,
  onStatusChange,
}: {
  video: AiGeneratedVideo;
  userId: string | null;
  onStatusChange: (status: AiGeneratedVideo["status"]) => void;
}) {
  const qc = useQueryClient();
  const [status, setStatus] = useState<AiGeneratedVideo["status"]>(video.status);
  const [progress, setProgress] = useState(video.progress);
  const [polling, setPolling] = useState(
    video.status === "queued" || video.status === "in_progress",
  );
  const [videoUrl, setVideoUrl] = useState("");
  const [loadingBlob, setLoadingBlob] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [err, setErr] = useState(video.error ?? "");
  const blobRef = useRef<Blob | null>(null);

  useEffect(
    () => () => {
      if (videoUrl) URL.revokeObjectURL(videoUrl);
    },
    [videoUrl],
  );

  async function callVideoApi(body: object) {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) throw new Error("سجّل الدخول أولًا لمتابعة الفيديو.");
    const res = await fetch("/api/public/ai-video", {
      method: "POST",
      headers: { "content-type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const errJson = (await res.json().catch(() => null)) as { error?: string } | null;
      throw new Error(errJson?.error || "تعذّر الاتصال بخدمة الفيديو.");
    }
    return res;
  }

  async function fetchVideoBlob() {
    setLoadingBlob(true);
    setErr("");
    try {
      const res = await callVideoApi({ action: "download", token: video.token });
      const blob = await res.blob();
      blobRef.current = blob;
      setVideoUrl(URL.createObjectURL(blob));
    } catch (e) {
      setErr(e instanceof Error ? e.message : "تعذّر تحميل الفيديو.");
    } finally {
      setLoadingBlob(false);
    }
  }

  useEffect(() => {
    if (!polling) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    let checks = 0;
    async function tick() {
      try {
        const res = await callVideoApi({ action: "status", token: video.token });
        const next = (await res.json()) as {
          status: AiGeneratedVideo["status"];
          progress?: number;
          error?: string;
        };
        if (cancelled) return;
        setStatus(next.status);
        setProgress(next.progress ?? 0);
        onStatusChange(next.status);
        if (next.status === "completed") {
          setPolling(false);
          void fetchVideoBlob();
          return;
        }
        if (next.status === "failed") {
          setPolling(false);
          setErr(next.error || "لم يكتمل إنشاء الفيديو.");
          return;
        }
        checks += 1;
        if (checks >= 60) {
          setPolling(false);
          return;
        }
        timer = setTimeout(() => void tick(), 5000);
      } catch (e) {
        if (!cancelled) {
          setErr(e instanceof Error ? e.message : "تعذّر متابعة الفيديو.");
          setPolling(false);
        }
      }
    }
    timer = setTimeout(() => void tick(), 2000);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [polling, video.token]);

  async function handleSave() {
    if (!userId || !blobRef.current || saving) return;
    setSaving(true);
    setErr("");
    try {
      await saveBlobToLibrary(userId, blobRef.current, `almoghani-video-${video.id.slice(-4)}.mp4`);
      setSaved(true);
      void qc.invalidateQueries({ queryKey: ["ai-library-files", userId] });
    } catch (e) {
      setErr(e instanceof Error ? e.message : "تعذّر حفظ الفيديو.");
    } finally {
      setSaving(false);
    }
  }

  const pending = status === "queued" || status === "in_progress";
  return (
    <div className="ai-output-card">
      <div className="ai-output-row">
        <Film className="ai-output-icon" />
        <div className="ai-output-info">
          <strong>
            {status === "completed"
              ? "الفيديو جاهز"
              : status === "failed"
                ? "لم يكتمل الفيديو"
                : "جارٍ إنشاء الفيديو…"}
          </strong>
          <span>6 ثوانٍ · 720p · {video.aspectRatio}</span>
        </div>
      </div>
      {pending && (
        <>
          <progress
            className="ai-output-progress"
            max={100}
            value={Math.min(100, Math.max(0, progress))}
          />
          <div className="ai-output-actions">
            <Button type="button" variant="outline" size="sm" onClick={() => setPolling(!polling)}>
              {polling ? <Pause /> : <RefreshCw />}
              {polling ? "إيقاف المتابعة" : "متابعة النتيجة"}
            </Button>
          </div>
        </>
      )}
      {status === "completed" && !videoUrl && (
        <div className="ai-output-actions">
          <Button type="button" size="sm" disabled={loadingBlob} onClick={() => void fetchVideoBlob()}>
            {loadingBlob ? <LoaderCircle className="animate-spin" /> : <Film />}
            عرض الفيديو
          </Button>
        </div>
      )}
      {videoUrl && (
        <>
          <video src={videoUrl} controls playsInline className="ai-output-video" />
          <div className="ai-output-actions">
            <Button asChild variant="outline" size="sm">
              <a href={videoUrl} download={`almoghani-video-${video.id.slice(-4)}.mp4`}>
                <Download />
                تنزيل الفيديو
              </a>
            </Button>
            {userId && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={saving || saved}
                onClick={() => void handleSave()}
              >
                {saved ? <Check /> : saving ? <LoaderCircle className="animate-spin" /> : <FolderPlus />}
                {saved ? "حُفظ بالمكتبة" : "حفظ بالمكتبة"}
              </Button>
            )}
          </div>
        </>
      )}
      {err && <p className="ai-output-err">{err}</p>}
    </div>
  );
}

export function AiOutputCards({
  files,
  images,
  videos,
  userId,
  onVideoStatusChange,
}: {
  files?: AiGeneratedFile[];
  images?: AiGeneratedImage[];
  videos?: AiGeneratedVideo[];
  userId: string | null;
  onVideoStatusChange: (videoId: string, status: AiGeneratedVideo["status"]) => void;
}) {
  if (!files?.length && !images?.length && !videos?.length) return null;
  return (
    <div className="ai-outputs-stack">
      {images?.map((image) => (
        <ImageOutputCard key={image.id} image={image} userId={userId} />
      ))}
      {videos?.map((video) => (
        <VideoOutputCard
          key={video.id}
          video={video}
          userId={userId}
          onStatusChange={(next) => onVideoStatusChange(video.id, next)}
        />
      ))}
      {files?.map((file) => (
        <FileOutputCard key={file.id} file={file} userId={userId} />
      ))}
    </div>
  );
}