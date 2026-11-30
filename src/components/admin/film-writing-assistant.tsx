import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Sparkles, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { suggestFilmDescription } from "@/lib/film-writing.functions";

export function FilmWritingAssistant({ title, description, onApply, onBusyChange }: {
  title: string; description: string; onApply: (text: string) => void; onBusyChange: (busy: boolean) => void;
}) {
  const suggest = useServerFn(suggestFilmDescription);
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState<{ text: string; title: string; description: string } | null>(null);
  const [error, setError] = useState("");
  const current = draft?.title === title && draft.description === description ? draft : null;
  async function generate() {
    if (busy) return;
    setBusy(true); onBusyChange(true); setError(""); setDraft(null);
    try {
      const result = await suggest({ data: { title, description } });
      setDraft({ text: result.description, title, description });
    } catch (error) { setError(error instanceof Error ? error.message : "تعذّر اقتراح الوصف."); }
    finally { setBusy(false); onBusyChange(false); }
  }
  return <div className="space-y-3 border-y border-border py-3">
    <Button type="button" variant="outline" className="w-full" disabled={busy || !title.trim() || description.trim().length < 10} onClick={() => void generate()}><Sparkles className={busy ? "animate-pulse motion-reduce:animate-none" : ""} />{busy ? "جارٍ اقتراح الصياغة…" : "تحسين الوصف بالذكاء"}</Button>
    {busy && <p role="status" className="text-sm text-muted-foreground">جارٍ إعداد الاقتراح…</p>}
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    {current && <div className="space-y-3"><h3 className="text-sm font-bold">الصياغة المقترحة</h3><p className="break-words text-sm leading-relaxed" role="status">{current.text}</p><div className="flex flex-wrap gap-2"><Button type="button" size="sm" onClick={() => { onApply(current.text); setDraft(null); }}><Check />استخدام الصياغة</Button><Button type="button" size="sm" variant="outline" onClick={() => setDraft(null)}><X />تجاهل</Button></div></div>}
  </div>;
}