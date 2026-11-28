import { useEffect, useState, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Check, PencilLine, RotateCcw, Save } from "lucide-react";
import { saveBthButtonLabels } from "@/lib/bth-broadcast.functions";
import {
  BTH_BUTTON_LABEL_FIELDS,
  BTH_LABEL_MAX_LENGTH,
  DEFAULT_BTH_BUTTON_LABELS,
  hasCustomBthButtonLabels,
  type BthButtonLabelKey,
  type BthButtonLabels,
} from "@/lib/bth-labels";
import { notifyBthPublicRefresh } from "@/lib/bth-webrtc";

const GROUPS: readonly { id: "controls" | "links" | "topbar"; title: string }[] = [
  { id: "controls", title: "أزرار البث والشاشة" },
  { id: "links", title: "أزرار الروابط والمشاركة" },
  { id: "topbar", title: "أزرار الشريط العلوي" },
];

type BthLabelsEditorProps = {
  labels: BthButtonLabels;
  onSaved: (next: BthButtonLabels) => void;
};

export function BthLabelsEditor({ labels, onSaved }: BthLabelsEditorProps) {
  const saveLabelsFn = useServerFn(saveBthButtonLabels);
  const [draft, setDraft] = useState<BthButtonLabels>(labels);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    setDraft(labels);
  }, [labels]);

  const dirty = BTH_BUTTON_LABEL_FIELDS.some(({ key }) => draft[key].trim() !== labels[key]);
  const hasCustom = hasCustomBthButtonLabels(labels) || hasCustomBthButtonLabels(draft);

  function updateField(key: BthButtonLabelKey, value: string) {
    setDraft((prev) => ({ ...prev, [key]: value }));
    if (notice) setNotice("");
    if (error) setError("");
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const res = await saveLabelsFn({ data: { labels: draft } });
      setDraft(res.labels);
      onSaved(res.labels);
      await notifyBthPublicRefresh();
      setNotice("تم حفظ مسميات الأزرار وتحديث صفحة البث فوراً.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذر حفظ مسميات الأزرار حالياً.");
    } finally {
      setSaving(false);
    }
  }

  async function handleReset() {
    setResetting(true);
    setError("");
    setNotice("");
    try {
      const res = await saveLabelsFn({ data: { reset: true } });
      setDraft(res.labels);
      onSaved(res.labels);
      await notifyBthPublicRefresh();
      setNotice("تمت استعادة المسميات الافتراضية للأزرار.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذر استعادة المسميات الافتراضية.");
    } finally {
      setResetting(false);
    }
  }

  return (
    <section className="bth-panel-card" aria-labelledby="bth-labels-heading">
      <div className="bth-panel-head">
        <div className="bth-panel-title-wrap">
          <span className="bth-panel-icon" aria-hidden="true">
            <PencilLine className="h-4 w-4" />
          </span>
          <div>
            <h2 id="bth-labels-heading">تغيير مسميات الأزرار</h2>
            <p>عدّل أسماء أزرار صفحة البث (almoghani.net/bth) وسيظهر التغيير للجميع مباشرة.</p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSave} className="bth-labels-form">
        {GROUPS.map((group) => (
          <div key={group.id} className="bth-labels-group">
            <h3>{group.title}</h3>
            <div className="bth-labels-grid">
              {BTH_BUTTON_LABEL_FIELDS.filter((field) => field.group === group.id).map((field) => (
                <label key={field.key} className="bth-label-field">
                  <span>{field.title}</span>
                  <input
                    type="text"
                    maxLength={BTH_LABEL_MAX_LENGTH}
                    value={draft[field.key]}
                    placeholder={DEFAULT_BTH_BUTTON_LABELS[field.key]}
                    onChange={(e) => updateField(field.key, e.target.value)}
                    className="bth-label-input"
                  />
                </label>
              ))}
            </div>
          </div>
        ))}

        <div className="bth-labels-footer">
          <button
            type="submit"
            className="bth-gold-btn bth-dashboard-action"
            disabled={saving || resetting || !dirty}
          >
            {saving ? <Check className="h-4 w-4" /> : <Save className="h-4 w-4" />}
            <span>{saving ? "جارٍ الحفظ…" : "حفظ مسميات الأزرار"}</span>
          </button>
          <button
            type="button"
            className="bth-action-btn bth-action-silver"
            disabled={saving || resetting || !hasCustom}
            onClick={() => void handleReset()}
          >
            <RotateCcw className="h-4 w-4" />
            <span>{resetting ? "جارٍ الاستعادة…" : "استعادة الافتراضي"}</span>
          </button>
        </div>

        {notice && (
          <p role="status" className="bth-studio-notice">
            {notice}
          </p>
        )}
        {error && (
          <p role="alert" className="bth-form-error">
            {error}
          </p>
        )}
      </form>
    </section>
  );
}
