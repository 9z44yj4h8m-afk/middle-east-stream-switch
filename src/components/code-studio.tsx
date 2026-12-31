import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import CodeMirror from "@uiw/react-codemirror";
import { html as htmlLanguage } from "@codemirror/lang-html";
import { css as cssLanguage } from "@codemirror/lang-css";
import { javascript } from "@codemirror/lang-javascript";
import { keymap } from "@codemirror/view";
import { Prec } from "@codemirror/state";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { Bot, Copy, Download, Upload, Eye, FilePlus, FileText, Folder, FolderOpen, FolderPlus, Globe, Maximize2, Minimize2, Monitor, Moon, Pencil, Plus, Redo2, Save, Smartphone, Sun, Tablet, Trash2, Undo2, ZoomIn, ZoomOut, Code2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { askCodeAssistant } from "@/lib/code-assistant.functions";
import { importCodeZip, MAX_ZIP_BYTES, type ImportedCode } from "@/lib/code-zip";
import { MAX_PROJECT_BYTES, addFile, addFolder, buildPreviewDocument, createHistory, createSlug, defaultProject, findEntry, languageOf, parseProject, projectBytes, projectTree, pushHistory, redoHistory, removePath, renamePath, undoHistory, updateFile, type CodeProject, type History } from "@/lib/code-project";
import "./code-studio.css";

const DRAFT_KEY = "almoghani-code-draft-v2";
const DEVICES = { desktop: null, tablet: { width: 768, height: 1024 }, mobile: { width: 375, height: 667 } } as const;
type Device = keyof typeof DEVICES;
type Theme = "dark" | "light";
type Draft = { name: string; projectId: string | null; slug: string | null; project: CodeProject; active: string; theme: Theme };
type SavedProject = { id: string; name: string; updated_at: string; published_slug: string | null };
type NameDialog = { kind: "file" | "folder" | "rename"; value: string; from?: string };
type ChatLine = { role: "user" | "assistant"; text: string };

function loadDraft(): Draft {
  const fresh: Draft = { name: "مشروعي", projectId: null, slug: null, project: defaultProject(), active: "index.html", theme: "dark" };
  try {
    const raw = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? "null") as Partial<Draft> | null;
    const project = parseProject(raw?.project);
    if (!raw || !project || project.files.length === 0) return fresh;
    return {
      name: typeof raw.name === "string" && raw.name ? raw.name.slice(0, 80) : fresh.name,
      projectId: typeof raw.projectId === "string" ? raw.projectId : null,
      slug: typeof raw.slug === "string" ? raw.slug : null,
      project,
      active: typeof raw.active === "string" && project.files.some((file) => file.path === raw.active) ? raw.active : (project.files[0]?.path ?? ""),
      theme: raw.theme === "light" ? "light" : "dark",
    };
  } catch {
    return fresh;
  }
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export default function CodeStudio() {
  const initial = useMemo(loadDraft, []);
  const [history, setHistory] = useState<History<CodeProject>>(() => createHistory(initial.project));
  const [active, setActive] = useState(initial.active);
  const [name, setName] = useState(initial.name);
  const [projectId, setProjectId] = useState(initial.projectId);
  const [slug, setSlug] = useState(initial.slug);
  const [theme, setTheme] = useState<Theme>(initial.theme);
  const [pane, setPane] = useState<"files" | "code" | "preview">("code");
  const [device, setDevice] = useState<Device>("desktop");
  const [zoom, setZoom] = useState(1);
  const [wide, setWide] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [busy, setBusy] = useState<"save" | "publish" | null>(null);
  const [nameDialog, setNameDialog] = useState<NameDialog | null>(null);
  const [projectsOpen, setProjectsOpen] = useState(false);
  const [projects, setProjects] = useState<SavedProject[] | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [publishOpen, setPublishOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [chat, setChat] = useState<ChatLine[]>([]);
  const [prompt, setPrompt] = useState("");
  const zipInput = useRef<HTMLInputElement>(null);
  const [importing, setImporting] = useState(false);
  const [imported, setImported] = useState<(ImportedCode & { name: string }) | null>(null);
  const lastEdit = useRef({ path: "", time: 0 });

  const project = history.present;
  const file = project.files.find((item) => item.path === active);
  const entry = findEntry(project, active);
  const [previewDoc, setPreviewDoc] = useState(() => buildPreviewDocument(project, entry));
  const [previewKey, setPreviewKey] = useState(0);

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setUserId(data.session?.user.id ?? null));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setUserId(session?.user.id ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setPreviewDoc(buildPreviewDocument(project, entry)), 350);
    return () => clearTimeout(timer);
  }, [project, entry]);

  const draftRef = useRef<Draft>(initial);
  draftRef.current = { name, projectId, slug, project, active, theme };
  useEffect(() => {
    const write = () => {
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify(draftRef.current));
      } catch {
        /* storage full or blocked: the cloud save still works */
      }
    };
    const timer = setTimeout(write, 500);
    window.addEventListener("pagehide", write);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pagehide", write);
    };
  }, [name, projectId, slug, project, active, theme]);

  const commit = useCallback((next: CodeProject, merge = false) => setHistory((current) => pushHistory(current, next, merge)), []);
  const undo = useCallback(() => { lastEdit.current.time = 0; setHistory(undoHistory); }, []);
  const redo = useCallback(() => { lastEdit.current.time = 0; setHistory(redoHistory); }, []);

  useEffect(() => {
    if (!project.files.some((item) => item.path === active)) setActive(project.files[0]?.path ?? "");
  }, [project, active]);

  const extensions = useMemo(() => {
    const language = languageOf(active);
    const keys = Prec.highest(keymap.of([
      { key: "Mod-z", run: () => { undo(); return true; } },
      { key: "Mod-y", run: () => { redo(); return true; } },
      { key: "Mod-Shift-z", run: () => { redo(); return true; } },
    ]));
    return [keys, ...(language === "html" ? [htmlLanguage()] : language === "css" ? [cssLanguage()] : language === "javascript" ? [javascript()] : [])];
  }, [active, undo, redo]);

  const onType = (value: string) => {
    if (!file || value === file.content) return;
    const now = Date.now();
    const merge = lastEdit.current.path === active && now - lastEdit.current.time < 900;
    lastEdit.current = { path: active, time: now };
    commit(updateFile(project, active, value), merge);
  };

  const attempt = (action: () => void) => {
    try {
      action();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "تعذر تنفيذ العملية.");
    }
  };

  const submitName = () => {
    if (!nameDialog) return;
    attempt(() => {
      if (nameDialog.kind === "file") {
        const next = addFile(project, nameDialog.value);
        commit(next);
        setActive(next.files[next.files.length - 1]?.path ?? active);
        setPane("code");
      } else if (nameDialog.kind === "folder") commit(addFolder(project, nameDialog.value));
      else if (nameDialog.from) {
        const next = renamePath(project, nameDialog.from, nameDialog.value);
        commit(next);
        if (active === nameDialog.from || active.startsWith(`${nameDialog.from}/`)) {
          const moved = next.files.find((item) => !project.files.some((old) => old.path === item.path) && item.content === file?.content);
          if (moved) setActive(moved.path);
        }
      }
      setNameDialog(null);
    });
  };

  const requireMember = () => {
    if (userId) return true;
    toast.error("سجّل الدخول أولًا لحفظ مشاريعك ونشرها.");
    return false;
  };

  const save = async (): Promise<string | null> => {
    if (!requireMember()) return null;
    if (projectBytes(project) > MAX_PROJECT_BYTES) {
      toast.error("حجم المشروع أكبر من الحد المسموح.");
      return null;
    }
    setBusy("save");
    const files = project as unknown as NonNullable<Json>;
    const cleanName = name.trim() || "مشروعي";
    const result = projectId
      ? await supabase.from("code_projects").update({ name: cleanName, files, updated_at: new Date().toISOString() }).eq("id", projectId).select("id").maybeSingle()
      : await supabase.from("code_projects").insert({ name: cleanName, files }).select("id").maybeSingle();
    setBusy(null);
    const id = result.data?.id ?? null;
    if (result.error || !id) {
      if (!result.error && projectId) setProjectId(null);
      toast.error(result.error ? "تعذر حفظ المشروع. حاول مرة أخرى." : "هذا المشروع لم يعد موجودًا؛ اضغط حفظ مرة أخرى لحفظه كمشروع جديد.");
      return null;
    }
    setProjectId(id);
    setProjects(null);
    toast.success("تم حفظ المشروع.");
    return id;
  };

  const loadProjects = async () => {
    setProjectsOpen(true);
    setConfirmDelete(null);
    if (!userId) return;
    const { data, error } = await supabase.from("code_projects").select("id,name,updated_at,published_slug").order("updated_at", { ascending: false }).order("id").limit(100);
    if (error) toast.error("تعذر تحميل المشاريع.");
    setProjects(data ?? []);
  };

  const openProject = async (id: string) => {
    const { data, error } = await supabase.from("code_projects").select("name,files,published_slug").eq("id", id).maybeSingle();
    const loaded = parseProject(data?.files);
    if (error || !data || !loaded || loaded.files.length === 0) {
      toast.error("تعذر فتح المشروع.");
      return;
    }
    setHistory(createHistory(loaded));
    setActive(findEntry(loaded) ?? loaded.files[0]?.path ?? "");
    setName(data.name);
    setProjectId(id);
    setSlug(data.published_slug);
    setProjectsOpen(false);
    setPane("code");
  };

  const deleteProject = async (id: string) => {
    const { error } = await supabase.from("code_projects").delete().eq("id", id);
    if (error) {
      toast.error("تعذر حذف المشروع.");
      return;
    }
    setProjects((list) => list?.filter((item) => item.id !== id) ?? null);
    setConfirmDelete(null);
    if (id === projectId) {
      setProjectId(null);
      setSlug(null);
    }
  };

  const newProject = () => {
    setHistory(createHistory(defaultProject()));
    setActive("index.html");
    setName("مشروعي");
    setProjectId(null);
    setSlug(null);
    setProjectsOpen(false);
    setPane("code");
  };

  const publish = async () => {
    if (!requireMember()) return;
    const page = findEntry(project);
    if (!page) {
      toast.error("أضف ملف HTML قبل النشر.");
      return;
    }
    const id = await save();
    if (!id) return;
    setBusy("publish");
    const nextSlug = slug ?? createSlug();
    const { error } = await supabase.from("code_projects").update({ published_slug: nextSlug, published_html: buildPreviewDocument(project, page), published_at: new Date().toISOString() }).eq("id", id);
    setBusy(null);
    if (error) {
      toast.error("تعذر نشر المشروع. حاول مرة أخرى.");
      return;
    }
    setSlug(nextSlug);
    setProjects(null);
    setPublishOpen(true);
  };

  const unpublish = async () => {
    if (!projectId) return;
    const { error } = await supabase.from("code_projects").update({ published_slug: null, published_html: null, published_at: null }).eq("id", projectId);
    if (error) {
      toast.error("تعذر إلغاء النشر.");
      return;
    }
    setSlug(null);
    setProjects(null);
    setPublishOpen(false);
    toast.success("أُلغي النشر وتوقف الرابط.");
  };

  const copyText = async (text: string, done: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(done);
    } catch {
      toast.error("تعذر النسخ. انسخ النص يدويًا.");
    }
  };

  const exportZip = async () => {
    const { default: JSZip } = await import("jszip");
    const zip = new JSZip();
    for (const folder of project.folders) zip.folder(folder);
    for (const item of project.files) zip.file(item.path, item.content);
    const blob = await zip.generateAsync({ type: "blob" });
    downloadBlob(blob, `${(name.trim() || "project").replace(/[^\w\u0600-\u06FF-]+/g, "-")}.zip`);
  };

  const readZip = async (upload: File) => {
    setImporting(true);
    try {
      if (!/\.zip$/i.test(upload.name)) throw new Error("اختر ملفًا بصيغة ZIP.");
      if (upload.size > MAX_ZIP_BYTES) throw new Error("حجم ZIP يجب ألا يتجاوز 2 ميجابايت.");
      const result = await importCodeZip(await upload.arrayBuffer());
      setImported({ ...result, name: upload.name.replace(/\.zip$/i, "").slice(0, 80) || "مشروعي" });
    } catch (error) { toast.error(error instanceof Error ? error.message : "تعذر فتح ZIP."); }
    finally { setImporting(false); }
  };

  const applyImport = () => {
    if (!imported) return;
    lastEdit.current.time = 0;
    commit(imported.project);
    setActive(findEntry(imported.project) ?? imported.project.files[0]?.path ?? "");
    setName(imported.name);
    setProjectId(null);
    setSlug(null);
    setPane("preview");
    setImported(null);
    toast.success("تم فتح المشروع من ZIP. يمكنك التراجع لاستعادة الملفات السابقة.");
  };

  const ask = useServerFn(askCodeAssistant);
  const assistant = useMutation({
    mutationFn: (text: string) => ask({ data: { prompt: text, active, files: project.files } }),
    onSuccess: (result) => {
      if (!result.ok) {
        setChat((lines) => [...lines, { role: "assistant", text: result.error }]);
        return;
      }
      let next = project;
      let changed = 0;
      for (const item of result.files) {
        try {
          next = next.files.some((existing) => existing.path === item.path) ? updateFile(next, item.path, item.content) : addFile(next, item.path, item.content);
          changed += 1;
        } catch {
          /* skip a file the project cannot hold */
        }
      }
      if (changed > 0) {
        lastEdit.current.time = 0;
        commit(next);
        toast.success("طبّق المساعد التعديلات. اضغط «تراجع» لإلغائها.");
      }
      setChat((lines) => [...lines, { role: "assistant", text: result.reply || "تم." }]);
    },
    onError: () => setChat((lines) => [...lines, { role: "assistant", text: "تعذر الوصول إلى المساعد الآن. حاول مرة أخرى." }]),
  });

  const send = () => {
    const text = prompt.trim();
    if (!text || assistant.isPending) return;
    setChat((lines) => [...lines, { role: "user", text }]);
    setPrompt("");
    assistant.mutate(text);
  };

  const size = DEVICES[device];
  const publicUrl = slug ? `${window.location.origin}/w/${slug}` : "";
  const tree = useMemo(() => projectTree(project), [project]);

  return (
    <div className={`code-studio${wide ? " is-wide" : ""}`} data-theme={theme} data-pane={pane} dir="rtl">
      <header className="cs-top">
        <div className="cs-brand">
          <Code2 aria-hidden />
          <h1>محرر الأكواد</h1>
          <input className="cs-name" data-no-translate aria-label="اسم المشروع" value={name} maxLength={80} onChange={(event) => setName(event.target.value)} />
        </div>
        <div className="cs-tools" role="toolbar" aria-label="أدوات المشروع">
          <button type="button" onClick={undo} disabled={history.past.length === 0}><Undo2 aria-hidden />تراجع</button>
          <button type="button" onClick={redo} disabled={history.future.length === 0}><Redo2 aria-hidden />إعادة</button>
          <button type="button" onClick={() => void save()} disabled={busy !== null}><Save aria-hidden />{busy === "save" ? "جارٍ الحفظ…" : "حفظ"}</button>
          <button type="button" onClick={() => void loadProjects()}><FolderOpen aria-hidden />مشاريعي</button>
          <button type="button" onClick={() => zipInput.current?.click()} disabled={importing}><Upload aria-hidden />{importing ? "جارٍ فتح ZIP…" : "رفع ZIP"}</button>
          <input ref={zipInput} hidden type="file" accept=".zip,application/zip" aria-label="ملف مشروع ZIP" onChange={(event) => { const upload = event.target.files?.[0]; event.target.value = ""; if (upload) void readZip(upload); }} />
          <button type="button" onClick={() => void exportZip()}><Download aria-hidden />تصدير ZIP</button>
          <button type="button" className="cs-accent" onClick={() => (slug ? setPublishOpen(true) : void publish())} disabled={busy !== null}><Globe aria-hidden />{busy === "publish" ? "جارٍ النشر…" : "نشر"}</button>
          <button type="button" onClick={() => setAssistantOpen(true)}><Bot aria-hidden />المساعد الذكي</button>
          <button type="button" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>{theme === "dark" ? <Sun aria-hidden /> : <Moon aria-hidden />}{theme === "dark" ? "الوضع الفاتح" : "الوضع الداكن"}</button>
        </div>
      </header>

      <nav className="cs-tabs" aria-label="أقسام المحرر">
        <button type="button" aria-pressed={pane === "files"} onClick={() => setPane("files")}><Folder aria-hidden />الملفات</button>
        <button type="button" aria-pressed={pane === "code"} onClick={() => setPane("code")}><Code2 aria-hidden />الكود</button>
        <button type="button" aria-pressed={pane === "preview"} onClick={() => setPane("preview")}><Eye aria-hidden />المعاينة</button>
      </nav>

      <div className="cs-body">
        <aside className="cs-files" aria-label="ملفات المشروع">
          <div className="cs-pane-head">
            <strong>الملفات</strong>
            <span>
              <button type="button" className="cs-icon" aria-label="ملف جديد" title="ملف جديد" onClick={() => setNameDialog({ kind: "file", value: "" })}><FilePlus aria-hidden /></button>
              <button type="button" className="cs-icon" aria-label="مجلد جديد" title="مجلد جديد" onClick={() => setNameDialog({ kind: "folder", value: "" })}><FolderPlus aria-hidden /></button>
            </span>
          </div>
          <ul>
            {tree.map((item) => (
              <li key={`${item.kind}:${item.path}`} className={item.kind === "file" && item.path === active ? "is-active" : ""} style={{ paddingInlineStart: 8 + item.depth * 16 }}>
                {item.kind === "file" ? (
                  <button type="button" className="cs-file" data-no-translate onClick={() => { setActive(item.path); setPane("code"); }}><FileText aria-hidden /><span dir="ltr">{item.name}</span></button>
                ) : (
                  <span className="cs-file" data-no-translate><Folder aria-hidden /><span dir="ltr">{item.name}</span></span>
                )}
                {item.kind === "folder" && <button type="button" className="cs-icon" aria-label={`ملف جديد داخل ${item.path}`} title="ملف جديد داخل المجلد" onClick={() => setNameDialog({ kind: "file", value: `${item.path}/` })}><Plus aria-hidden /></button>}
                <button type="button" className="cs-icon" aria-label={`إعادة تسمية ${item.path}`} title="إعادة تسمية" onClick={() => setNameDialog({ kind: "rename", value: item.path, from: item.path })}><Pencil aria-hidden /></button>
                <button type="button" className="cs-icon" aria-label={`حذف ${item.path}`} title="حذف" onClick={() => commit(removePath(project, item.path))}><Trash2 aria-hidden /></button>
              </li>
            ))}
          </ul>
          <p className="cs-hint">حذفت ملفًا بالخطأ؟ اضغط «تراجع».</p>
        </aside>

        <section className="cs-editor" aria-label="محرر الكود">
          <div className="cs-pane-head">
            <strong data-no-translate dir="ltr">{active || "—"}</strong>
            <button type="button" onClick={() => file && void copyText(file.content, "تم نسخ الكود.")} disabled={!file}><Copy aria-hidden />نسخ الكود</button>
          </div>
          <div className="cs-code" dir="ltr" data-no-translate>
            {file ? (
              <CodeMirror key={active} value={file.content} theme={theme} height="100%" extensions={extensions} basicSetup={{ history: false, historyKeymap: false }} onChange={onType} aria-label="الكود" />
            ) : (
              <p className="cs-empty" dir="rtl">أنشئ ملفًا لتبدأ الكتابة.</p>
            )}
          </div>
        </section>

        <section className="cs-preview" aria-label="المعاينة المباشرة">
          <div className="cs-pane-head">
            <strong>المعاينة المباشرة</strong>
            <span>
              <button type="button" className="cs-icon" aria-label="معاينة الكمبيوتر" title="كمبيوتر" aria-pressed={device === "desktop"} onClick={() => setDevice("desktop")}><Monitor aria-hidden /></button>
              <button type="button" className="cs-icon" aria-label="معاينة التابلت" title="تابلت" aria-pressed={device === "tablet"} onClick={() => setDevice("tablet")}><Tablet aria-hidden /></button>
              <button type="button" className="cs-icon" aria-label="معاينة الجوال" title="جوال" aria-pressed={device === "mobile"} onClick={() => setDevice("mobile")}><Smartphone aria-hidden /></button>
              <button type="button" className="cs-icon" aria-label="تصغير المعاينة" title="تصغير" disabled={zoom <= 0.5} onClick={() => setZoom((value) => Math.max(0.5, Math.round((value - 0.25) * 100) / 100))}><ZoomOut aria-hidden /></button>
              <output aria-label="نسبة التكبير" dir="ltr">{Math.round(zoom * 100)}%</output>
              <button type="button" className="cs-icon" aria-label="تكبير المعاينة" title="تكبير" disabled={zoom >= 2} onClick={() => setZoom((value) => Math.min(2, Math.round((value + 0.25) * 100) / 100))}><ZoomIn aria-hidden /></button>
              <button type="button" className="cs-icon" aria-label={wide ? "إرجاع حجم المعاينة" : "معاينة بملء الشاشة"} title={wide ? "إرجاع الحجم" : "ملء الشاشة"} onClick={() => setWide(!wide)}>{wide ? <Minimize2 aria-hidden /> : <Maximize2 aria-hidden />}</button>
            </span>
          </div>
          <div className="cs-stage" dir="ltr">
            <div className="cs-frame" style={size ? { width: size.width * zoom, height: size.height * zoom } : { width: "100%", height: "100%" }} data-device={device}>
              <iframe
                key={previewKey}
                title="معاينة الصفحة"
                data-testid="code-preview"
                sandbox="allow-scripts allow-forms allow-modals"
                srcDoc={previewDoc}
                style={size ? { width: size.width, height: size.height, transform: `scale(${zoom})` } : { width: `${100 / zoom}%`, height: `${100 / zoom}%`, transform: `scale(${zoom})` }}
              />
            </div>
          </div>
          <button type="button" className="cs-reload" onClick={() => setPreviewKey((value) => value + 1)}>إعادة تشغيل المعاينة</button>
        </section>
      </div>

      <Dialog open={imported !== null} onOpenChange={(open) => !open && setImported(null)}>
        <DialogContent dir="rtl">
          <DialogHeader>
            <DialogTitle>فتح مشروع ZIP</DialogTitle>
            <DialogDescription>يفتح الملفات كمشروع جديد بدل الملفات الحالية، دون تغيير مشاريعك المحفوظة. يمكنك التراجع بعد الفتح.</DialogDescription>
          </DialogHeader>
          <div className="cs-form">
            <strong data-no-translate>{imported?.name}</strong>
            <p>يدعم ملفات HTML وCSS وJavaScript والملفات النصية، حتى 60 ملفًا و500 كيلوبايت بعد فك الضغط.</p>
            <p>الصور والملفات غير المدعومة والمكتبات والملفات المخفية لا تُستورد. مشاريع React أو Next.js لا تُشغّل هنا مباشرة.</p>
            <output aria-label="عدد الملفات المستوردة">{imported?.project.files.length ?? 0}</output>
            {!!imported?.skipped && <p>ملفات لم تُستورد: <span>{imported.skipped}</span></p>}
            <button type="button" onClick={applyImport}>فتح الملفات والمعاينة</button>
            <button type="button" onClick={() => setImported(null)}>إلغاء</button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={nameDialog !== null} onOpenChange={(open) => !open && setNameDialog(null)}>
        <DialogContent dir="rtl">
          <DialogHeader>
            <DialogTitle>{nameDialog?.kind === "file" ? "ملف جديد" : nameDialog?.kind === "folder" ? "مجلد جديد" : "إعادة تسمية"}</DialogTitle>
            <DialogDescription>اكتب الاسم مع المجلد إن وجد، مثل pages/about.html</DialogDescription>
          </DialogHeader>
          <form className="cs-form" onSubmit={(event) => { event.preventDefault(); submitName(); }}>
            <input autoFocus dir="ltr" data-no-translate aria-label="الاسم" value={nameDialog?.value ?? ""} onChange={(event) => nameDialog && setNameDialog({ ...nameDialog, value: event.target.value })} />
            <button type="submit">تأكيد</button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={projectsOpen} onOpenChange={setProjectsOpen}>
        <DialogContent dir="rtl">
          <DialogHeader>
            <DialogTitle>مشاريعي</DialogTitle>
            <DialogDescription>افتح مشروعًا محفوظًا أو ابدأ مشروعًا جديدًا.</DialogDescription>
          </DialogHeader>
          <div className="cs-form">
            <button type="button" onClick={newProject}>مشروع جديد</button>
            {!userId ? (
              <p>سجّل الدخول لترى مشاريعك المحفوظة. <Link to="/auth" className="cs-link">تسجيل الدخول</Link></p>
            ) : projects === null ? (
              <p>جارٍ تحميل المشاريع…</p>
            ) : projects.length === 0 ? (
              <p>لا توجد مشاريع محفوظة بعد.</p>
            ) : (
              <ul className="cs-projects">
                {projects.map((item) => (
                  <li key={item.id}>
                    <button type="button" className="cs-project" onClick={() => void openProject(item.id)}>
                      <b data-no-translate>{item.name}</b>
                      <small>{item.published_slug ? "منشور · " : ""}<span dir="ltr">{new Date(item.updated_at).toLocaleDateString("en-GB")}</span></small>
                    </button>
                    {confirmDelete === item.id ? (
                      <button type="button" className="cs-danger" onClick={() => void deleteProject(item.id)}>تأكيد الحذف</button>
                    ) : (
                      <button type="button" className="cs-icon" aria-label={`حذف المشروع ${item.name}`} onClick={() => setConfirmDelete(item.id)}><Trash2 aria-hidden /></button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={publishOpen} onOpenChange={setPublishOpen}>
        <DialogContent dir="rtl">
          <DialogHeader>
            <DialogTitle>رابط موقعك المنشور</DialogTitle>
            <DialogDescription>أي شخص معه هذا الرابط يستطيع فتح صفحتك.</DialogDescription>
          </DialogHeader>
          <div className="cs-form">
            <input readOnly dir="ltr" data-no-translate aria-label="رابط الموقع المنشور" value={publicUrl} onFocus={(event) => event.target.select()} />
            <button type="button" onClick={() => void copyText(publicUrl, "تم نسخ الرابط.")}>نسخ الرابط</button>
            <a className="cs-link" href={publicUrl} target="_blank" rel="noreferrer">فتح الموقع</a>
            <button type="button" onClick={() => void publish()} disabled={busy !== null}>تحديث النسخة المنشورة</button>
            <button type="button" className="cs-danger" onClick={() => void unpublish()}>إلغاء النشر</button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={assistantOpen} onOpenChange={setAssistantOpen}>
        <DialogContent dir="rtl">
          <DialogHeader>
            <DialogTitle>المساعد البرمجي الذكي</DialogTitle>
            <DialogDescription>اطلب منه كتابة كود أو إصلاح خطأ، وسيعدّل ملفات مشروعك مباشرة.</DialogDescription>
          </DialogHeader>
          {!userId ? (
            <p className="cs-form">المساعد متاح للأعضاء المسجلين. <Link to="/auth" className="cs-link">تسجيل الدخول</Link></p>
          ) : (
            <div className="cs-form">
              <div className="cs-chat" aria-live="polite">
                {chat.length === 0 && <p>مثال: أضف قائمة تنقل علوية وزرًا يغيّر لون الخلفية.</p>}
                {chat.map((line, index) => (
                  <p key={index} className={`site-user-content cs-line-${line.role}`} dir="auto">{line.text}</p>
                ))}
                {assistant.isPending && <p>المساعد يكتب الكود…</p>}
              </div>
              <textarea aria-label="طلبك للمساعد" rows={3} maxLength={2000} value={prompt} placeholder="اكتب طلبك هنا" onChange={(event) => setPrompt(event.target.value)} />
              <button type="button" onClick={send} disabled={assistant.isPending || !prompt.trim()}>إرسال</button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
