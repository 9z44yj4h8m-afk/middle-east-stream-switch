import { useEffect, useState, type ReactNode } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { getShareAccess, unlockShareAccess } from "@/lib/share-gate.functions";
import "./screen-share.css";

export function ShareAccessGate({ children }: { children: ReactNode }) {
  const getAccess = useServerFn(getShareAccess);
  const unlock = useServerFn(unlockShareAccess);
  const [unlocked, setUnlocked] = useState(false);
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    let live = true;
    void getAccess().then((result) => { if (live) setUnlocked(result.unlocked); })
      .catch(() => { if (live) setError("تعذّر التحقق من الدخول؛ حاول مجددًا."); })
      .finally(() => { if (live) setReady(true); });
    return () => { live = false; };
  }, [getAccess]);
  if (unlocked) return children;
  return <main className="screen-share" dir="rtl">
    <header><h1>مشاركة الشاشة</h1><Link to="/">الرئيسية</Link></header>
    <form className="share-welcome" onSubmit={async (event) => {
      event.preventDefault(); setBusy(true); setError("");
      try {
        const result = await unlock({ data: { password } });
        if (result.ok) { setPassword(""); setUnlocked(true); }
        else setError("الرقم السري غير صحيح.");
      } catch { setError("تعذّر الدخول؛ تحقق من اتصالك وحاول مجددًا."); }
      finally { setBusy(false); }
    }}>
      <h2>الدخول إلى مشاركة الشاشة</h2>
      <p>أدخل الرقم السري قبل بدء المشاركة أو الانضمام إلى الدعوة.</p>
      <label htmlFor="share-access-password">الرقم السري</label>
      <input id="share-access-password" type="password" inputMode="numeric" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} />
      <Button disabled={!ready || busy} type="submit">{busy ? "جارٍ التحقق…" : ready ? "فتح المشاركة" : "جارٍ التحقق من الدخول…"}</Button>
      {error && <p className="share-error" role="alert">{error}</p>}
    </form>
  </main>;
}