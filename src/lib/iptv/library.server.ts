// Private IPTV library (owner's personal subscription). Never import from client code.
export type Kind = "live" | "movie" | "series";
export type SourceId = "s1" | "s2" | "s3";
export type SubscriptionSource = { host: string; user: string; pass: string };
export type SubscriptionMap = Partial<Record<SourceId, SubscriptionSource>>;
type Row = [name: string, group: string, logo: string, id: number, ext: string, source?: SourceId];

const cache = new Map<Kind, Promise<Row[]>>();
let subsCache: { expiresAt: number; value: SubscriptionMap } | null = null;

async function loadSubscriptions(): Promise<SubscriptionMap> {
  if (subsCache && subsCache.expiresAt > Date.now()) return subsCache.value;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.from("private_settings").select("value").eq("key", "iptv_subscriptions").maybeSingle();
  if (error || !data?.value) throw new Error("إعدادات الاشتراك غير متوفرة حاليًا.");
  const parsed = JSON.parse(data.value) as SubscriptionMap;
  subsCache = { expiresAt: Date.now() + 5 * 60 * 1000, value: parsed };
  return parsed;
}

async function decode(b64: string): Promise<Row[]> {
  const bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  const stream = new Blob([bin]).stream().pipeThrough(new DecompressionStream("gzip"));
  return JSON.parse(await new Response(stream).text());
}

export function loadKind(kind: Kind): Promise<Row[]> {
  let p = cache.get(kind);
  if (!p) {
    p = (async () => {
      const mod =
        kind === "live"
          ? await import("./live-data.server")
          : kind === "movie"
            ? await import("./movie-data.server")
            : await import("./series-data.server");
      return decode(mod.default);
    })();
    cache.set(kind, p);
  }
  return p;
}

export function buildStreamUrl(source: SubscriptionSource, kind: Kind, id: number, ext: string) {
  const host = source.host.replace(/\/+$/, "");
  return `${host}/${kind}/${encodeURIComponent(source.user)}/${encodeURIComponent(source.pass)}/${id}.${ext}`;
}

export async function groupsOf(kind: Kind) {
  const rows = await loadKind(kind);
  const m = new Map<string, number>();
  for (const r of rows) m.set(r[1], (m.get(r[1]) ?? 0) + 1);
  return [...m.entries()].map(([name, count]) => ({ name, count }));
}

export async function titles(kind: Exclude<Kind, "movie">, q: string, page: number) {
  const rows = await loadKind(kind);
  const ql = q.trim().toLowerCase();
  const grouped = new Map<string, { count: number; logo: string; matches: boolean }>();
  for (const row of rows) {
    const current = grouped.get(row[1]);
    const matches = !ql || row[1].toLowerCase().includes(ql) || row[0].toLowerCase().includes(ql);
    if (current) {
      current.count += 1;
      current.matches ||= matches;
      if (!current.logo && row[2]) current.logo = row[2];
    } else {
      grouped.set(row[1], { count: 1, logo: row[2], matches });
    }
  }
  const hits = [...grouped.entries()].filter(([, value]) => value.matches);
  const size = 60;
  return {
    total: hits.length,
    titles: hits.slice(page * size, page * size + size).map(([name, value]) => ({
      name,
      count: value.count,
      logo: value.logo,
    })),
  };
}

export async function search(kind: Kind, q: string, group: string, page: number) {
  const [rows, subscriptions] = await Promise.all([loadKind(kind), loadSubscriptions()]);
  const ql = q.trim().toLowerCase();
  const hits = rows.filter(
    (r) => (!group || r[1] === group) && (!ql || r[0].toLowerCase().includes(ql)),
  );
  const size = 60;
  const fallbackKey: SourceId = kind === "series" ? "s2" : "s1";
  return {
    total: hits.length,
    items: hits.slice(page * size, page * size + size).map((r) => ({
      name: r[0],
      group: r[1],
      logo: r[2],
      url: (() => {
        const key: SourceId = r[5] ?? fallbackKey;
        const sub = subscriptions[key] ?? subscriptions.s1 ?? subscriptions.s3 ?? subscriptions.s2;
        if (!sub) throw new Error("إعدادات الاشتراك غير مكتملة.");
        return buildStreamUrl(sub, kind, r[3], r[4]);
      })(),
    })),
  };
}
