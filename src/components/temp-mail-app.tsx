import { useCallback, useEffect, useRef, useState } from "react";
import {
  Check,
  Clock,
  Copy,
  Inbox,
  Mail,
  Plus,
  RefreshCw,
  Shuffle,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { TempMailViewer } from "@/components/temp-mail-viewer";
import {
  TEMP_MAIL_EXTEND_MS,
  TEMP_MAIL_MAX_TTL_MS,
  TEMP_MAIL_POLL_INTERVAL_MS,
  formatArabicMessageTime,
  formatCountdown,
  isValidTempMailUsername,
  normalizeTempMailUsername,
  readStoredTempMailSession,
  saveStoredTempMailSession,
  type TempMailMessageDetail,
  type TempMailMessageSummary,
  type TempMailSession,
} from "@/lib/temp-mail";

async function callTempMailApi<T>(payload: Record<string, unknown>): Promise<T> {
  const canRetry = ["create", "domains", "messages", "message"].includes(String(payload["action"]));
  for (let attempt = 0; ; attempt += 1) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), payload["action"] === "create" ? 45_000 : 15_000);
    try {
      const res = await fetch("/api/public/temp-mail", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      const data = (await res.json().catch(() => ({}))) as T & { error?: string };
      if (!res.ok) {
        const err = new Error(data.error || "تعذّر الاتصال بخدمة البريد المؤقت.") as Error & { status?: number };
        err.status = res.status;
        throw err;
      }
      return data;
    } catch (e) {
      const status = e instanceof Error ? (e as Error & { status?: number }).status : undefined;
      const transient = status === 502 || status === 503 || status === 504 || e instanceof TypeError
        || (e instanceof DOMException && e.name === "AbortError");
      if (canRetry && attempt === 0 && transient) {
        window.clearTimeout(timer);
        await new Promise<void>((resolve) => window.setTimeout(resolve, 750));
        continue;
      }
      if (e instanceof DOMException && e.name === "AbortError") {
        throw new Error("تعذّر الاتصال بخدمة البريد في الوقت المحدد، أعد المحاولة.");
      }
      throw e;
    } finally {
      window.clearTimeout(timer);
    }
  }
}

