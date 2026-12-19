import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { decideCodeRequest, listCodeRequests, type CodeRequestItem } from "@/lib/code-access.functions";
import { OwnerPinForm } from "./code-access-gate";
import "./code-studio.css";

const STATUS: Record<CodeRequestItem["status"], string> = { pending: "قيد المراجعة", approved: "تمت الموافقة", rejected: "مرفوض" };

export function CodeAccessRequests({ token }: { token: string | undefined }) {
  const list = useServerFn(listCodeRequests);
  const decide = useServerFn(decideCodeRequest);
  const [state, setState] = useState<{ owner: boolean; items: CodeRequestItem[] } | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError("");
    try { setState(await list({ data: token ? { token } : {} })); } catch { setError("تعذر تحميل الطلبات. حاول مرة أخرى."); }
  }, [list, token]);
  useEffect(() => { void load(); }, [load]);

  const act = async (id: string, approve: boolean) => {
    setBusy(id); setError("");
    try {
      const result = await decide({ data: token ? { id, approve, token } : { id, approve } });
      if (!result.ok) setError("تعذر حفظ القرار. حاول مرة أخرى.");
      await load();
    } catch { setError("تعذر حفظ القرار. تحقق من اتصالك."); }
    finally { setBusy(null); }
  };

  return (
    <main className="cs-gate" dir="rtl">
      <header><h1>طلبات اشتراك محرر الأكواد</h1><Link to="/code">محرر الأكواد</Link></header>
      {error && <p className="cs-gate-error" role="alert">{error}</p>}
      {!state ? (
        !error && <p role="status">جارٍ تحميل الطلبات…</p>
      ) : (
        <>
          {state.items.length === 0 ? (
            <section className="cs-gate-card"><p role="status">{state.owner ? "لا توجد طلبات اشتراك حتى الآن." : token ? "هذا الرابط غير صالح. أدخل الرقم السري لعرض الطلبات." : "أدخل الرقم السري لعرض الطلبات."}</p></section>
          ) : (
            <ul className="cs-requests">
              {state.items.map((item) => (
                <li key={item.id} className="cs-gate-card">
                  <strong className="site-user-content" dir="ltr">{item.email}</strong>
                  <small>{new Date(item.createdAt).toLocaleString("ar-SA", { dateStyle: "medium", timeStyle: "short" })} — <span data-status={item.status}>{STATUS[item.status]}</span></small>
                  <div className="cs-form cs-request-actions">
                    <button type="button" className="cs-gate-primary" disabled={busy === item.id || item.status === "approved"} onClick={() => void act(item.id, true)}>موافقة</button>
                    <button type="button" className="cs-danger" disabled={busy === item.id || item.status === "rejected"} onClick={() => void act(item.id, false)}>رفض</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {!state.owner && (
            <section className="cs-gate-card" aria-labelledby="code-requests-owner">
              <h2 id="code-requests-owner">عرض كل الطلبات</h2>
              <OwnerPinForm label="عرض الطلبات" onUnlocked={() => void load()} />
            </section>
          )}
        </>
      )}
    </main>
  );
}
