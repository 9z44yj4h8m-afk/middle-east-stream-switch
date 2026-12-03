import { Link } from "@tanstack/react-router";
import {
  Check,
  Copy,
  Home,
  Plus,
  Settings,
  Sparkles,
  Library,
  Mail,
  UserRound,
  LogOut,
  BookOpen,
  Tv,
  PenLine,
  Globe,
  Film,
  Code2,
  Smartphone,
  MessagesSquare,
  Palette,
  LoaderCircle,
} from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type DragEvent,
  type ClipboardEvent,
} from "react";

import { AiWorkspaceDialogs } from "@/components/ai-workspace-dialogs";
import { useMember } from "@/components/member-provider";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { parseAiLibrary, type AiConversation } from "@/lib/ai-workspace";
import { AiVideoStudio } from "@/components/ai-video-studio";
import { AiDesignResult } from "@/components/ai-design-result";
import { AiOutputCards } from "@/components/ai-output-cards";
import { studioModes, type StudioMode } from "@/lib/ai-studio";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputTextarea,
  PromptInputFooter,
  PromptInputSubmit,
} from "@/components/ai-elements/prompt-input";
import { AiAttachmentPicker, AiAttachmentPreview } from "@/components/ai-attachment-picker";
import {
  AI_ATTACHMENT_MAX_COUNT,
  AiAttachmentsSchema,
  readAiAttachment,
  type AiAttachment,
} from "@/lib/ai-attachments";
import type {
  AiGeneratedFile,
  AiGeneratedImage,
  AiGeneratedVideo,
} from "@/lib/ai-media-outputs";
import { Button } from "@/components/ui/button";
import {
  AI_THEME_PRESETS,
  contrastOnHex,
  defaultAiPageConfig,
  resolvedAiLogoSrc,
  useAiPageConfig,
  type AiThemePresetId,
} from "@/lib/ai-page-config";

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  attachments?: AiAttachment[];
  files?: AiGeneratedFile[];
  images?: AiGeneratedImage[];
  videos?: AiGeneratedVideo[];
  statusText?: string;
};

const STORAGE_KEY = "almoghani_ai_chat_v1";
const THEME_OVERRIDE_KEY = "almoghani_ai_theme_preset_v1";

function loadSaved(key: string): ChatMessage[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (m): m is ChatMessage =>
          !!m &&
          typeof m.id === "string" &&
          (m.role === "user" || m.role === "assistant") &&
          typeof m.content === "string" &&
          m.content.trim().length > 0,
      )
      .slice(-30);
  } catch {
    return [];
  }
}

