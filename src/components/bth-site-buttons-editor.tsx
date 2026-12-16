import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Plus, Save, Trash2 } from "lucide-react";
import { BthSiteButtonSchema, type BthSiteButton, type RoyalConfig } from "@/lib/royal-config";
import { saveRoyalConfig } from "@/lib/royal-config.functions";
import { royalConfigQuery, siteShellModeQuery } from "@/lib/royal-config-query";
import { notifyBthPublicRefresh } from "@/lib/bth-webrtc";

export function BthSiteButtonsEditor({ config, group = "bthSiteButtons" }: { config: RoyalConfig; group?: "bthSiteButtons" | "bthExtraButtons" }) {
  const extra = group === "bthExtraButtons";
  const headingId = `bth-buttons-${group}`;
  const savedButtons = config[group];
  const [buttons, setButtons] = useState<BthSiteButton[]>(savedButtons);
  const [notice, setNotice] = useState("");
  const client = useQueryClient();
  const save = useServerFn(saveRoyalConfig);
  useEffect(() => setButtons(savedButtons), [savedButtons]);
  const mutation = useMutation({
    mutationFn: async () => {
      const parsed = BthSiteButtonSchema.array().parse(buttons);
      const latest = await client.fetchQuery({ ...royalConfigQuery, staleTime: 0 });
      const next = { ...latest, [group]: parsed };
      await save({ data: next });
      client.setQueryData(royalConfigQuery.queryKey, next);
      await client.invalidateQueries({ queryKey: siteShellModeQuery.queryKey });
      await notifyBthPublicRefresh();
    },
    onSuccess: () => setNotice(extra ? "تم حفظ الأزرار الإضافية المستقلة." : "تم حفظ أزرارك تحت أدوات الشاشة."),
    onError: () => setNotice("تعذّر الحفظ؛ تأكد من الروابط ومن دخول المالك ثم حاول مجددًا."),
  });
  function change(id: string, patch: Partial<BthSiteButton>) {
    setNotice("");
    setButtons((previous) => previous.map((button) => button.id === id ? { ...button, ...patch } : button));
  }
  return (
    <section className="bth-panel-card" aria-labelledby={headingId}>
      <div className="bth-panel-head">
        <div>
          <h2 id={headingId}>{extra ? "أزرار إضافية مستقلة" : "أزرار الشاشة السابقة"}</h2>
          <p>أضف الأزرار التي تريدها دون حد عددي، واكتب أسماءها وروابطها بنفسك. {extra ? "تظهر في مجموعة منفصلة أسفل حالة البث، ولا تغيّر الأزرار السابقة." : "تظهر تحت أدوات الشاشة بعد الحفظ."}</p>
        </div>
      </div>
      <div className="bth-labels-form">
        {buttons.length === 0 && <p>لا توجد أزرار بعد. اضغط «إضافة زر» للبدء.</p>}
        {buttons.map((button, index) => (
          <div className="bth-labels-group" key={button.id}>
            <div className="bth-labels-grid">
              <label className="bth-label-field">
                <span>اسم الزر {index + 1}</span>
                <input className="bth-label-input" value={button.title} maxLength={100} onChange={(event) => change(button.id, { title: event.target.value })} />
              </label>
              <label className="bth-label-field">
                <span>رابط الزر {index + 1}</span>
                <input className="bth-label-input" dir="ltr" value={button.href} placeholder="https:// أو رابط صفحة من موقعك" maxLength={1000} onChange={(event) => change(button.id, { href: event.target.value })} />
              </label>
            </div>
            <button type="button" className="bth-share-btn" aria-label={`حذف الزر ${index + 1}`} onClick={() => setButtons((previous) => previous.filter((entry) => entry.id !== button.id))} disabled={mutation.isPending}><Trash2 className="h-4 w-4" />حذف</button>
          </div>
        ))}
        <div className="bth-labels-footer">
          <button type="button" className="bth-share-btn" disabled={mutation.isPending} onClick={() => { setNotice(""); setButtons((previous) => [...previous, { id: crypto.randomUUID(), title: "", href: "" }]); }}><Plus className="h-4 w-4" />إضافة زر</button>
          <button type="button" className="bth-share-btn" disabled={mutation.isPending} onClick={() => mutation.mutate()}><Save className="h-4 w-4" />{mutation.isPending ? "جارٍ الحفظ…" : "حفظ الأزرار"}</button>
        </div>
        {notice && <p role="status">{notice}</p>}
      </div>
    </section>
  );
}
