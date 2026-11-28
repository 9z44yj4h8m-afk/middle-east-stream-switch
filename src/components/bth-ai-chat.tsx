import type { ChatStatus } from "ai";
import { Check, Copy, Plus } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import aiAssistantIcon from "@/assets/ai-assistant-icon.png";
import {
  Conversation,
  ConversationContent,
  ConversationEmptyState,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import {
  Message,
  MessageAction,
  MessageActions,
  MessageContent,
  MessageResponse,
} from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputFooter,
  PromptInputSubmit,
  PromptInputTextarea,
  type PromptInputMessage,
} from "@/components/ai-elements/prompt-input";
import { Shimmer } from "@/components/ai-elements/shimmer";
import { supabase } from "@/integrations/supabase/client";
import { AiAttachmentPicker, AiAttachmentPreview } from "@/components/ai-attachment-picker";
import type { AiAttachment } from "@/lib/ai-attachments";

type ChatItem = { id: string; role: "user" | "assistant"; content: string; attachments?: AiAttachment[] };

const STORAGE_PREFIX = "bth_dashboard_ai_chat_v1";

function loadHistory(key: string): ChatItem[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is ChatItem =>
          Boolean(item) &&
          typeof item.id === "string" &&
          (item.role === "user" || item.role === "assistant") &&
          typeof item.content === "string" &&
          item.content.trim().length > 0,
      )
      .slice(-24);
  } catch {
    return [];
  }
}

