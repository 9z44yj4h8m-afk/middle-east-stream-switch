import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Check, Copy, Home, Inbox, Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import {
  buildSmsCountries,
  filterSmsNumbers,
  formatSmsCount,
  formatSmsTimestamp,
  type SmsCountryCode,
  type SmsMessageItem,
  type SmsNumberItem,
} from "@/lib/sms-receiver";

const AUTO_REFRESH_INTERVAL_MS = 10_000;

async function requestSmsApi<T>(payload: Record<string, unknown>): Promise<T> {
  const response = await fetch("/api/public/sms-receiver", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = (await response.json().catch(() => ({}))) as { error?: string } & T;
  if (!response.ok) {
    throw new Error(data.error || "تعذّر الاتصال بخدمة الرسائل حالياً.");
  }
  return data;
}

export function SmsReceiverPage() {
  const [numbers, setNumbers] = useState<SmsNumberItem[]>([]);
  const [loadingNumbers, setLoadingNumbers] = useState(true);
  const [numbersError, setNumbersError] = useState<string | null>(null);
  const [selectedCountry, setSelectedCountry] = useState<SmsCountryCode>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedNumber, setSelectedNumber] = useState<SmsNumberItem | null>(null);
  const [messages, setMessages] = useState<SmsMessageItem[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [messagesError, setMessagesError] = useState<string | null>(null);
  const [lastRefreshedAt, setLastRefreshedAt] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedCodeId, setCopiedCodeId] = useState<string | null>(null);
  const inboxRef = useRef<HTMLElement | null>(null);

  const loadNumbers = useCallback(async (showToast = false) => {
    setLoadingNumbers(true);
    setNumbersError(null);
    try {
      const data = await requestSmsApi<{ numbers: SmsNumberItem[] }>({ action: "numbers" });
      setNumbers(data.numbers);
      if (showToast) toast.success(`تم تحديث القائمة (${formatSmsCount(data.numbers.length)}).`);
    } catch (err) {
      const message = err instanceof Error ? err.message : "تعذّر تحميل الأرقام المتاحة.";
      setNumbersError(message);
      if (showToast) toast.error(message);
    } finally {
      setLoadingNumbers(false);
    }
  }, []);

  const loadMessages = useCallback(async (item: SmsNumberItem, silent = false) => {
    if (!silent) setLoadingMessages(true);
    setMessagesError(null);
    try {
      const data = await requestSmsApi<{ messages: SmsMessageItem[] }>({
        action: "messages",
        digits: item.digits,
      });
      setMessages(data.messages);
      setLastRefreshedAt(
        new Date().toLocaleTimeString("ar-SA", { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : "تعذّر تحديث الرسائل الواردة.";
      setMessagesError(message);
      if (!silent) toast.error(message);
    } finally {
      setLoadingMessages(false);
    }
  }, []);

  useEffect(() => {
    void loadNumbers(false);
  }, [loadNumbers]);

  useEffect(() => {
    if (!selectedNumber) return;
    void loadMessages(selectedNumber, false);
    const intervalId = window.setInterval(() => {
      void loadMessages(selectedNumber, true);
    }, AUTO_REFRESH_INTERVAL_MS);
    return () => window.clearInterval(intervalId);
  }, [selectedNumber, loadMessages]);

  const countries = useMemo(() => buildSmsCountries(numbers), [numbers]);

  const filteredNumbers = useMemo(
    () => filterSmsNumbers(numbers, selectedCountry, searchQuery),
    [numbers, selectedCountry, searchQuery],
  );

  const selectableCountriesCount = Math.max(0, countries.length - 1);

  function handleSelectNumber(item: SmsNumberItem) {
    setSelectedNumber(item);
    setMessages([]);
    setLastRefreshedAt(null);
    inboxRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function handleRefreshInbox() {
    if (!selectedNumber) {
      toast.info("اختر رقماً أولاً لعرض صندوق الرسائل.");
      return;
    }
    void loadMessages(selectedNumber, false).then(() => {
      toast.success("تم تحديث صندوق الرسائل.");
    });
  }

  async function handleCopyNumber(item: SmsNumberItem) {
    const cleanNumber = `+${item.digits}`;
    try {
      await navigator.clipboard.writeText(cleanNumber);
      setCopiedId(item.id);
      toast.success(`تم نسخ الرقم ${cleanNumber}`);
      window.setTimeout(() => {
        setCopiedId((current) => (current === item.id ? null : current));
      }, 1800);
    } catch {
      toast.info(cleanNumber);
    }
  }

  async function handleCopyCode(messageId: string, code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCodeId(messageId);
      toast.success(`تم نسخ الرمز ${code}`);
      window.setTimeout(() => {
        setCopiedCodeId((current) => (current === messageId ? null : current));
      }, 1800);
    } catch {
      toast.info(code);
    }
  }

  return (
    <div className="sms-page" dir="rtl">
      <main className="sms-wrap">
        <div className="sms-topbar">
          <span className="sms-brand">ALMOGHANI · DIGITAL SERVICES</span>
          <Link to="/" className="sms-home-link">
            <Home className="h-4 w-4" />
            <span>الرئيسية</span>
          </Link>
        </div>

        <header className="sms-hero">
          <h1>أرقام استقبال الرسائل</h1>
          <p>
            اختر الدولة والرقم الحقيقي، ثم استقبل رسائل SMS وأكواد التفعيل مباشرة في صندوق الوارد
            بتحديث تلقائي كل 10 ثوانٍ.
          </p>
          <div className="sms-chips">
            <span className="sms-chip">📩 استقبال SMS حقيقي</span>
            <span className="sms-chip">🌍 دول متعددة</span>
            <span className="sms-chip">🔄 تحديث تلقائي مباشر</span>
          </div>
        </header>

        <div className="sms-notice sms-notice-live" role="status">
          أرقام عامة حقيقية ونشطة لاستقبال رسائل التفعيل مجاناً. جميع الرسائل الواردة عامة ومرئية
          للآخرين، لذا لا تستخدم هذه الأرقام للحسابات البنكية أو الشخصية الحساسة.
        </div>

        <div className="sms-toolbar">
          <input
            type="search"
            className="sms-field"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="ابحث عن دولة أو رقم..."
            aria-label="ابحث عن دولة أو رقم"
          />
          <select
            className="sms-select"
            value={selectedCountry}
            onChange={(event) => setSelectedCountry(event.target.value as SmsCountryCode)}
            aria-label="تصفية حسب الدولة"
          >
            {countries.map((country) => (
              <option key={country.code} value={country.code}>
                {country.name}
              </option>
            ))}
          </select>
        </div>

        <div className="sms-layout">
          <section className="sms-panel" aria-labelledby="sms-countries-heading">
            <div className="sms-head">
              <h2 id="sms-countries-heading">🌍 اختر الدولة</h2>
              <span className="sms-count">{selectableCountriesCount} دول</span>
            </div>
            <div className="sms-countries">
              {countries.map((country) => {
                const isActive = selectedCountry === country.code;
                return (
                  <button
                    key={country.code}
                    type="button"
                    className={`sms-country${isActive ? " is-active" : ""}`}
                    aria-pressed={isActive}
                    onClick={() => setSelectedCountry(country.code)}
                  >
                    <span className="sms-flag">{country.flag}</span>
                    <span>{country.name}</span>
                    <small>{country.subtitle}</small>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="sms-panel" aria-labelledby="sms-numbers-heading">
            <div className="sms-head">
              <h2 id="sms-numbers-heading">📱 الأرقام المتاحة</h2>
              <div className="sms-head-actions">
                <span className="sms-count">{formatSmsCount(filteredNumbers.length)}</span>
                <button
                  type="button"
                  className="sms-btn sms-btn-secondary sms-btn-compact"
                  onClick={() => void loadNumbers(true)}
                  disabled={loadingNumbers}
                  aria-label="تحديث قائمة الأرقام"
                >
                  <RefreshCw className={`h-3.5 w-3.5${loadingNumbers ? " sms-spin" : ""}`} />
                </button>
              </div>
            </div>
            {loadingNumbers && numbers.length === 0 ? (
              <div className="sms-inbox-empty">
                <Loader2 className="sms-empty-icon sms-spin" />
                <p>جاري جلب الأرقام الحقيقية النشطة...</p>
              </div>
            ) : numbersError && numbers.length === 0 ? (
              <div className="sms-inbox-empty">
                <p>{numbersError}</p>
                <button type="button" className="sms-btn" onClick={() => void loadNumbers(true)}>
                  إعادة المحاولة
                </button>
              </div>
            ) : filteredNumbers.length === 0 ? (
              <div className="sms-inbox-empty">
                لا توجد أرقام مطابقة لبحثك. جرّب اختيار دولة أخرى أو مسح نص البحث.
              </div>
            ) : (
              <div className="sms-numbers sms-numbers-scroll">
                {filteredNumbers.map((item) => {
                  const isSelected = selectedNumber?.id === item.id;
                  const isCopied = copiedId === item.id;
                  return (
                    <article key={item.id} className={`sms-number${isSelected ? " is-selected" : ""}`}>
                      <div className="sms-number-top">
                        <span className="sms-num" dir="ltr">
                          {item.number}
                        </span>
                        <span className="sms-status">● {item.lastActiveLabel}</span>
                      </div>
                      <div className="sms-meta">
                        {item.flag} {item.countryName} · {item.messageCount.toLocaleString("en-US")} رسالة مستلمة
                      </div>
                      <div className="sms-btn-row">
                        <button type="button" className="sms-btn" onClick={() => handleSelectNumber(item)}>
                          عرض الرسائل
                        </button>
                        <button
                          type="button"
                          className="sms-btn sms-btn-secondary"
                          onClick={() => void handleCopyNumber(item)}
                        >
                          {isCopied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                          <span>{isCopied ? "تم النسخ" : "نسخ الرقم"}</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <section ref={inboxRef} className="sms-panel sms-panel-full" aria-labelledby="sms-inbox-heading">
            <div className="sms-head">
              <div>
                <h2 id="sms-inbox-heading">
                  📨 صندوق الرسائل الواردة{" "}
                  {selectedNumber ? (
                    <span className="sms-inbox-num" dir="ltr">
                      {selectedNumber.number}
                    </span>
                  ) : null}
                </h2>
                {lastRefreshedAt ? (
                  <small className="sms-inbox-meta">
                    آخر تحديث: {lastRefreshedAt} · يتحدث تلقائياً كل 10 ثوانٍ
                  </small>
                ) : null}
              </div>
              <button
                type="button"
                className="sms-btn sms-btn-secondary"
                onClick={handleRefreshInbox}
                disabled={loadingMessages || !selectedNumber}
              >
                <RefreshCw className={`h-3.5 w-3.5${loadingMessages ? " sms-spin" : ""}`} />
                <span>تحديث</span>
              </button>
            </div>

            {!selectedNumber ? (
              <div className="sms-inbox-empty">
                <Inbox className="sms-empty-icon" />
                <p>اختر رقماً من القائمة لعرض الرسائل الحقيقية الواردة إليه.</p>
                <small>انسخ الرقم واستخدمه في الخدمة المطلوبة ثم انتظر بضع ثوانٍ لظهور الرسالة هنا.</small>
              </div>
            ) : loadingMessages && messages.length === 0 ? (
              <div className="sms-inbox-empty">
                <Loader2 className="sms-empty-icon sms-spin" />
                <p>جاري جلب أحدث الرسائل الواردة للرقم...</p>
              </div>
            ) : messagesError && messages.length === 0 ? (
              <div className="sms-inbox-empty">
                <p>{messagesError}</p>
                <button type="button" className="sms-btn" onClick={handleRefreshInbox}>
                  إعادة المحاولة
                </button>
              </div>
            ) : messages.length === 0 ? (
              <div className="sms-inbox-empty">
                <Inbox className="sms-empty-icon" />
                <p>لا توجد رسائل مسجلة لهذا الرقم حالياً. أرسل رسالة واضغط تحديث.</p>
              </div>
            ) : (
              <div className="sms-messages-list">
                {messages.map((msg) => {
                  const isCodeCopied = copiedCodeId === msg.id;
                  return (
                    <article key={msg.id} className="sms-message">
                      <div className="sms-msg-head">
                        <strong className="sms-msg-sender">{msg.sender}</strong>
                        <small className="sms-msg-time">
                          {formatSmsTimestamp(msg.receivedAt, msg.timeLabel)}
                        </small>
                      </div>
                      <p dir="auto">{msg.body}</p>
                      {msg.code ? (
                        <button
                          type="button"
                          className="sms-code-btn"
                          onClick={() => void handleCopyCode(msg.id, msg.code!)}
                        >
                          <span>رمز التفعيل:</span>
                          <strong dir="ltr">{msg.code}</strong>
                          {isCodeCopied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                        </button>
                      ) : null}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        <footer className="sms-foot">
          <div>ALMOGHANI · SMS RECEIVER</div>
          <p>
            لا تستخدم الأرقام العامة للحسابات الحساسة أو لاستقبال رموز خاصة. الرسائل العامة قد تكون
            مرئية للآخرين.
          </p>
        </footer>
      </main>
    </div>
  );
}