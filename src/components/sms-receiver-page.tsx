import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Check, Copy, Home, Inbox, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import {
  SMS_COUNTRIES,
  SMS_DEMO_NUMBERS,
  filterSmsNumbers,
  formatSmsCount,
  type SmsCountryCode,
  type SmsNumberItem,
} from "@/lib/sms-receiver";

export function SmsReceiverPage() {
  const [selectedCountry, setSelectedCountry] = useState<SmsCountryCode>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedNumber, setSelectedNumber] = useState<SmsNumberItem | null>(null);
  const [refreshCount, setRefreshCount] = useState(0);
  const [lastRefreshedAt, setLastRefreshedAt] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filteredNumbers = useMemo(
    () => filterSmsNumbers(SMS_DEMO_NUMBERS, selectedCountry, searchQuery),
    [selectedCountry, searchQuery],
  );

  const selectableCountriesCount = SMS_COUNTRIES.length - 1;

  function handleSelectNumber(item: SmsNumberItem) {
    setSelectedNumber(item);
    setRefreshCount(0);
    setLastRefreshedAt(null);
  }

  function handleRefreshInbox() {
    if (!selectedNumber) {
      toast.info("اختر رقماً أولاً لعرض صندوق الرسائل.");
      return;
    }
    setRefreshCount((prev) => prev + 1);
    setLastRefreshedAt(
      new Date().toLocaleTimeString("ar-SA", { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
    );
    toast.info("تم تحديث المعاينة — لا توجد رسائل حقيقية متصلة حالياً.");
  }

  async function handleCopyNumber(item: SmsNumberItem) {
    try {
      await navigator.clipboard.writeText(item.number);
      setCopiedId(item.id);
      toast.success(`تم نسخ الرقم ${item.number}`);
      window.setTimeout(() => {
        setCopiedId((current) => (current === item.id ? null : current));
      }, 1800);
    } catch {
      toast.info(item.number);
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
            اختر الدولة والرقم، ثم تابع الرسائل الواردة في صندوق الاستقبال. واجهة عربية سهلة ومتوافقة
            مع الجوال.
          </p>
          <div className="sms-chips">
            <span className="sms-chip">📩 استقبال SMS</span>
            <span className="sms-chip">🌍 دول متعددة</span>
            <span className="sms-chip">🔄 تحديث الصندوق</span>
          </div>
        </header>

        <div className="sms-notice" role="status">
          تنبيه المعاينة: الأرقام والرسائل المعروضة أدناه أمثلة توضيحية وليست أرقاماً فعّالة. لتشغيل
          الاستقبال الحقيقي يجب ربط الصفحة بمزوّد أرقام ورسائل SMS معتمد عبر API.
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
            {SMS_COUNTRIES.map((country) => (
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
              {SMS_COUNTRIES.map((country) => {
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
              <span className="sms-count">{formatSmsCount(filteredNumbers.length)}</span>
            </div>
            {filteredNumbers.length === 0 ? (
              <div className="sms-inbox-empty">
                لا توجد أرقام مطابقة لبحثك. جرّب اختيار دولة أخرى أو مسح نص البحث.
              </div>
            ) : (
              <div className="sms-numbers">
                {filteredNumbers.map((item) => {
                  const isSelected = selectedNumber?.id === item.id;
                  const isCopied = copiedId === item.id;
                  return (
                    <article key={item.id} className={`sms-number${isSelected ? " is-selected" : ""}`}>
                      <div className="sms-number-top">
                        <span className="sms-num" dir="ltr">
                          {item.number}
                        </span>
                        <span className="sms-status">● تجريبي</span>
                      </div>
                      <div className="sms-meta">
                        {item.flag} {item.countryName} · {item.modeLabel}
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

          <section className="sms-panel sms-panel-full" aria-labelledby="sms-inbox-heading">
            <div className="sms-head">
              <h2 id="sms-inbox-heading">📨 صندوق الرسائل الواردة</h2>
              <button type="button" className="sms-btn sms-btn-secondary" onClick={handleRefreshInbox}>
                <RefreshCw className="h-3.5 w-3.5" />
                <span>تحديث</span>
              </button>
            </div>

            {!selectedNumber ? (
              <div className="sms-inbox-empty">
                <Inbox className="sms-empty-icon" />
                <p>اختر رقماً من القائمة لعرض صندوق الرسائل الخاص به.</p>
                <small>ستظهر الرسائل الجديدة هنا عند ربط مزوّد SMS.</small>
              </div>
            ) : (
              <div className="sms-message">
                <strong>
                  {refreshCount > 0 ? "↻ تم تحديث المعاينة · " : "📥 صندوق الرقم: "}
                  <span dir="ltr">{selectedNumber.number}</span>
                </strong>
                <p>
                  {refreshCount > 0
                    ? "لا توجد رسائل حقيقية متصلة حالياً."
                    : "لا توجد رسائل واردة في المعاينة."}
                </p>
                <small>
                  {selectedNumber.flag} {selectedNumber.countryName}
                  {lastRefreshedAt
                    ? ` · آخر تحديث: ${lastRefreshedAt}`
                    : " · سيتم عرض الرسائل الحقيقية هنا بعد ربط API."}
                </small>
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