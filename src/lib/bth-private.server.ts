import { openRelayToken, relayUrl, safeRelayTarget } from "./iptv/relay-token.server";
import { requireApiUser } from "./auth-request.server";

export function privatePlaybackUrl(url: string, bearer: string, secret: string): string {
  return relayUrl(url, bearer, secret).replace("/api/public/iptv?", "/api/bth-private-stream.m3u8?");
}

export async function servePrivateBroadcast(request: Request): Promise<Response> {
  const responseHeaders = { "cache-control": "no-store", "referrer-policy": "no-referrer" };
  const fail = (message: string, status: number) => new Response(message, { status, headers: responseHeaders });
  const secret = process.env["SITE_GATE_SECRET"];
  if (!secret) return fail("المشاهدة غير متاحة مؤقتًا.", 503);
  let grant;
  try { grant = openRelayToken(new URL(request.url).searchParams.get("t") ?? "", secret); }
  catch { return fail("دخول المالك مطلوب.", 401); }
  const auth = await requireApiUser(new Request(request.url, { headers: { authorization: `Bearer ${grant.bearer}` } }));
  if (!auth.ok) return auth.response;
  const { data: owner, error } = await auth.client.rpc("has_role", { _user_id: auth.userId, _role: "admin" });
  if (error || owner !== true) return fail("المشاهدة خاصة بالمالك.", 403);
  try {
    let target = new URL(grant.url);
    const headers = new Headers({ "User-Agent": "VLC/3.0.20 LibVLC/3.0.20" });
    const range = request.headers.get("range");
    if (range) headers.set("range", range);
    let upstream: Response | undefined;
    for (let hop = 0; hop < 6; hop++) {
      if (!safeRelayTarget(target)) return fail("عنوان البث غير مسموح.", 403);
      upstream = await fetch(target, { headers, redirect: "manual", signal: AbortSignal.timeout(20000) });
      if (upstream.status < 300 || upstream.status >= 400) break;
      const location = upstream.headers.get("location");
      await upstream.body?.cancel();
      if (!location || hop === 5) return fail("تعذّر الوصول إلى البث.", 502);
      target = new URL(location, target);
    }
    if (!upstream?.ok) {
      await upstream?.body?.cancel();
      return fail("مزوّد الاشتراك رفض التشغيل من الموقع.", 502);
    }
    const type = upstream.headers.get("content-type") ?? "";
    if (target.pathname.endsWith(".m3u8") || type.includes("mpegurl")) {
      if (Number(upstream.headers.get("content-length")) > 1048576) { await upstream.body?.cancel(); return fail("قائمة البث كبيرة جدًا.", 502); }
      const text = await upstream.text();
      if (text.length > 1048576 || !text.trimStart().startsWith("#EXTM3U")) return fail("المزوّد لم يرسل بثًا صالحًا.", 502);
      const wrap = (value: string) => {
        const next = new URL(value, target);
        if (!safeRelayTarget(next)) throw new Error("Invalid stream target");
        return privatePlaybackUrl(next.toString(), grant.bearer, secret);
      };
      const playlist = text.split("\n").map((line) => !line.trim() ? line : line.startsWith("#")
        ? line.replace(/URI="([^"]+)"/g, (_match, value: string) => `URI="${wrap(value)}"`) : wrap(line.trim())).join("\n");
      return new Response(playlist, { headers: { ...responseHeaders, "content-type": "application/vnd.apple.mpegurl" } });
    }
    if (type.includes("text/html") || type.includes("application/json")) { await upstream.body?.cancel(); return fail("المزوّد لم يرسل فيديو.", 502); }
    const outgoing = new Headers({ ...responseHeaders, "content-type": type || "video/mp2t" });
    for (const name of ["content-length", "content-range", "accept-ranges"]) {
      const value = upstream.headers.get(name);
      if (value) outgoing.set(name, value);
    }
    return new Response(upstream.body, { status: upstream.status, headers: outgoing });
  } catch { return fail("تعذّر الاتصال بمزوّد الاشتراك.", 502); }
}
