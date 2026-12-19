import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import type { CodeAccess } from "@/lib/code-access";
import { getCodeAccess, requestCodeAccess, unlockCodeOwner } from "@/lib/code-access.functions";
import "./code-studio.css";

export function OwnerPinForm({ onUnlocked, label }: { onUnlocked: () => void; label: string }) {
  const unlock = useServerFn(unlockCodeOwner);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const result = await unlock({ data: { password } });
      if (result.ok) { setPassword(""); onUnlocked(); } else setError("الرقم السري غير صحيح.");
    } catch { setError("تعذّر الدخول؛ تحقق من اتصالك وحاول مجددًا."); }
    finally { setBusy(false); }
  };
  return (
    <form className="cs-form" onSubmit={submit}>
      <label htmlFor="code-owner-pin">الرقم السري للمالك</label>
      <input id="code-owner-pin" type="password" inputMode="numeric" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} />
      <button type="submit" disabled={busy}>{busy ? "جارٍ التحقق…" : label}</button>
      {error && <p className="cs-gate-error" role="alert">{error}</p>}
    </form>
  );
}

export function CodeAccessGate({ children }: { children: ReactNode }) {
  const check = useServerFn(getCodeAccess);
  const request = useServerFn(requestCodeAccess);
  const [access, setAccess] = useState<CodeAccess | null>(null);
  const [failed, setFailed] = useState(false);
  const [email, setEmail] = useState("");
  const [trap, setTrap] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    setFailed(false);
    try { setAccess(await check()); } catch { setFailed(true); }
  }, [check]);
  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => {
    if (access?.reason === "trial") toast.info("هذه تجربتك المجانية الأولى للمحرر. في المرة القادمة يلزم طلب اشتراك بالإيميل.", { id: "code-trial", duration: 9000 });
  }, [access?.reason]);

  if (access?.allowed) return children;

  const submit = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const result = await request({ data: { email, trap } });
      if (result.ok) setAccess({ allowed: result.request === "approved", reason: result.request === "approved" ? "approved" : "subscribe", request: result.request });
      else setError(result.error);
    } catch { setError("تعذر إرسال الطلب. تحقق من اتصالك وحاول مجددًا."); }
    finally { setBusy(false); }
  };

  return (
    <main className="cs-gate" dir="rtl">
      <header><h1>محرر الأكواد</h1><Link to="/">الرئيسية</Link></header>
      {!access ? (
        <section className="cs-gate-card">
          <p role="status">{failed ? "تعذّر التحقق من الدخول." : "جارٍ فتح محرر الأكواد…"}</p>
          {failed && <div className="cs-form"><button type="button" onClick={() => void refresh()}>إعادة المحاولة</button></div>}
        </section>
      ) : (
        <>
          <section className="cs-gate-card" aria-labelledby="code-subscribe-title">
            <h2 id="code-subscribe-title">اشتراك محرر الأكواد</h2>
            {access.request === "pending" ? (
              <div className="cs-form">
                <p role="status">وصل طلبك وهو قيد المراجعة. يفتح المحرر على هذا الجهاز بعد موافقة صاحب الموقع.</p>
                <button type="button" onClick={() => void refresh()}>تحديث حالة الطلب</button>
              </div>
            ) : access.request === "rejected" ? (
              <p role="status">نعتذر، لم تتم الموافقة على طلب اشتراكك.</p>
            ) : (
              <form className="cs-form" onSubmit={submit}>
                <p>انتهت تجربتك المجانية. اكتب بريدك الإلكتروني لطلب الاشتراك، ويفتح المحرر بعد موافقة صاحب الموقع.</p>
                <label htmlFor="code-request-email">البريد الإلكتروني</label>
                <input id="code-request-email" type="email" dir="ltr" autoComplete="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} />
                <input className="cs-trap" type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" value={trap} onChange={(event) => setTrap(event.target.value)} />
                <button type="submit" className="cs-gate-primary" disabled={busy}>{busy ? "جارٍ الإرسال…" : "طلب اشتراك"}</button>
                {error && <p className="cs-gate-error" role="alert">{error}</p>}
              </form>
            )}
          </section>
          <section className="cs-gate-card" aria-labelledby="code-owner-title">
            <h2 id="code-owner-title">دخول المالك</h2>
            <OwnerPinForm label="فتح المحرر" onUnlocked={() => setAccess({ allowed: true, reason: "owner", request: access.request })} />
          </section>
        </>
      )}
    </main>
  );
}