export function AlmoghaniAiPage() {
  const { user, ready } = useMember();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const storageKey = `${STORAGE_KEY}:${user?.id ?? "guest"}`;
  const [view, setView] = useState<"library" | "contact" | null>(null);
  const [studioMode, setStudioMode] = useState<StudioMode | "video">("chat");
  const [conversations, setConversations] = useState<AiConversation[]>([]);
  const [chatId, setChatId] = useState("");
  const { data: loadedConfig } = useAiPageConfig();
  const savedConfig = loadedConfig ?? defaultAiPageConfig;
  const [selectedPresetId, setSelectedPresetId] = useState<
    Exclude<AiThemePresetId, "custom"> | null
  >(null);
  const [dropping, setDropping] = useState(false);
  const selectedPreset = selectedPresetId
    ? AI_THEME_PRESETS.find((preset) => preset.id === selectedPresetId)
    : undefined;
  const active = selectedPreset
    ? {
        ...savedConfig,
        themePreset: selectedPreset.id,
        accentColor: selectedPreset.accentColor,
        bgColor: selectedPreset.bgColor,
        surfaceColor: selectedPreset.surfaceColor,
        textColor: selectedPreset.textColor,
        mutedTextColor: selectedPreset.mutedTextColor,
        headingColor: selectedPreset.headingColor,
      }
    : savedConfig;
  const logoSrc = resolvedAiLogoSrc(active);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [hydratedKey, setHydratedKey] = useState("");
  const [input, setInput] = useState("");
  const [attachments, setAttachments] = useState<AiAttachment[]>([]);
  const [readingAttachments, setReadingAttachments] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(THEME_OVERRIDE_KEY);
      if (stored && AI_THEME_PRESETS.some((p) => p.id === stored)) {
        setSelectedPresetId(stored as Exclude<AiThemePresetId, "custom">);
      }
    } catch {
      /* storage unavailable */
    }
  }, []);

  function chooseColorPreset(id: Exclude<AiThemePresetId, "custom">) {
    setSelectedPresetId(id);
    try {
      localStorage.setItem(THEME_OVERRIDE_KEY, id);
    } catch {
      /* storage unavailable */
    }
  }

  async function attachIncomingFiles(incoming: File[]) {
    if (!incoming.length || streaming || readingAttachments) return;
    if (incoming.length + attachments.length > AI_ATTACHMENT_MAX_COUNT) {
      setError("يمكن إرفاق 3 ملفات في الرسالة الواحدة.");
      return;
    }
    setReadingAttachments(true);
    setError("");
    try {
      const added = await Promise.all(incoming.map(readAiAttachment));
      const parsed = AiAttachmentsSchema.safeParse([...attachments, ...added]);
      if (!parsed.success)
        throw new Error(parsed.error.issues[0]?.message ?? "تعذّر إرفاق الملفات.");
      setAttachments(parsed.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذّر إرفاق الملف.");
    } finally {
      setReadingAttachments(false);
    }
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDropping(false);
    const dropped = Array.from(event.dataTransfer.files ?? []);
    if (dropped.length) void attachIncomingFiles(dropped);
  }

  function handlePaste(event: ClipboardEvent<HTMLTextAreaElement>) {
    const pastedFiles = Array.from(event.clipboardData.files ?? []);
    if (pastedFiles.length) {
      event.preventDefault();
      void attachIncomingFiles(pastedFiles);
    }
  }

  const hasActiveVideoJob = messages.some((m) =>
    m.videos?.some((v) => v.status === "queued" || v.status === "in_progress"),
  );

  function updateVideoStatus(
    messageId: string,
    videoId: string,
    status: AiGeneratedVideo["status"],
  ) {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === messageId && m.videos
          ? { ...m, videos: m.videos.map((v) => (v.id === videoId ? { ...v, status } : v)) }
          : m,
      ),
    );
  }

  useEffect(() => {
    if (!ready) return;
    stopReply();
    setAttachments([]);
    setMessages(loadSaved(storageKey));
    try {
      setConversations(
        parseAiLibrary(JSON.parse(localStorage.getItem(`${storageKey}:library`) ?? "[]")),
      );
      setChatId(localStorage.getItem(`${storageKey}:id`) || crypto.randomUUID());
    } catch {
      setConversations([]);
      setChatId(crypto.randomUUID());
    }
    setHydrated(true);
    setHydratedKey(storageKey);
  }, [ready, storageKey]);

  useEffect(() => {
    if (!hydrated || hydratedKey !== storageKey || streaming || !chatId) return;
    const completed = messages
      .filter((m) => m.content.trim().length > 0)
      .slice(-30)
      .map(({ id, role, content }) => ({ id, role, content }));
    try {
      localStorage.setItem(storageKey, JSON.stringify(completed));
      localStorage.setItem(`${storageKey}:id`, chatId);
    } catch {
      /* storage unavailable */
    }
    if (!completed.length) return;
    const chat: AiConversation = {
      id: chatId,
      title: (completed.find((m) => m.role === "user")?.content || "محادثة جديدة").slice(0, 120),
      messages: completed,
      updated_at: new Date().toISOString(),
    };
    setConversations((prev) => {
      const next = [chat, ...prev.filter((c) => c.id !== chatId)].slice(0, 100);
      try {
        localStorage.setItem(`${storageKey}:library`, JSON.stringify(next));
      } catch {
        /* storage full */
      }
      return next;
    });
    if (user)
      void supabase
        .from("ai_conversations")
        .upsert({ ...chat, user_id: user.id })
        .then(({ error: saveError }) => {
          if (saveError) setError("تعذّر حفظ المحادثة في حسابك؛ النسخة محفوظة على هذا الجهاز.");
          else void qc.invalidateQueries({ queryKey: ["ai-library", user.id] });
        });
  }, [messages, hydrated, hydratedKey, streaming, chatId, storageKey, user, qc]);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, streaming]);

  useEffect(() => () => abortRef.current?.abort(), []);
  useEffect(() => {
    if (studioMode !== "video") textareaRef.current?.focus();
  }, [studioMode]);

  function resizeInput(el: HTMLTextAreaElement | null) {
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }

  function stopReply() {
    abortRef.current?.abort();
    abortRef.current = null;
    setStreaming(false);
  }

  function startNewChat() {
    stopReply();
    setAttachments([]);
    setMessages([]);
    setError("");
    setInput("");
    setChatId(crypto.randomUUID());
    resizeInput(textareaRef.current);
    try {
      localStorage.removeItem(storageKey);
    } catch {
      /* ignore */
    }
  }

  function selectChat(chat: AiConversation) {
    stopReply();
    setAttachments([]);
    setChatId(chat.id);
    setMessages(chat.messages);
    setError("");
    setInput("");
  }
  function deleteChat(id: string) {
    setConversations((prev) => {
      const next = prev.filter((chat) => chat.id !== id);
      try {
        localStorage.setItem(`${storageKey}:library`, JSON.stringify(next));
      } catch {
        /* storage unavailable */
      }
      return next;
    });
    if (chatId === id) startNewChat();
  }
  async function signOut() {
    stopReply();
    setHydrated(false);
    setMessages([]);
    setConversations([]);
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  }

  async function copyReply(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 1800);
    } catch {
      /* clipboard unavailable */
    }
  }

  async function sendMessage(rawText: string) {
    const text = rawText.trim() || (attachments.length ? "اقرأ المرفقات وساعدني بشأنها." : "");
    if (!text || streaming || readingAttachments) return;
    if (!user) {
      setError("سجّل الدخول أولًا لاستخدام المغني الذكي.");
      return;
    }
    setError("");
    setInput("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";

    const sentAttachments = attachments;
    setAttachments([]);
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: text,
      attachments: sentAttachments,
    };
    const assistantId = `a-${Date.now() + 1}`;
    const history = [...messages.filter((m) => m.content.trim().length > 0).slice(-28), userMsg];

    setMessages([...history, { id: assistantId, role: "assistant", content: "" }]);
    setStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) throw new Error("سجّل الدخول أولًا لاستخدام المغني الذكي.");
      const conversationTurns = history.map(({ role, content }) => ({
        role,
        content: content.slice(0, role === "assistant" ? 12000 : 4000),
      }));
      const res = await fetch("/api/public/almoghani-ai", {
        method: "POST",
        headers: { "content-type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          messages: conversationTurns,
          attachments: sentAttachments,
          mode: studioMode === "video" ? "chat" : studioMode,
          enableTools: true,
          hasActiveVideoJob,
        }),
        signal: controller.signal,
      });

      if (!res.ok || !res.body) {
        const errBody = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(errBody?.error || "تعذّر الاتصال، حاول مرة أخرى.");
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const parts = buffer.split("\n\n");
        buffer = parts.pop() ?? "";
        for (const chunk of parts) {
          const line = chunk.trim();
          if (!line.startsWith("data:")) continue;
          let evt: {
            type?: string;
            text?: string;
            message?: string;
            file?: AiGeneratedFile;
            image?: AiGeneratedImage;
            video?: AiGeneratedVideo;
          };
          try {
            evt = JSON.parse(line.slice(5).trim()) as typeof evt;
          } catch {
            continue;
          }
          if (evt.type === "delta" && evt.text) {
            const piece = evt.text;
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId ? { ...m, content: m.content + piece, statusText: "" } : m,
              ),
            );
          } else if (evt.type === "status" && typeof evt.message === "string") {
            const statusText = evt.message;
            setMessages((prev) =>
              prev.map((m) => (m.id === assistantId ? { ...m, statusText } : m)),
            );
          } else if (evt.type === "file" && evt.file) {
            const file = evt.file;
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId ? { ...m, files: [...(m.files ?? []), file] } : m,
              ),
            );
          } else if (evt.type === "image" && evt.image) {
            const image = evt.image;
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId ? { ...m, images: [...(m.images ?? []), image] } : m,
              ),
            );
          } else if (evt.type === "video" && evt.video) {
            const video = evt.video;
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId ? { ...m, videos: [...(m.videos ?? []), video] } : m,
              ),
            );
          } else if (evt.type === "error" && evt.message) {
            setError(evt.message);
          }
        }
      }
    } catch (err) {
      if ((err as Error)?.name !== "AbortError") {
        setError((err as Error)?.message || "تعذّر الحصول على رد، حاول مرة أخرى.");
        setAttachments(sentAttachments);
        setInput(rawText);
        setMessages((prev) =>
          prev.filter(
            (m) =>
              !(
                m.id === assistantId &&
                !m.content.trim() &&
                !m.files?.length &&
                !m.images?.length &&
                !m.videos?.length
              ),
          ),
        );
      }
    } finally {
      abortRef.current = null;
      setStreaming(false);
      setMessages((prev) =>
        prev.map((m) => (m.id === assistantId ? { ...m, statusText: "" } : m)),
      );
      textareaRef.current?.focus();
    }
  }

  const shellStyle = {
    "--background": active.bgColor,
    "--surface": active.surfaceColor,
    "--foreground": active.textColor,
    "--muted-foreground": active.mutedTextColor,
    "--primary": active.accentColor,
    "--primary-foreground": contrastOnHex(active.accentColor),
    "--ai-heading": active.headingColor,
    "--ai-font": `"${active.fontFamily}", sans-serif`,
    "--ai-font-size": `${active.fontSize}px`,
  } as CSSProperties;

  return (
    <div dir="rtl" className="almoghani-ai-shell" style={shellStyle}>
      <header className="almoghani-ai-header">
        <div className="almoghani-ai-brand">
          <img src={logoSrc} alt="" className="almoghani-ai-emblem" />
          <div>
            <strong>{active.brandTitle}</strong>
            <small>{active.brandSubtitle}</small>
          </div>
        </div>
        <div className="almoghani-ai-actions">
          <Button asChild variant="outline" size="sm">
            <Link to="/">
              <Home />
              <span>{active.homeLabel}</span>
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            size="icon"
            className="almoghani-ai-settings-btn"
            aria-label="إعدادات الصفحة"
            title="إعدادات الصفحة"
          >
            <Link to="/admin_ai">
              <Settings />
            </Link>
          </Button>
        </div>
      </header>

      <nav className="ai-workspace-nav" aria-label="قائمة المغني الذكي">
        <Button onClick={startNewChat}>
          <Plus />
          <span>محادثة جديدة</span>
        </Button>
        <Button variant="ghost" onClick={() => setView("library")}>
          <Library />
          <span>المكتبة</span>
        </Button>
        <Button variant="ghost" onClick={() => setView("contact")}>
          <Mail />
          <span>راسلني</span>
        </Button>
        <div className="ai-account-actions">
          {user ? (
            <>
              <span className="ai-account-name">
                <UserRound />
                {user.email}
              </span>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => void signOut()}
                title="تسجيل الخروج"
                aria-label="تسجيل الخروج"
              >
                <LogOut />
              </Button>
            </>
          ) : (
            <Button asChild variant="outline">
              <Link to="/auth">
                <UserRound />
                دخول / إنشاء حساب
              </Link>
            </Button>
          )}
        </div>
      </nav>

      <nav className="ai-studio-tabs" aria-label="أدوات الاستوديو">
        {studioModes.map((mode) => (
          <Button
            key={mode.id}
            variant={studioMode === mode.id ? "default" : "ghost"}
            aria-pressed={studioMode === mode.id}
            disabled={streaming}
            onClick={() => setStudioMode(mode.id)}
          >
            {mode.id === "web" ? (
              <Code2 />
            ) : mode.id === "install" ? (
              <Smartphone />
            ) : mode.id === "social" ? (
              <MessagesSquare />
            ) : (
              <PenLine />
            )}
            {mode.title}
          </Button>
        ))}
        <Button
          variant={studioMode === "video" ? "default" : "ghost"}
          aria-pressed={studioMode === "video"}
          disabled={streaming}
          onClick={() => setStudioMode("video")}
        >
          <Film />
          إنشاء فيديو
        </Button>
      </nav>

      <section className="ai-theme-bar" aria-label="نماذج الألوان للتصميم">
        <span className="ai-theme-bar-label">
          <Palette />
          <span>نماذج الألوان ({AI_THEME_PRESETS.length})</span>
        </span>
        <div className="ai-theme-bar-list" role="radiogroup" aria-label="اختيار نموذج الألوان">
          {AI_THEME_PRESETS.map((preset) => {
            const isCurrent = active.themePreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                role="radio"
                aria-checked={isCurrent}
                className={isCurrent ? "ai-theme-chip is-active" : "ai-theme-chip"}
                onClick={() => chooseColorPreset(preset.id)}
              >
                <span className="ai-ctrl-swatches" aria-hidden="true">
                  <i style={{ background: preset.bgColor }} />
                  <i style={{ background: preset.accentColor }} />
                  <i style={{ background: preset.textColor }} />
                </span>
                <span>{preset.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      <main ref={listRef} className="almoghani-ai-scroll" aria-live="polite">
        <div hidden={studioMode !== "video"}>
          <AiVideoStudio key={user?.id ?? "guest"} userId={user?.id ?? null} />
        </div>
        {studioMode === "video" ? null : messages.length === 0 ? (
          <section className="almoghani-ai-welcome">
            <div className="almoghani-ai-welcome-badge">
              <img src={logoSrc} alt={active.welcomeTitle} />
            </div>
            <h1>
              {studioMode === "chat"
                ? active.welcomeTitle
                : studioModes.find((mode) => mode.id === studioMode)?.title}
            </h1>
            <p>
              {studioMode === "chat"
                ? active.welcomeSubtitle
                : studioModes.find((mode) => mode.id === studioMode)?.placeholder}
            </p>
            {studioMode !== "chat" && (
              <div className="almoghani-ai-prompts">
                {(studioMode === "web"
                  ? [
                      "صمم متجرًا عربيًا متكاملًا بملف HTML واحد",
                      "صمم واجهة تطبيق للبث المباشر بملف HTML واحد",
                    ]
                  : studioMode === "install"
                    ? [
                        "جهّز متطلبات تحويل موقعي إلى تطبيق على آيفون وأندرويد",
                        "اكتب ملف manifest لتثبيت موقعي كتطبيق",
                      ]
                    : [
                        "جهّز خطة محتوى أسبوعية لإنستغرام لجمهور سعودي",
                        "اكتب سيناريو فيديو قصير لترويج تطبيق بث مباشر",
                      ]
                ).map((prompt) => (
                  <Button
                    variant="outline"
                    className="almoghani-ai-prompt"
                    key={prompt}
                    onClick={() => {
                      setInput(prompt);
                      textareaRef.current?.focus();
                    }}
                  >
                    <PenLine />
                    <span>{prompt}</span>
                  </Button>
                ))}
              </div>
            )}
            {studioMode === "chat" && active.sections.length > 0 && (
              <div
                className={
                  active.layoutStyle === "list"
                    ? "almoghani-ai-prompts is-list"
                    : "almoghani-ai-prompts"
                }
              >
                {active.sections.map((sec) => (
                  <Button
                    variant="outline"
                    key={sec.id}
                    type="button"
                    className="almoghani-ai-prompt"
                    onClick={() => void sendMessage(sec.prompt)}
                  >
                    {sec.icon === "book" ? (
                      <BookOpen />
                    ) : sec.icon === "tv" ? (
                      <Tv />
                    ) : sec.icon === "pen" ? (
                      <PenLine />
                    ) : sec.icon === "globe" ? (
                      <Globe />
                    ) : (
                      <Sparkles />
                    )}
                    <span>
                      {sec.title}
                      {sec.description && <small>{sec.description}</small>}
                    </span>
                  </Button>
                ))}
              </div>
            )}
          </section>
        ) : (
          <div className="almoghani-ai-thread">
            {messages.map((m) => (
              <Message from={m.role} key={m.id} className="almoghani-ai-turn max-w-full">
                {m.role === "assistant" && (
                  <div className="almoghani-ai-meta">
                    <span className="almoghani-ai-bot-tag">
                      <img src={logoSrc} alt="" className="size-5 rounded-sm" />
                      <span>{active.brandTitle}</span>
                    </span>
                    {m.content.trim().length > 0 && !streaming && (
                      <Button
                        variant="ghost"
                        size="sm"
                        type="button"
                        className="almoghani-ai-copy"
                        onClick={() => void copyReply(m.id, m.content)}
                        aria-label="نسخ الرد"
                      >
                        {copiedId === m.id ? <Check /> : <Copy />}
                        <span>{copiedId === m.id ? "تم النسخ" : "نسخ"}</span>
                      </Button>
                    )}
                  </div>
                )}
                <MessageContent className="almoghani-ai-bubble">
                  {m.role === "user" ? (
                    <>
                      <AiAttachmentPreview attachments={m.attachments ?? []} />
                      <p>{m.content}</p>
                    </>
                  ) : m.content || m.files?.length || m.images?.length || m.videos?.length ? (
                    <>
                      {m.content && (
                        <MessageResponse isAnimating={streaming}>{m.content}</MessageResponse>
                      )}
                      {m.statusText && (
                        <p className="ai-output-status" role="status">
                          <LoaderCircle className="animate-spin" />
                          <span>{m.statusText}</span>
                        </p>
                      )}
                      <AiOutputCards
                        files={m.files ?? []}
                        images={m.images ?? []}
                        videos={m.videos ?? []}
                        userId={user?.id ?? null}
                        onVideoStatusChange={(videoId, next) =>
                          updateVideoStatus(m.id, videoId, next)
                        }
                      />
                      {!streaming &&
                        m.content &&
                        !m.files?.some((f) => f.mimeType === "text/html") && (
                          <AiDesignResult content={m.content} />
                        )}
                    </>
                  ) : m.statusText ? (
                    <p className="ai-output-status" role="status">
                      <LoaderCircle className="animate-spin" />
                      <span>{m.statusText}</span>
                    </p>
                  ) : (
                    <span className="almoghani-ai-dots" aria-label="جاري الكتابة">
                      <span />
                      <span />
                      <span />
                    </span>
                  )}
                </MessageContent>
              </Message>
            ))}
          </div>
        )}
      </main>

      {error && (
        <div role="alert" className="almoghani-ai-error">
          <span>{error}</span>
          <button type="button" onClick={() => setError("")} aria-label="إغلاق التنبيه">
            ×
          </button>
        </div>
      )}

      <div
        hidden={studioMode === "video"}
        className={dropping ? "almoghani-ai-composer is-dropping" : "almoghani-ai-composer"}
        onDragOver={(e) => {
          e.preventDefault();
          if (!dropping) setDropping(true);
        }}
        onDragLeave={() => setDropping(false)}
        onDrop={handleDrop}
      >
        <AiAttachmentPreview
          attachments={attachments}
          {...(!streaming && !readingAttachments
            ? {
                onRemove: (index: number) =>
                  setAttachments((files) => files.filter((_, i) => i !== index)),
              }
            : {})}
        />
        <PromptInput
          className="ai-studio-composer"
          maxFiles={0}
          onSubmit={() => sendMessage(input)}
        >
          <PromptInputTextarea
            ref={textareaRef}
            rows={1}
            value={input}
            onPaste={handlePaste}
            onChange={(e) => {
              setInput(e.target.value);
              resizeInput(e.target);
            }}
            placeholder={
              studioMode === "chat" || studioMode === "video"
                ? active.inputPlaceholder
                : studioModes.find((mode) => mode.id === studioMode)?.placeholder
            }
            aria-label="اكتب سؤالك للمغني الذكي"
            maxLength={4000}
          />
          <PromptInputFooter>
            <AiAttachmentPicker
              attachments={attachments}
              onChange={setAttachments}
              onError={setError}
              disabled={streaming}
              onBusyChange={setReadingAttachments}
            />
            <PromptInputSubmit
              status={streaming ? "streaming" : "ready"}
              onStop={stopReply}
              className="almoghani-ai-send"
              disabled={
                !streaming && (readingAttachments || (!input.trim() && !attachments.length))
              }
              aria-label={streaming ? "إيقاف الرد" : "إرسال السؤال"}
            />
          </PromptInputFooter>
        </PromptInput>
      </div>

      <AiWorkspaceDialogs
        view={view}
        onClose={() => setView(null)}
        config={active}
        theme={shellStyle}
        localConversations={conversations}
        onSelect={selectChat}
        onDelete={deleteChat}
      />
    </div>
  );
}