export function BthAiChat({
  userId = "guest",
  authHint,
}: {
  userId?: string;
  authHint?: ReactNode;
}) {
  const storageKey = `${STORAGE_PREFIX}:${userId}`;
  const [messages, setMessages] = useState<ChatItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [input, setInput] = useState("");
  const [attachments, setAttachments] = useState<AiAttachment[]>([]);
  const [readingAttachments, setReadingAttachments] = useState(false);
  const [status, setStatus] = useState<ChatStatus>("ready");
  const [error, setError] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    setAttachments([]);
    setMessages(loadHistory(storageKey));
    setHydrated(true);
  }, [storageKey]);

  useEffect(() => {
    if (!hydrated || status === "submitted" || status === "streaming") return;
    try {
      const completed = messages.filter((m) => m.content.trim().length > 0).slice(-24).map(({ id, role, content }) => ({ id, role, content }));
      localStorage.setItem(storageKey, JSON.stringify(completed));
    } catch {
      /* storage unavailable */
    }
  }, [hydrated, messages, status, storageKey]);

  useEffect(() => () => abortRef.current?.abort(), []);

  function stopReply() {
    abortRef.current?.abort();
    abortRef.current = null;
    setStatus("ready");
  }

  function resetChat() {
    stopReply();
    setAttachments([]);
    setMessages([]);
    setInput("");
    setError("");
    try {
      localStorage.removeItem(storageKey);
    } catch {
      /* ignore */
    }
  }

  async function copyMessage(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 1800);
    } catch {
      /* clipboard unavailable */
    }
  }

  async function handlePromptSubmit(message: PromptInputMessage) {
    const text = message.text.trim() || (attachments.length ? "اقرأ المرفقات وساعدني بشأنها." : "");
    if (!text || readingAttachments || status === "submitted" || status === "streaming") return;

    setError("");
    setInput("");
    const sentAttachments = attachments;
    setAttachments([]);
    const userMsg: ChatItem = { id: `u-${Date.now()}`, role: "user", content: text, attachments: sentAttachments };
    const assistantId = `a-${Date.now() + 1}`;
    const nextHistory = [
      ...messages.filter((m) => m.content.trim().length > 0).slice(-22),
      userMsg,
    ];

    setMessages([...nextHistory, { id: assistantId, role: "assistant", content: "" }]);
    setStatus("submitted");

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) throw new Error("سجّل الدخول أولًا لاستخدام المساعد الذكي.");

      const userTurns = nextHistory
        .filter((m) => m.role === "user")
        .map(({ content }) => ({ role: "user" as const, content }));
      const response = await fetch("/api/public/almoghani-ai", {
        method: "POST",
        headers: { "content-type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ messages: userTurns, attachments: sentAttachments }),
        signal: controller.signal,
      });

      if (!response.ok || !response.body) {
        const errBody = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(errBody?.error || "تعذّر الاتصال بالمساعد، حاول مرة أخرى.");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let receivedFirstChunk = false;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const frames = buffer.split("\n\n");
        buffer = frames.pop() ?? "";
        for (const frame of frames) {
          const line = frame.trim();
          if (!line.startsWith("data:")) continue;
          let evt: { type?: string; text?: string; message?: string };
          try {
            evt = JSON.parse(line.slice(5).trim()) as typeof evt;
          } catch {
            continue;
          }
          if (evt.type === "delta" && evt.text) {
            if (!receivedFirstChunk) {
              receivedFirstChunk = true;
              setStatus("streaming");
            }
            const chunk = evt.text;
            setMessages((prev) =>
              prev.map((m) => (m.id === assistantId ? { ...m, content: m.content + chunk } : m)),
            );
          } else if (evt.type === "error" && evt.message) {
            setError(evt.message);
            setStatus("error");
          }
        }
      }
      setStatus("ready");
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        setStatus("ready");
      } else {
        setError(err instanceof Error ? err.message : "تعذّر الحصول على رد، حاول مرة أخرى.");
        setAttachments(sentAttachments);
        setInput(message.text);
        setMessages((prev) => prev.filter((m) => !(m.id === assistantId && !m.content.trim())));
        setStatus("error");
      }
    } finally {
      abortRef.current = null;
    }
  }

  const isBusy = status === "submitted" || status === "streaming";

  return (
    <section className="bth-panel-card bth-ai-card" aria-labelledby="bth-ai-heading">
      <div className="bth-panel-head">
        <div className="bth-panel-title-wrap">
          <img src={aiAssistantIcon} alt="مساعد المغني الذكي" className="bth-ai-avatar" />
          <div>
            <h2 id="bth-ai-heading">شات الذكاء الاصطناعي</h2>
            <p>اسأل مساعد المغني الذكي عن أفكار البث، العناوين، أو أي استفسار مباشر.</p>
          </div>
        </div>
        {messages.length > 0 && (
          <button type="button" className="bth-ghost-btn" onClick={resetChat}>
            <Plus className="h-3.5 w-3.5" />
            <span>محادثة جديدة</span>
          </button>
        )}
      </div>

      <div className="bth-ai-surface">
        <Conversation className="bth-ai-conversation">
          <ConversationContent className="bth-ai-messages">
            {messages.length === 0 ? (
              <ConversationEmptyState
                className="bth-ai-empty"
                icon={<img src={aiAssistantIcon} alt="" className="bth-ai-empty-avatar" />}
                title="ابدأ محادثة مع مساعد المغني الذكي"
                description="اطلب اقتراح أسماء للأزرار، رسالة ترحيب للبث، أو أي مساعدة فورية."
              />
            ) : (
              messages.map((msg, idx) => {
                const isLast = idx === messages.length - 1;
                const waitingFirstToken =
                  msg.role === "assistant" && isLast && status === "submitted" && !msg.content;
                return (
                  <Message key={msg.id} from={msg.role} className="bth-ai-msg">
                    <MessageContent
                      className={
                        msg.role === "user" ? "bth-ai-user-bubble" : "bth-ai-assistant-body"
                      }
                    >
                      {waitingFirstToken ? (
                        <Shimmer className="bth-ai-shimmer">جارٍ تجهيز الرد…</Shimmer>
                      ) : msg.role === "assistant" ? (
                        <MessageResponse isAnimating={isLast && status === "streaming"}>
                          {msg.content}
                        </MessageResponse>
                      ) : (
                        <><AiAttachmentPreview attachments={msg.attachments ?? []} /><p className="bth-ai-user-text">{msg.content}</p></>
                      )}
                    </MessageContent>
                    {msg.role === "assistant" &&
                      msg.content.trim().length > 0 &&
                      !(isLast && isBusy) && (
                        <MessageActions className="bth-ai-msg-actions">
                          <MessageAction
                            label="نسخ الرد"
                            onClick={() => void copyMessage(msg.id, msg.content)}
                          >
                            {copiedId === msg.id ? (
                              <Check className="h-3.5 w-3.5" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </MessageAction>
                        </MessageActions>
                      )}
                  </Message>
                );
              })
            )}
          </ConversationContent>
          <ConversationScrollButton aria-label="النزول لآخر رسالة" />
        </Conversation>

        {error && (
          <p role="alert" className="bth-form-error bth-ai-error">
            {error}
          </p>
        )}

        {authHint}

        <PromptInput onSubmit={handlePromptSubmit} className="bth-ai-composer">
          <AiAttachmentPreview attachments={attachments} {...(!isBusy && !readingAttachments ? { onRemove: (index: number) => setAttachments((files) => files.filter((_, i) => i !== index)) } : {})} />
          <PromptInputTextarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="اكتب سؤالك للذكاء الاصطناعي…"
            dir="rtl"
            className="bth-ai-textarea"
          />
          <PromptInputFooter className="bth-ai-composer-footer justify-between">
            <AiAttachmentPicker attachments={attachments} onChange={setAttachments} onError={setError} disabled={isBusy} onBusyChange={setReadingAttachments} />
            <PromptInputSubmit
              status={status}
              onStop={stopReply}
              disabled={!isBusy && (readingAttachments || (!input.trim() && !attachments.length))}
              size="icon-sm"
              className="bth-ai-submit"
              aria-label={isBusy ? "إيقاف الرد" : "إرسال"}
            />
          </PromptInputFooter>
        </PromptInput>
      </div>
    </section>
  );
}
