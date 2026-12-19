import { createClient } from "@supabase/supabase-js";

/** Signs the fixed owner account in with the owner's panel passcode and confirms the admin role. */
export async function ownerSignIn(password: string) {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("تعذّر الدخول حاليًا.");
  const client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => {
      const headers = new Headers(init?.headers);
      if (headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
      headers.set("apikey", key);
      return fetch(input, { ...init, headers });
    } },
  });
  const email = "a0552525337@gmail.com";
  // Short owner PINs are padded server-side because Cloud Auth rejects passwords under 6 chars.
  let { data: auth, error } = await client.auth.signInWithPassword({ email, password });
  if ((error || !auth.session) && password.length < 8) {
    ({ data: auth, error } = await client.auth.signInWithPassword({ email, password: `${password}#Almoghani-Owner` }));
  }
  if (error || !auth.session) return null;
  const { data: admin, error: roleError } = await client.rpc("has_role", { _user_id: auth.user.id, _role: "admin" });
  if (roleError || !admin) { await client.auth.signOut(); return null; }
  return { client, session: auth.session };
}
