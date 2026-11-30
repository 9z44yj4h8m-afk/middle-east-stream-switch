import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Film, Plus, Pencil, Eye, EyeOff, Trash2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { movies as baseMovies, type Movie } from "@/lib/movies";
import { getFeaturedMovies } from "@/lib/featured-movies.functions";
import { checkStreamUrl } from "@/lib/admin.functions";
import { useSiteConfig, useHiddenMovies, youtubeIdFrom } from "@/lib/site-config";
import { mergeMovieOverrides, type MovieOverrides } from "@/lib/movie-overrides";
import { FilmWritingAssistant } from "./film-writing-assistant";

const field = "h-11 w-full min-w-0 rounded-lg border border-input bg-card px-3 text-foreground";
type Editor = { id?: string; customId?: string; title: string; description: string; url: string; lang: Movie["lang"] };
const empty: Editor = { title: "", description: "", url: "", lang: "عربي" };

export function MovieManager() {
  const config = useSiteConfig();
  const hidden = useHiddenMovies();
  const fetchMovies = useServerFn(getFeaturedMovies);
  const check = useServerFn(checkStreamUrl);
  const featured = useQuery({ queryKey: ["admin-featured-movies"], queryFn: () => fetchMovies(), staleTime: 60_000 });
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("الكل");
  const [page, setPage] = useState(1);
  const [editor, setEditor] = useState<Editor | null>(null);
  const [deleting, setDeleting] = useState<Movie | null>(null);
  const [busy, setBusy] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const overrides = config.data?.movieOverrides ?? {};
  const catalog = useMemo(() => {
    const custom: Movie[] = (config.data?.customMovies ?? []).map((m) => ({ id: `custom-${m.id}`, youtubeId: m.youtube_id, title: m.title, description: m.description, lang: "عربي", source: "ALMOGHANI", duration: "فيلم كامل" }));
    const all = [...custom, ...baseMovies, ...(featured.data ?? [])];
    return all.filter((m, i) => all.findIndex((v) => v.id === m.id) === i);
  }, [config.data, featured.data]);
  const list = catalog.map((m) => ({ ...mergeMovieOverrides([m], { ...overrides, [m.id]: { ...overrides[m.id], hidden: false } })[0] ?? m, hidden: Boolean(overrides[m.id]?.hidden || hidden.data?.includes(m.id)) }))
    .filter((m) => m.title.toLowerCase().includes(query.toLowerCase()) && (filter === "الكل" || (filter === "المخفية" ? m.hidden : filter === "المضافة" ? m.id.startsWith("custom-") : m.lang === filter)));
  async function writeOverrides(next: MovieOverrides) {
    const { error } = await supabase.from("site_settings").upsert({ key: "movie-overrides", value: next, updated_at: new Date().toISOString() });
    if (error) throw error;
  }
  async function action(work: () => Promise<void>) {
    setBusy(true); setError(""); setMessage("");
    try { await work(); await Promise.all([config.refetch(), hidden.refetch()]); }
    catch { setError("تعذّر الحفظ؛ حاول مجددًا."); }
    finally { setBusy(false); }
  }
  async function save(e: React.FormEvent) {
    e.preventDefault(); if (!editor) return;
    await action(async () => {
      const videoId = youtubeIdFrom(editor.url.trim());
      if (!videoId) { setError("أدخل رابط فيديو يوتيوب صحيحًا."); return; }
      const original = catalog.find((m) => m.id === editor.id);
      if (!original || videoId !== (overrides[original.id]?.youtubeId ?? original.youtubeId)) {
        const result = await check({ data: { url: `https://www.youtube.com/watch?v=${videoId}` } });
        if (!result.ok) { setError(result.reason); return; }
      }
      const title = editor.title.trim();
      if (!title) { setError("أدخل عنوان الفيلم."); return; }
      let id = editor.id;
      if (!id) {
        const created = await supabase.from("custom_movies").insert({ title, description: editor.description.trim(), youtube_id: videoId }).select("id").single();
        if (created.error) throw created.error;
        id = `custom-${created.data.id}`;
      } else if (editor.customId) {
        const updated = await supabase.from("custom_movies").update({ title, description: editor.description.trim(), youtube_id: videoId }).eq("id", editor.customId);
        if (updated.error) throw updated.error;
      }
      await writeOverrides({ ...overrides, [id]: { ...overrides[id], title, description: editor.description.trim(), youtubeId: videoId, lang: editor.lang } });
      setEditor(null); setMessage("تم حفظ الفيلم ✓");
    });
  }
  const edit = (m: Movie) => { setError(""); setEditor({ id: m.id, ...(m.id.startsWith("custom-") ? { customId: m.id.slice(7) } : {}), title: m.title, description: m.description, url: `https://www.youtube.com/watch?v=${m.youtubeId}`, lang: m.lang }); };
  return <div className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3"><p className="font-bold"><Film className="me-2 inline h-5 w-5 text-primary" />{catalog.length} فيلم · {catalog.filter((m) => overrides[m.id]?.hidden || hidden.data?.includes(m.id)).length} مخفي</p><Button onClick={() => { setError(""); setEditor({ ...empty }); }} disabled={busy}><Plus />إضافة فيلم</Button></div>
    <div className="grid gap-3 sm:grid-cols-2"><input aria-label="البحث عن فيلم" placeholder="ابحث عن فيلم…" className={field} value={query} onChange={(e) => { setQuery(e.target.value); setPage(1); }} /><select aria-label="تصفية الأفلام" className={field} value={filter} onChange={(e) => { setFilter(e.target.value); setPage(1); }}>{["الكل", "عربي", "عالمي", "المضافة", "المخفية"].map((v) => <option key={v}>{v}</option>)}</select></div>
    {message && <p role="status" className="text-sm text-primary">{message}</p>}{error && !editor && <p role="alert" className="text-sm text-destructive">{error}</p>}
    {config.isPending ? <p role="status">جارٍ تحميل الأفلام…</p> : config.isError ? <p role="alert">تعذّر تحميل الأفلام.</p> : <ul className="divide-y divide-border">{list.slice((page - 1) * 24, page * 24).map((m) => <li key={m.id} className={`flex flex-wrap items-center gap-3 py-3 ${m.hidden ? "opacity-60" : ""}`}><img src={`https://i.ytimg.com/vi/${m.youtubeId}/hqdefault.jpg`} alt="" loading="lazy" className="h-14 w-20 rounded object-cover" /><div className="min-w-0 flex-1"><h3 className="break-words text-sm font-bold">{m.title}</h3><p className="text-xs text-muted-foreground">{m.lang} · {m.hidden ? "مخفي" : "ظاهر"}{m.id.startsWith("custom-") ? " · مضاف" : ""}</p></div><div className="flex gap-1"><Button variant="ghost" size="icon" aria-label={`تعديل ${m.title}`} title="تعديل الفيلم" disabled={busy} onClick={() => edit(m)}><Pencil /></Button><Button variant="ghost" size="icon" aria-label={`${m.hidden ? "إظهار" : "إخفاء"} ${m.title}`} title={m.hidden ? "إظهار الفيلم" : "إخفاء الفيلم"} disabled={busy} onClick={() => action(async () => {
      if (hidden.data?.includes(m.id)) { const result = await supabase.from("hidden_movies").delete().eq("movie_id", m.id); if (result.error) throw result.error; }
      await writeOverrides({ ...overrides, [m.id]: { ...overrides[m.id], hidden: !m.hidden } }); setMessage(m.hidden ? "تم إظهار الفيلم ✓" : "تم إخفاء الفيلم ✓");
    })}>{m.hidden ? <EyeOff /> : <Eye />}</Button>{m.id.startsWith("custom-") && <Button variant="ghost" size="icon" title="حذف الفيلم" aria-label={`حذف ${m.title}`} disabled={busy} onClick={() => setDeleting(m)}><Trash2 className="text-destructive" /></Button>}</div></li>)}</ul>}
    {!list.length && !config.isPending && <p className="py-6 text-center text-muted-foreground">لا توجد أفلام مطابقة.</p>}
    {list.length > 24 && <div className="flex items-center justify-center gap-3"><Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>السابق</Button><span>{page} / {Math.ceil(list.length / 24)}</span><Button variant="outline" size="sm" disabled={page * 24 >= list.length} onClick={() => setPage(page + 1)}>التالي</Button></div>}
    <Dialog open={editor !== null} onOpenChange={(open) => { if (!open && !busy && !aiBusy) setEditor(null); }}><DialogContent dir="rtl" className="max-h-[85dvh] overflow-y-auto"><DialogTitle>{editor?.id ? "تعديل الفيلم" : "إضافة فيلم"}</DialogTitle><DialogDescription className="sr-only">عنوان الفيلم ورابطه ولغته ووصفه</DialogDescription>{editor && <form onSubmit={save} className="space-y-4"><fieldset disabled={busy || aiBusy} className="space-y-4"><label className="block space-y-1 text-sm">عنوان الفيلم<input className={field} required maxLength={150} value={editor.title} onChange={(e) => setEditor({ ...editor, title: e.target.value })} /></label><label className="block space-y-1 text-sm">رابط يوتيوب<input className={field} required dir="ltr" maxLength={1000} value={editor.url} onChange={(e) => setEditor({ ...editor, url: e.target.value })} /></label><label className="block space-y-1 text-sm">اللغة<select className={field} value={editor.lang} onChange={(e) => setEditor({ ...editor, lang: e.target.value === "عالمي" ? "عالمي" : "عربي" })}><option>عربي</option><option>عالمي</option></select></label><label className="block space-y-1 text-sm">الوصف<textarea className={`${field} h-24 py-2`} maxLength={400} value={editor.description} onChange={(e) => setEditor({ ...editor, description: e.target.value })} /></label><FilmWritingAssistant title={editor.title} description={editor.description} onBusyChange={setAiBusy} onApply={(description) => setEditor({ ...editor, description })} />{error && <p role="alert" className="text-sm text-destructive">{error}</p>}<Button type="submit" className="w-full"><Save />{busy ? "جارٍ الفحص والحفظ…" : "حفظ الفيلم"}</Button></fieldset></form>}</DialogContent></Dialog>
    <Dialog open={deleting !== null} onOpenChange={(open) => { if (!open && !busy) setDeleting(null); }}><DialogContent dir="rtl"><DialogTitle>حذف الفيلم؟</DialogTitle><DialogDescription>{deleting?.title}</DialogDescription><div className="flex gap-2"><Button variant="destructive" disabled={busy} onClick={() => action(async () => { if (!deleting) return; const response = await supabase.from("custom_movies").delete().eq("id", deleting.id.slice(7)); if (response.error) throw response.error; const next = { ...overrides }; delete next[deleting.id]; await writeOverrides(next); setDeleting(null); setMessage("تم حذف الفيلم ✓"); })}><Trash2 />حذف</Button><Button variant="outline" disabled={busy} onClick={() => setDeleting(null)}>إلغاء</Button></div></DialogContent></Dialog>
  </div>;
}