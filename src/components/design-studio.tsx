import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  ArrowUp, Check, Code2, Copy, Download, Eye, FileArchive, History, Home, Loader2, MessagesSquare, Monitor, Moon,
  Paperclip, Plus, RotateCw, Smartphone, Square, Sun, Tablet, Trash2, X,
} from "lucide-react";
import { toast } from "sonner";
import type { Upload } from "tus-js-client";

import { useMember } from "@/components/member-provider";
import { supabase } from "@/integrations/supabase/client";
import { buildPreviewDocument, findEntry } from "@/lib/code-project";
import {
  STUDIO_GENERATION_PAUSED, STUDIO_PAUSED_MESSAGE, STUDIO_BUCKET, STUDIO_CHUNK_BYTES, STUDIO_MAX_UPLOAD_BYTES, formatBytes, parseStudioFiles, parseStudioOutput,
  studioObjectPath, type StudioFile,
} from "@/lib/design-studio";
import { analyzeStudioFile } from "@/lib/design-studio.functions";
import "./design-studio.css";

type Pending = { key: string; name: string; size: number; progress: number; state: "uploading" | "analyzing" | "ready" | "failed" };
type Device = "desktop" | "tablet" | "mobile";
const DEVICES: { id: Device; label: string; Icon: typeof Monitor }[] = [
  { id: "desktop", label: "كمبيوتر", Icon: Monitor },
  { id: "tablet", label: "تابلت", Icon: Tablet },
  { id: "mobile", label: "جوال", Icon: Smartphone },
];
// The generated page runs in an opaque-origin frame: it cannot read this site's cookies, storage or session.
const PREVIEW_CSP = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline' https://fonts.googleapis.com; img-src data: blob: https:; font-src https://fonts.gstatic.com data:; media-src https: data:; connect-src 'none'; form-action 'none'; base-uri 'none'">`;

function saveBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function DesignStudio({ chatId, onChat }: { chatId: string | null; onChat: (id: string | null) => void }) {
  const { user, ready } = useMember();
  const queryClient = useQueryClient();
  const analyze = useServerFn(analyzeStudioFile);
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [pane, setPane] = useState<"chat" | "work">("chat");
  const [view, setView] = useState<"preview" | "code">("preview");
  const [device, setDevice] = useState<Device>("desktop");
  const [chatsOpen, setChatsOpen] = useState(false);
  const [versionId, setVersionId] = useState<string | null>(null);
  const [activePath, setActivePath] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState<Pending[]>([]);
  const [stream, setStream] = useState<{ prompt: string; raw: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const uploads = useRef(new Map<string, Upload>());
  const abort = useRef<AbortController | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const retryInfo = useRef(new Map<string, { file: { name: string; size: number; type: string }; path: string; chat: string }>());

  useEffect(() => { if (localStorage.getItem("studio-theme") === "light") setTheme("light"); }, []);
  // Holds the chat id the moment it is created, so several files dropped together join one chat.
  const chatRef = useRef(chatId);
  useEffect(() => { chatRef.current = chatId; setVersionId(null); setActivePath(null); }, [chatId]);
  function openChat(id: string | null) {
    chatRef.current = id;
    setPending([]);
    retryInfo.current.clear();
    setChatsOpen(false);
    setPane("chat");
    onChat(id);
  }

  const userId = user?.id ?? null;
  const chats = useQuery({
    queryKey: ["studio-chats", userId], enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.from("studio_chats").select("id,title,updated_at").order("updated_at", { ascending: false }).limit(100);
      if (error) throw error;
      return data;
    },
  });
  const messages = useQuery({
    queryKey: ["studio-messages", chatId], enabled: !!userId && !!chatId,
    queryFn: async () => {
      const { data, error } = await supabase.from("studio_messages").select("id,role,content,file_ids,version_id").eq("chat_id", chatId ?? "").order("created_at").limit(500);
      if (error) throw error;
      return data;
    },
  });
  const versions = useQuery({
    queryKey: ["studio-versions", chatId], enabled: !!userId && !!chatId,
    queryFn: async () => {
      const { data, error } = await supabase.from("studio_versions").select("id,number,title").eq("chat_id", chatId ?? "").order("number");
      if (error) throw error;
      return data;
    },
  });
  const chatFiles = useQuery({
    queryKey: ["studio-files", chatId], enabled: !!userId && !!chatId,
    queryFn: async () => {
      const { data, error } = await supabase.from("studio_files").select("id,name,size,path").eq("chat_id", chatId ?? "");
      if (error) throw error;
      return data;
    },
  });
  const latest = versions.data?.[versions.data.length - 1] ?? null;
  const shown = versions.data?.find((version) => version.id === versionId) ?? latest;
  const shownId = shown?.id ?? null;
  const versionFiles = useQuery({
    queryKey: ["studio-version", shownId], enabled: !!shownId, staleTime: Infinity,
    queryFn: async () => {
      const { data, error } = await supabase.from("studio_versions").select("files").eq("id", shownId ?? "").single();
      if (error) throw error;
      return parseStudioFiles(data.files);
    },
  });

  const live = useMemo(() => (stream ? parseStudioOutput(stream.raw) : null), [stream]);
  const files: StudioFile[] = live?.files.length ? live.files : (versionFiles.data ?? []);
  const active = files.find((file) => file.path === activePath) ?? files[0] ?? null;
  const previewDoc = useMemo(() => {
    const saved = versionFiles.data ?? [];
    return saved.length ? PREVIEW_CSP + buildPreviewDocument({ files: saved, folders: [] }, findEntry({ files: saved, folders: [] })) : null;
  }, [versionFiles.data]);

  useEffect(() => { endRef.current?.scrollIntoView({ block: "end" }); }, [messages.data, stream?.raw.length, pending.length]);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    localStorage.setItem("studio-theme", next);
  }
  const patch = (key: string, change: Partial<Pending>) => setPending((list) => list.map((item) => (item.key === key ? { ...item, ...change } : item)));

  async function ensureChat(): Promise<string> {
    if (chatRef.current) return chatRef.current;
    if (!userId) throw new Error("سجّل الدخول أولًا.");
    const { data, error } = await supabase.from("studio_chats").insert({ user_id: userId }).select("id").single();
    if (error) throw new Error("تعذّر إنشاء المحادثة.");
    chatRef.current = data.id;
    onChat(data.id);
    void queryClient.invalidateQueries({ queryKey: ["studio-chats"] });
    return data.id;
  }

  function runUpload(upload: Upload, key: string) {
    return new Promise<void>((resolve, reject) => {
      upload.options.onSuccess = () => resolve();
      upload.options.onError = (error) => reject(error);
      upload.options.onProgress = (sent, total) => patch(key, { progress: total ? Math.round((sent / total) * 100) : 0 });
      upload.start();
    });
  }

  async function finishUpload(key: string, file: { name: string; size: number; type: string }, path: string, chat: string) {
    if (!userId) return;
    try {
      const upload = uploads.current.get(key);
      if (!upload) return;
      await runUpload(upload, key);
      uploads.current.delete(key);
      patch(key, { progress: 100, state: "analyzing" });
      const { error } = await supabase.from("studio_files").insert({ id: key, user_id: userId, chat_id: chat, name: file.name.slice(0, 200), path, size: file.size, mime: file.type || "application/octet-stream" });
      if (error) throw error;
      await analyze({ data: { fileId: key } }).catch(() => null);
      patch(key, { state: "ready" });
      void queryClient.invalidateQueries({ queryKey: ["studio-files", chat] });
    } catch {
      patch(key, { state: "failed" });
      toast.error("توقف رفع الملف. اضغط إعادة المحاولة ليكمل من حيث توقف.");
    }
  }

  async function addFiles(list: FileList | null) {
    if (!list || !userId) return;
    for (const file of Array.from(list).slice(0, 8)) {
      if (!file.size) { toast.error("الملف فارغ."); continue; }
      if (file.size > STUDIO_MAX_UPLOAD_BYTES) { toast.error("أقصى حجم للملف الواحد 2 جيجابايت."); continue; }
      const key = crypto.randomUUID();
      setPending((items) => [...items, { key, name: file.name, size: file.size, progress: 0, state: "uploading" }]);
      try {
        const chat = await ensureChat();
        const path = studioObjectPath(userId, key, file.name);
        const tus = await import("tus-js-client");
        uploads.current.set(key, new tus.Upload(file, {
          endpoint: `${import.meta.env["VITE_SUPABASE_URL"]}/storage/v1/upload/resumable`,
          retryDelays: [0, 1500, 4000, 8000, 15000],
          chunkSize: STUDIO_CHUNK_BYTES,
          uploadDataDuringCreation: true,
          removeFingerprintOnSuccess: true,
          storeFingerprintForResuming: false,
          headers: { "x-upsert": "false" },
          metadata: { bucketName: STUDIO_BUCKET, objectName: path, contentType: file.type || "application/octet-stream", cacheControl: "3600" },
          // A multi-gigabyte upload can outlive one sign-in token, so each chunk asks for the current one.
          onBeforeRequest: async (request) => {
            const { data } = await supabase.auth.getSession();
            request.setHeader("authorization", `Bearer ${data.session?.access_token ?? ""}`);
          },
        }));
        void finishUpload(key, file, path, chat);
        retryInfo.current.set(key, { file: { name: file.name, size: file.size, type: file.type }, path, chat });
      } catch (error) {
        patch(key, { state: "failed" });
        toast.error(error instanceof Error ? error.message : "تعذّر رفع الملف.");
      }
    }
    if (fileInput.current) fileInput.current.value = "";
  }
  function retry(key: string) {
    const info = retryInfo.current.get(key);
    if (!info || !uploads.current.has(key)) return;
    patch(key, { state: "uploading" });
    void finishUpload(key, info.file, info.path, info.chat);
  }
  function removePending(key: string) {
    const item = pending.find((entry) => entry.key === key);
    void uploads.current.get(key)?.abort(true).catch(() => null);
    uploads.current.delete(key);
    const info = retryInfo.current.get(key);
    retryInfo.current.delete(key);
    setPending((items) => items.filter((entry) => entry.key !== key));
    if (item?.state === "ready" && info) {
      void supabase.storage.from(STUDIO_BUCKET).remove([info.path]);
      void supabase.from("studio_files").delete().eq("id", key);
    }
  }

  const uploading = pending.some((item) => item.state === "uploading" || item.state === "analyzing");
  async function send() {
    if (STUDIO_GENERATION_PAUSED) { toast.info(STUDIO_PAUSED_MESSAGE); return; }
    const prompt = draft.trim();
    if (!prompt || stream || uploading) return;
    const controller = new AbortController();
    abort.current = controller;
    setStream({ prompt, raw: "" });
    setDraft("");
    let chat = chatId;
    let created = false;
    try {
      chat = await ensureChat();
      const { data: session } = await supabase.auth.getSession();
      const response = await fetch("/api/public/studio-chat", {
        method: "POST", signal: controller.signal,
        headers: { "content-type": "application/json", Authorization: `Bearer ${session.session?.access_token ?? ""}` },
        body: JSON.stringify({
          chatId: chat, prompt,
          fileIds: pending.filter((item) => item.state === "ready").map((item) => item.key),
          baseVersionId: versionId && versionId !== latest?.id ? versionId : null,
        }),
      });
      if (!response.ok || !response.body) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error ?? "تعذّر إرسال الطلب.");
      }
      setPending([]);
      retryInfo.current.clear();
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let finished = false;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let cut = buffer.indexOf("\n\n");
        while (cut >= 0) {
          const line = buffer.slice(0, cut).replace(/^data: /, "");
          buffer = buffer.slice(cut + 2);
          cut = buffer.indexOf("\n\n");
          const event = JSON.parse(line) as { type: "delta"; text: string } | { type: "done"; versionId: string | null } | { type: "error"; message: string };
          if (event.type === "delta") setStream((current) => (current ? { ...current, raw: current.raw + event.text } : current));
          else if (event.type === "error") toast.error(event.message);
          else { finished = true; created = !!event.versionId; }
        }
      }
      if (!finished && !controller.signal.aborted) toast.error("انقطع الرد قبل اكتماله. حاول مرة أخرى.");
    } catch (error) {
      if (!controller.signal.aborted) {
        toast.error(error instanceof Error ? error.message : "تعذّر إرسال الطلب.");
        setDraft(prompt);
      }
    } finally {
      abort.current = null;
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["studio-messages", chat] }),
        queryClient.invalidateQueries({ queryKey: ["studio-versions", chat] }),
        queryClient.invalidateQueries({ queryKey: ["studio-chats"] }),
      ]);
      setStream(null);
      if (created) { setVersionId(null); setActivePath(null); setView("preview"); setPane("work"); }
    }
  }

  async function deleteChat(id: string) {
    setConfirmDelete(null);
    const { data: stored } = await supabase.from("studio_files").select("path").eq("chat_id", id);
    const paths = (stored ?? []).map((file) => file.path);
    if (paths.length) {
      await supabase.storage.from(STUDIO_BUCKET).remove(paths);
      await supabase.from("studio_files").delete().eq("chat_id", id);
    }
    const { error } = await supabase.from("studio_chats").delete().eq("id", id);
    if (error) { toast.error("تعذّر حذف المحادثة."); return; }
    if (id === chatId) openChat(null);
    void queryClient.invalidateQueries({ queryKey: ["studio-chats"] });
  }

  async function copyCode() {
    if (!active) return;
    await navigator.clipboard.writeText(active.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }
  async function downloadZip() {
    if (!files.length) return;
    const { default: JSZip } = await import("jszip");
    const zip = new JSZip();
    for (const file of files) zip.file(file.path, file.content);
    saveBlob(await zip.generateAsync({ type: "blob" }), `almoghani-studio-v${shown?.number ?? 1}.zip`);
  }
  async function downloadUpload(path: string, name: string) {
    const { data, error } = await supabase.storage.from(STUDIO_BUCKET).createSignedUrl(path, 120, { download: name });
    if (error || !data) { toast.error("تعذّر تجهيز رابط التنزيل."); return; }
    window.open(data.signedUrl, "_blank", "noopener");
  }

  if (!ready) return <div className="ds-app ds-center" data-theme={theme} dir="rtl" role="status">جارٍ التحقق…</div>;
  if (!user)
    return (
      <div className="ds-app ds-center" data-theme={theme} dir="rtl">
        <div className="ds-gate">
          <span className="ds-mark" aria-hidden="true">م</span>
          <h1>استوديو المغني</h1>
          <p>التوليد المدفوع متوقف. سجّل دخولك للوصول إلى محادثاتك وملفاتك ونسخ الكود السابقة.</p>
          <Link to="/auth" className="ds-btn ds-btn-gold">تسجيل الدخول</Link>
        </div>
      </div>
    );

  const fileNames = new Map((chatFiles.data ?? []).map((file) => [file.id, file]));
  const versionNumber = new Map((versions.data ?? []).map((version) => [version.id, version.number]));
  const basedOnOld = !!versionId && versionId !== latest?.id && !!shown;

  return (
    <div className="ds-app" data-theme={theme} data-pane={pane}>
      <header className="ds-top">
        <div className="ds-brand">
          <span className="ds-mark" aria-hidden="true">م</span>
          <div><h1>استوديو المغني</h1><p>تصميم · برمجة · حلول</p></div>
        </div>
        <div className="ds-top-actions">
          <button type="button" className="ds-icon ds-only-mobile" onClick={() => setChatsOpen(true)} aria-label="المحادثات"><MessagesSquare size={18} /></button>
          <button type="button" className="ds-icon" onClick={() => openChat(null)} aria-label="محادثة جديدة"><Plus size={18} /></button>
          <button type="button" className="ds-icon" onClick={toggleTheme} aria-label={theme === "dark" ? "الوضع الفاتح" : "الوضع الداكن"}>{theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}</button>
          <Link to="/" className="ds-icon" aria-label="الرجوع إلى الموقع"><Home size={18} /></Link>
        </div>
      </header>

      <nav className="ds-panes" aria-label="أقسام الاستوديو">
        <button type="button" data-on={pane === "chat"} onClick={() => setPane("chat")}><MessagesSquare size={16} />المحادثة</button>
        <button type="button" data-on={pane === "work"} onClick={() => setPane("work")}><Eye size={16} />المعاينة والكود</button>
      </nav>

      <div className="ds-body">
        <aside className="ds-chats" data-open={chatsOpen} aria-label="سجل المحادثات">
          <div className="ds-chats-head">
            <strong>المحادثات</strong>
            <button type="button" className="ds-icon ds-only-mobile" onClick={() => setChatsOpen(false)} aria-label="إغلاق"><X size={18} /></button>
          </div>
          <button type="button" className="ds-btn ds-btn-gold ds-wide" onClick={() => openChat(null)}><Plus size={16} />محادثة جديدة</button>
          <ul data-no-translate="true">
            {(chats.data ?? []).map((chat) => (
              <li key={chat.id} data-on={chat.id === chatId}>
                <button type="button" className="ds-chat-link" onClick={() => openChat(chat.id)}>{chat.title}</button>
                {confirmDelete === chat.id
                  ? <button type="button" className="ds-danger" onClick={() => void deleteChat(chat.id)}>تأكيد</button>
                  : <button type="button" className="ds-icon ds-small" onClick={() => setConfirmDelete(chat.id)} aria-label="حذف المحادثة"><Trash2 size={14} /></button>}
              </li>
            ))}
          </ul>
          {chats.data?.length === 0 && <p className="ds-hint">لا توجد محادثات محفوظة بعد.</p>}
        </aside>

        <section className="ds-chat" aria-label="المحادثة">
          <div className="ds-messages">
            {!chatId && !stream && (
              <div className="ds-empty">
                <h2>التوليد المدفوع متوقف</h2>
                <p>يمكنك فتح محادثاتك السابقة وملفاتك ونسخ الكود وعرضها في المعاينة. لا يتم توليد ردود أو تصاميم جديدة حاليًا.</p>
              </div>
            )}
            {(messages.data ?? []).map((message) => (
              <article key={message.id} className="ds-msg" data-role={message.role}>
                <p data-no-translate="true" dir="auto">{message.content}</p>
                {message.file_ids.length > 0 && (
                  <div className="ds-chips" data-no-translate="true">
                    {message.file_ids.map((id) => {
                      const file = fileNames.get(id);
                      return file
                        ? <button type="button" key={id} className="ds-chip" onClick={() => void downloadUpload(file.path, file.name)}><Paperclip size={12} />{file.name}<small>{formatBytes(Number(file.size))}</small></button>
                        : null;
                    })}
                  </div>
                )}
                {message.version_id && versionNumber.has(message.version_id) && (
                  <button type="button" className="ds-version-link" onClick={() => { setVersionId(message.version_id); setActivePath(null); setPane("work"); }}>
                    <History size={14} />عرض النسخة <span data-no-translate="true">{versionNumber.get(message.version_id)}</span>
                  </button>
                )}
              </article>
            ))}
            {stream && (
              <>
                <article className="ds-msg" data-role="user"><p data-no-translate="true" dir="auto">{stream.prompt}</p></article>
                <article className="ds-msg" data-role="assistant" aria-live="polite">
                  {live?.reply ? <p data-no-translate="true" dir="auto">{live.reply}</p> : null}
                  <span className="ds-working"><Loader2 size={14} className="ds-spin" />{live?.files.length ? "يكتب الكود الآن…" : "يفكر في طلبك…"}</span>
                </article>
              </>
            )}
            <div ref={endRef} />
          </div>

          <p className="ds-hint" role="status">{STUDIO_PAUSED_MESSAGE}</p>
          <form className="ds-composer" onSubmit={(event) => { event.preventDefault(); void send(); }}>
            {basedOnOld && (
              <p className="ds-base">النسخة المعروضة <b data-no-translate="true">{shown?.number}</b>
                <button type="button" onClick={() => setVersionId(null)}>العودة لآخر نسخة</button></p>
            )}
            {pending.length > 0 && (
              <ul className="ds-uploads">
                {pending.map((item) => (
                  <li key={item.key} data-state={item.state}>
                    <div className="ds-upload-row">
                      <span className="ds-upload-name" data-no-translate="true">{item.name}</span>
                      <small data-no-translate="true">{formatBytes(item.size)}</small>
                      {item.state === "failed" && uploads.current.has(item.key) && <button type="button" className="ds-icon ds-small" onClick={() => retry(item.key)} aria-label="إعادة المحاولة"><RotateCw size={14} /></button>}
                      <button type="button" className="ds-icon ds-small" onClick={() => removePending(item.key)} aria-label="إزالة الملف"><X size={14} /></button>
                    </div>
                    <div className="ds-progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={item.progress} aria-label="تقدم الرفع"><i style={{ width: `${item.progress}%` }} /></div>
                    <small className="ds-upload-state">
                      {item.state === "uploading" ? <>جارٍ الرفع <span data-no-translate="true">{item.progress}%</span></> : item.state === "analyzing" ? "جارٍ تحليل الملف…" : item.state === "ready" ? "جاهز للإرسال" : "توقف الرفع"}
                    </small>
                  </li>
                ))}
              </ul>
            )}
            <div className="ds-input">
              <input ref={fileInput} type="file" multiple hidden onChange={(event) => void addFiles(event.target.files)} />
              <button type="button" className="ds-icon" onClick={() => fileInput.current?.click()} aria-label="إرفاق ملفات"><Paperclip size={18} /></button>
              <textarea
                value={draft} rows={2} maxLength={6000} placeholder="التوليد المدفوع متوقف" aria-label="اكتب طلبك" disabled={STUDIO_GENERATION_PAUSED}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); void send(); } }}
              />
              {stream
                ? <button type="button" className="ds-send" onClick={() => abort.current?.abort()} aria-label="إيقاف الرد"><Square size={16} /></button>
                : <button type="submit" className="ds-send" disabled={STUDIO_GENERATION_PAUSED || !draft.trim() || uploading} aria-label="إرسال"><ArrowUp size={18} /></button>}
            </div>
          </form>
        </section>

        <section className="ds-work" aria-label="المعاينة والكود">
          <div className="ds-toolbar">
            <div className="ds-seg" role="tablist" aria-label="طريقة العرض">
              <button type="button" role="tab" aria-selected={view === "preview"} data-on={view === "preview"} onClick={() => setView("preview")}><Eye size={15} />معاينة</button>
              <button type="button" role="tab" aria-selected={view === "code"} data-on={view === "code"} onClick={() => setView("code")}><Code2 size={15} />الكود</button>
            </div>
            {view === "preview" && (
              <div className="ds-seg" aria-label="مقاس المعاينة">
                {DEVICES.map(({ id, label, Icon }) => <button type="button" key={id} data-on={device === id} aria-pressed={device === id} aria-label={label} title={label} onClick={() => setDevice(id)}><Icon size={15} /></button>)}
              </div>
            )}
            <div className="ds-tools">
              <button type="button" className="ds-btn" onClick={() => void copyCode()} disabled={!active}>{copied ? <Check size={15} /> : <Copy size={15} />}{copied ? "تم النسخ" : "نسخ"}</button>
              <button type="button" className="ds-btn" disabled={!active} onClick={() => active && saveBlob(new Blob([active.content], { type: "text/plain;charset=utf-8" }), active.path.split("/").pop() ?? "file.txt")}><Download size={15} />الملف</button>
              <button type="button" className="ds-btn ds-btn-gold" disabled={!files.length} onClick={() => void downloadZip()}><FileArchive size={15} />ZIP</button>
            </div>
          </div>

          {(versions.data?.length ?? 0) > 0 && (
            <div className="ds-versions" aria-label="سجل النسخ">
              <span><History size={14} />النسخ</span>
              <div data-no-translate="true">
                {(versions.data ?? []).map((version) => (
                  <button type="button" key={version.id} data-on={version.id === shownId} aria-pressed={version.id === shownId} title={version.title} onClick={() => { setVersionId(version.id === latest?.id ? null : version.id); setActivePath(null); }}>{version.number}</button>
                ))}
              </div>
            </div>
          )}

          <div className="ds-stage" data-no-translate="true">
            {view === "preview" ? (
              previewDoc
                ? <div className="ds-frame" data-device={device}><iframe key={shownId} title="معاينة حية" sandbox="allow-scripts" referrerPolicy="no-referrer" srcDoc={previewDoc} /></div>
                : <p className="ds-hint ds-stage-empty">{stream ? "تظهر المعاينة فور اكتمال الكود." : "افتح نسخة محفوظة من محادثاتك لعرضها هنا. التوليد الجديد متوقف."}</p>
            ) : files.length ? (
              <div className="ds-code">
                <div className="ds-tabs" role="tablist">
                  {files.map((file) => <button type="button" key={file.path} role="tab" aria-selected={file.path === active?.path} data-on={file.path === active?.path} onClick={() => setActivePath(file.path)}>{file.path}</button>)}
                </div>
                <pre dir="ltr"><code>{active?.content}</code></pre>
              </div>
            ) : <p className="ds-hint ds-stage-empty">سيظهر الكود المولّد هنا.</p>}
          </div>
        </section>
      </div>
    </div>
  );
}
