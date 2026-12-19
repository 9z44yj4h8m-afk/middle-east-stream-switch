import { useEffect, useState, type ReactNode } from "react";
import { useMember } from "@/components/member-provider";
import { AdminPasswordLogin } from "@/components/admin/password-login";
import { supabase } from "@/integrations/supabase/client";

// Owner sign-in shell; all linked editors retain their server-side authorisation.
export function OwnerOnly({ children }: { children: ReactNode }) {
  const { user, ready } = useMember();
  const [checked, setChecked] = useState<{ userId: string; admin: boolean } | null>(null);
  useEffect(() => {
    let active = true;
    if (user) void supabase.rpc("has_role", { _user_id: user.id, _role: "admin" }).then(({ data, error }) => {
      if (active) setChecked({ userId: user.id, admin: !error && data === true });
    });
    return () => { active = false; };
  }, [user]);
  if (!ready || (user && checked?.userId !== user.id)) return <div className="owner-panel grid min-h-dvh place-items-center" role="status">جارٍ التحقق…</div>;
  if (!user || !checked?.admin) return <div className="owner-panel min-h-dvh"><AdminPasswordLogin /></div>;
  return children;
}