export function TempMailApp() {
  const [session, setSession] = useState<TempMailSession | null>(null);
  const [domains, setDomains] = useState<string[]>([]);
  const [messages, setMessages] = useState<TempMailMessageSummary[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedDetail, setSelectedDetail] = useState<TempMailMessageDetail | null>(null);
  const [creating, setCreating] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState(false);
  const [deletingMessage, setDeletingMessage] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showCustom, setShowCustom] = useState(false);
  const [customName, setCustomName] = useState("");
  const [selectedDomain, setSelectedDomain] = useState("");
  const [remainingMs, setRemainingMs] = useState(0);
  const [statusError, setStatusError] = useState<string | null>(null);
  const knownIdsRef = useRef<Set<string>>(new Set());
  const didInitialPollRef = useRef(false);
  const bootstrappedRef = useRef(false);
  const pollingTokenRef = useRef<string | null>(null);

  const fetchDomains = useCallback(async () => {
    try {
      const res = await callTempMailApi<{ domains: string[] }>({ action: "domains" });
      setDomains(res.domains);
      setSelectedDomain((prev) => prev || res.domains[0] || "");
    } catch {
      // will retry on create
    }
  }, []);

  const createMailbox = useCallback(
    async (opts?: { username?: string; domain?: string; replaceOld?: TempMailSession | null; silent?: boolean }) => {
      setCreating(true);
      setStatusError(null);
      try {
        const payload: Record<string, unknown> = { action: "create" };
        if (opts?.username) payload["username"] = opts.username;
        if (opts?.domain) payload["domain"] = opts.domain;
        const res = await callTempMailApi<{ session: TempMailSession; domains: string[] }>(payload);
        if (opts?.replaceOld) {
          void callTempMailApi({
            action: "delete_account",
            token: opts.replaceOld.token,
            accountId: opts.replaceOld.accountId,
          }).catch(() => {});
        }
        saveStoredTempMailSession(res.session);
        setSession(res.session);
        setRemainingMs(Math.max(0, res.session.expiresAt - Date.now()));
        setDomains(res.domains);
        setSelectedDomain((prev) => prev || res.domains[0] || "");
        setMessages([]);
        setSelectedId(null);
        setSelectedDetail(null);
        knownIdsRef.current = new Set();
        didInitialPollRef.current = false;
        setShowCustom(false);
        setCustomName("");
        if (!opts?.silent) toast.success("تم إنشاء بريد مؤقت جديد وجاهز للاستقبال");
      } catch (e) {
        const msg = e instanceof Error ? e.message : "تعذّر إنشاء البريد المؤقت.";
        setStatusError(msg);
        if (!opts?.silent) toast.error(msg);
      } finally {
        setCreating(false);
      }
    },
    [],
  );

  const refreshInbox = useCallback(
    async (activeSession: TempMailSession, manual = false) => {
      if (pollingTokenRef.current === activeSession.token) return;
      pollingTokenRef.current = activeSession.token;
      setRefreshing(true);
      try {
        const res = await callTempMailApi<{ messages: TempMailMessageSummary[] }>({
          action: "messages",
          token: activeSession.token,
        });
        const list = res.messages;
        if (didInitialPollRef.current) {
          const newCount = list.filter((m) => !knownIdsRef.current.has(m.id)).length;
          if (newCount > 0) toast.success(newCount === 1 ? "وصلت رسالة جديدة!" : `وصلت ${newCount} رسائل جديدة!`);
        }
        knownIdsRef.current = new Set(list.map((m) => m.id));
        didInitialPollRef.current = true;
        setMessages(list);
        setStatusError(null);
        if (manual) toast.success(list.length > 0 ? "تم تحديث صندوق الوارد" : "لا توجد رسائل جديدة بعد");
      } catch (e) {
        const status = (e as { status?: number }).status;
        if (status === 401) {
          saveStoredTempMailSession(null);
          setSession(null);
          setMessages([]);
          setSelectedId(null);
          setSelectedDetail(null);
          setStatusError("انتهت صلاحية البريد السابق، أنشئ بريدًا جديدًا للمتابعة.");
        } else {
          const message = e instanceof Error ? e.message : "تعذّر التحديث الآن.";
          setStatusError(message);
          if (manual) toast.error(message);
        }
      } finally {
        if (pollingTokenRef.current === activeSession.token) pollingTokenRef.current = null;
        setRefreshing(false);
      }
    },
    [],
  );

  // Hydrate stored session or auto-create a fresh mailbox on first visit
  useEffect(() => {
    if (bootstrappedRef.current) return;
    bootstrappedRef.current = true;
    const stored = readStoredTempMailSession();
    if (stored) {
      setSession(stored);
      setRemainingMs(Math.max(0, stored.expiresAt - Date.now()));
      void fetchDomains();
    } else {
      void createMailbox({ silent: true });
    }
  }, [createMailbox, fetchDomains]);

  // Live countdown ticker
  useEffect(() => {
    if (!session) {
      setRemainingMs(0);
      return;
    }
    const tick = () => {
      const left = session.expiresAt - Date.now();
      if (left <= 0) {
        setRemainingMs(0);
        saveStoredTempMailSession(null);
        void callTempMailApi({
          action: "delete_account",
          token: session.token,
          accountId: session.accountId,
        }).catch(() => {});
        setSession(null);
        setMessages([]);
        setSelectedId(null);
        setSelectedDetail(null);
        toast.info("انتهت صلاحية البريد المؤقت وتم مسحه تلقائيًا.");
        return;
      }
      setRemainingMs(left);
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [session]);

  // Automatic inbox polling
  useEffect(() => {
    if (!session) return;
    void refreshInbox(session, false);
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void refreshInbox(session, false);
    }, TEMP_MAIL_POLL_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [session, refreshInbox]);

  const openMessage = async (id: string) => {
    if (!session) return;
    setSelectedId(id);
    setLoadingMessage(true);
    try {
      const res = await callTempMailApi<{ message: TempMailMessageDetail }>({
        action: "message",
        token: session.token,
        messageId: id,
      });
      setSelectedDetail(res.message);
      setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, seen: true } : m)));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "تعذّر فتح الرسالة.");
      setSelectedId(null);
    } finally {
      setLoadingMessage(false);
    }
  };

  const deleteMessage = async (id: string) => {
    if (!session) return;
    setDeletingMessage(true);
    try {
      await callTempMailApi({ action: "delete_message", token: session.token, messageId: id });
      setMessages((prev) => prev.filter((m) => m.id !== id));
      if (selectedId === id) {
        setSelectedId(null);
        setSelectedDetail(null);
      }
      toast.success("تم حذف الرسالة");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "تعذّر حذف الرسالة.");
    } finally {
      setDeletingMessage(false);
    }
  };

  const deleteMailbox = async () => {
    if (!session) return;
    const old = session;
    saveStoredTempMailSession(null);
    setSession(null);
    setMessages([]);
    setSelectedId(null);
    setSelectedDetail(null);
    knownIdsRef.current = new Set();
    void callTempMailApi({ action: "delete_account", token: old.token, accountId: old.accountId }).catch(() => {});
    toast.success("تم حذف البريد المؤقت بنجاح");
  };

  const extendTimer = () => {
    if (!session) return;
    const now = Date.now();
    const maxExpiry = now + TEMP_MAIL_MAX_TTL_MS;
    const nextExpiry = Math.min(maxExpiry, session.expiresAt + TEMP_MAIL_EXTEND_MS);
    if (nextExpiry <= session.expiresAt + 1000) {
      toast.info("وصلت إلى الحد الأقصى للتمديد (3 ساعات).");
      return;
    }
    const updated: TempMailSession = { ...session, expiresAt: nextExpiry };
    saveStoredTempMailSession(updated);
    setSession(updated);
    setRemainingMs(Math.max(0, nextExpiry - now));
    toast.success("تم تمديد صلاحية البريد 15 دقيقة إضافية");
  };

  const copyAddress = async () => {
    if (!session) return;
    try {
      await navigator.clipboard.writeText(session.address);
      setCopied(true);
      toast.success("تم نسخ عنوان البريد المؤقت");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("تعذّر النسخ تلقائيًا، حدّد البريد وانسخه.");
    }
  };

  const submitCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = normalizeTempMailUsername(customName);
    if (!isValidTempMailUsername(clean)) {
      toast.error("أدخل اسمًا بالإنجليزية أو الأرقام بين 3 و24 حرفًا.");
      return;
    }
    const opts: { username?: string; domain?: string; replaceOld?: TempMailSession | null } = {
      username: clean,
      replaceOld: session,
    };
    if (selectedDomain) opts.domain = selectedDomain;
    void createMailbox(opts);
  };

  return (
    <main className="temp-mail-main">
      <section className="temp-mail-card" aria-label="بريدك المؤقت">
        <div className="temp-mail-hero-head">
          <div>
            <h1 className="temp-mail-title">البريد الإلكتروني المؤقت</h1>
            <p className="temp-mail-sub">
              بريد فوري لاستقبال رسائل التفعيل والرموز السرية مع حذف تلقائي بعد انتهاء الصلاحية.
            </p>
          </div>
          {session && (
            <div className="temp-mail-timer-pill" aria-label="الوقت المتبقي">
              <Clock className="h-4 w-4 text-primary" />
              <span dir="ltr" className="font-mono font-bold">
                {formatCountdown(remainingMs)}
              </span>
              <button type="button" onClick={extendTimer} className="temp-mail-extend-btn">
                <Plus className="h-3.5 w-3.5" />
                15 د
              </button>
            </div>
          )}
        </div>

        <div className="temp-mail-address-row">
          <div className="temp-mail-address-box">
            <Mail className="h-5 w-5 shrink-0 text-primary" />
            <span dir="ltr" className="temp-mail-address-text">
              {creating ? "جارٍ تجهيز بريدك المؤقت…" : session ? session.address : "لا يوجد بريد نشط حاليًا"}
            </span>
          </div>
          <Button
            type="button"
            size="lg"
            disabled={!session || creating}
            onClick={() => void copyAddress()}
            className="temp-mail-copy-btn"
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied ? "تم النسخ" : "نسخ البريد"}
          </Button>
        </div>

        <div className="temp-mail-actions">
          <Button
            type="button"
            variant="secondary"
            disabled={creating}
            onClick={() => void createMailbox({ replaceOld: session })}
          >
            <Shuffle className="h-4 w-4" />
            {session ? "تغيير لبريد عشوائي" : "إنشاء بريد عشوائي"}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={creating}
            onClick={() => {
              setShowCustom((v) => !v);
              if (domains.length === 0) void fetchDomains();
            }}
          >
            <SlidersHorizontal className="h-4 w-4" />
            اختيار اسم مخصص
          </Button>
          {session && (
            <Button
              type="button"
              variant="outline"
              disabled={creating}
              onClick={() => void deleteMailbox()}
              className="border-destructive/50 text-destructive hover:bg-destructive/10"
            >
              <Trash2 className="h-4 w-4" />
              حذف البريد
            </Button>
          )}
        </div>

        {showCustom && (
          <form onSubmit={submitCustom} className="temp-mail-custom-form">
            <div dir="ltr" className="temp-mail-custom-inputs">
              <input
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="ahmed2026"
                aria-label="الاسم المخصص للبريد"
                autoComplete="off"
                maxLength={24}
                className="temp-mail-input"
              />
              <span className="px-1 text-sm font-bold text-primary">@</span>
              <select
                value={selectedDomain}
                onChange={(e) => setSelectedDomain(e.target.value)}
                aria-label="نطاق البريد"
                className="temp-mail-select"
              >
                {domains.length > 0 ? (
                  domains.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))
                ) : (
                  <option value="">جارٍ التحميل…</option>
                )}
              </select>
            </div>
            <Button type="submit" disabled={creating || !customName.trim()}>
              إنشاء البريد
            </Button>
          </form>
        )}

        {statusError && (
          <p role="alert" className="mt-3 text-xs font-medium text-destructive">
            {statusError}
          </p>
        )}
      </section>

      <div className={`temp-mail-workspace ${selectedId ? "has-selection" : ""}`}>
        <section className="temp-mail-inbox" aria-label="صندوق الوارد">
          <div className="temp-mail-inbox-head">
            <div className="flex items-center gap-2">
              <Inbox className="h-5 w-5 text-primary" />
              <h2 className="text-base font-bold">صندوق الوارد</h2>
              <span className="temp-mail-count">{messages.length}</span>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!session || refreshing}
              onClick={() => session && void refreshInbox(session, true)}
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
              تحديث
            </Button>
          </div>

          {session && (
            <div className="temp-mail-poll-note">
              <span className="temp-mail-live-dot" aria-hidden="true" />
              <span>يفحص الرسائل تلقائيًا كل 8 ثوانٍ</span>
            </div>
          )}

          {messages.length === 0 ? (
            <div className="temp-mail-empty py-10">
              <Mail className="h-9 w-9 text-muted-foreground" />
              <p className="text-sm font-semibold">
                {session ? "بانتظار وصول الرسائل…" : "أنشئ بريدًا مؤقتًا لبدء الاستقبال"}
              </p>
              <p className="max-w-xs text-xs text-muted-foreground">
                انسخ البريد أعلاه واستخدمه في أي موقع، وستظهر الرسائل ورموز التفعيل هنا تلقائيًا.
              </p>
            </div>
          ) : (
            <ul className="temp-mail-list">
              {messages.map((msg) => (
                <li key={msg.id}>
                  <button
                    type="button"
                    onClick={() => void openMessage(msg.id)}
                    className={`temp-mail-item ${selectedId === msg.id ? "is-selected" : ""} ${!msg.seen ? "is-unread" : ""}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span dir="ltr" className="truncate text-xs font-semibold text-primary">
                        {msg.from.name || msg.from.address || "مرسل"}
                      </span>
                      <span className="shrink-0 text-[11px] text-muted-foreground">
                        {formatArabicMessageTime(msg.createdAt)}
                      </span>
                    </div>
                    <strong className="mt-1 block truncate text-sm">{msg.subject}</strong>
                    {msg.intro && <p className="mt-0.5 truncate text-xs text-muted-foreground">{msg.intro}</p>}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <TempMailViewer
          message={selectedDetail}
          loading={loadingMessage}
          deleting={deletingMessage}
          onBack={() => {
            setSelectedId(null);
            setSelectedDetail(null);
          }}
          onDelete={(id) => void deleteMessage(id)}
        />
      </div>
    </main>
  );
}