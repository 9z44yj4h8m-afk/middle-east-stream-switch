import { useMemo, useState } from "react";
import { ArrowRight, Check, Copy, FileText, Globe, KeyRound, MailOpen, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  buildSafeEmailSrcDoc,
  extractVerificationCodes,
  formatArabicMessageTime,
  type TempMailMessageDetail,
} from "@/lib/temp-mail";

interface TempMailViewerProps {
  message: TempMailMessageDetail | null;
  loading: boolean;
  deleting: boolean;
  onBack: () => void;
  onDelete: (messageId: string) => void;
}

export function TempMailViewer({
  message,
  loading,
  deleting,
  onBack,
  onDelete,
}: TempMailViewerProps) {
  const [viewMode, setViewMode] = useState<"html" | "text">("html");
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const hasHtml = Boolean(message && message.html.length > 0);
  const srcDoc = useMemo(
    () => (message && message.html.length > 0 ? buildSafeEmailSrcDoc(message.html) : ""),
    [message],
  );
  const codes = useMemo(
    () => (message ? extractVerificationCodes(message.subject, message.text || message.intro) : []),
    [message],
  );

  const copyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      toast.success(`تم نسخ الرمز: ${code}`);
      window.setTimeout(() => setCopiedCode((prev) => (prev === code ? null : prev)), 2000);
    } catch {
      toast.error("تعذّر النسخ، انسخ الرمز يدويًا.");
    }
  };

  if (loading) {
    return (
      <section className="temp-mail-viewer temp-mail-empty" aria-live="polite">
        <MailOpen className="h-9 w-9 animate-pulse text-primary" />
        <p className="text-sm font-medium">جارٍ تحميل محتوى الرسالة…</p>
      </section>
    );
  }

  if (!message) {
    return (
      <section className="temp-mail-viewer temp-mail-empty">
        <MailOpen className="h-10 w-10 text-muted-foreground" />
        <h2 className="text-base font-bold">اختر رسالة لقراءتها</h2>
        <p className="max-w-xs text-xs text-muted-foreground">
          عند وصول أي رسالة إلى صندوق الوارد، اضغط عليها لعرض محتواها ونسخ رموز التفعيل مباشرة.
        </p>
      </section>
    );
  }

  const senderLabel = message.from.name
    ? `${message.from.name} <${message.from.address}>`
    : message.from.address || "مرسل غير معروف";
  const showHtml = hasHtml && viewMode === "html";

  return (
    <section className="temp-mail-viewer" aria-label="عرض الرسالة">
      <div className="temp-mail-viewer-head">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button type="button" variant="outline" size="sm" onClick={onBack} className="temp-mail-back-btn">
            <ArrowRight className="h-4 w-4" />
            رجوع للوارد
          </Button>
          <div className="flex flex-wrap items-center gap-2">
            {hasHtml && (
              <div className="temp-mail-toggle" role="group" aria-label="طريقة عرض الرسالة">
                <button
                  type="button"
                  className={showHtml ? "is-active" : ""}
                  onClick={() => setViewMode("html")}
                >
                  <Globe className="h-3.5 w-3.5" />
                  منسّق
                </button>
                <button
                  type="button"
                  className={!showHtml ? "is-active" : ""}
                  onClick={() => setViewMode("text")}
                >
                  <FileText className="h-3.5 w-3.5" />
                  نص عادي
                </button>
              </div>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={deleting}
              onClick={() => onDelete(message.id)}
              className="border-destructive/50 text-destructive hover:bg-destructive/10"
            >
              <Trash2 className="h-4 w-4" />
              حذف
            </Button>
          </div>
        </div>

        <h2 className="mt-3 text-lg font-bold leading-snug">{message.subject}</h2>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span dir="ltr" className="truncate font-medium text-foreground/90">
            {senderLabel}
          </span>
          <span>{formatArabicMessageTime(message.createdAt)}</span>
        </div>
      </div>

      {codes.length > 0 && (
        <div className="temp-mail-otp-bar" aria-label="رموز التفعيل المستخرجة">
          <div className="flex items-center gap-2 text-xs font-bold text-primary">
            <KeyRound className="h-4 w-4 shrink-0" />
            <span>رمز التفعيل المكتشف:</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {codes.map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => void copyCode(code)}
                className="temp-mail-otp-chip"
              >
                <span dir="ltr" className="font-mono text-sm font-bold tracking-wider">
                  {code}
                </span>
                {copiedCode === code ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="temp-mail-viewer-body">
        {showHtml ? (
          <iframe
            title={message.subject}
            sandbox=""
            srcDoc={srcDoc}
            className="temp-mail-iframe"
          />
        ) : (
          <pre className="temp-mail-plaintext">{message.text || message.intro || "لا يوجد محتوى نصي في هذه الرسالة."}</pre>
        )}
      </div>
    </section>
  );
}