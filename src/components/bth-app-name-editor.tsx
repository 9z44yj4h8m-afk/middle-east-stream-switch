import { useEffect, useState, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Check, RotateCcw, Save, Smartphone } from "lucide-react";
import { saveBthAppName } from "@/lib/bth-broadcast.functions";
import {
  BTH_APP_NAME_MAX_LENGTH,
  BTH_APP_SHORT_NAME_MAX_LENGTH,
  DEFAULT_BTH_APP_NAME,
  hasCustomBthAppName,
  type BthAppName,
} from "@/lib/bth-app-name";

type BthAppNameEditorProps = {
  appName: BthAppName;
  onSaved: (next: BthAppName) => void;
};

export function BthAppNameEditor({ appName, onSaved }: BthAppNameEditorProps) {
  const saveAppNameFn = useServerFn(saveBthAppName);
  const [draft, setDraft] = useState<BthAppName>(appName);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    setDraft(appName);
  }, [appName]);

  const dirty =
    draft.name.trim() !== appName.name || draft.shortName.trim() !== appName.shortName;
  const hasCustom = hasCustomBthAppName(appName) || hasCustomBthAppName(draft);

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const res = await saveAppNameFn({
        data: { name: draft.name, shortName: draft.shortName },
      });
      setDraft(res.appName);
      onSaved(res.appName);
      setNotice(
        "تم حفظ اسم التطبيق. قد يحتاج جوالك إلى حذف التطبيق وإعادة تثبيته من almoghani.net/bth ليظهر الاسم الجديد.",
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذر حفظ اسم التطبيق حالياً.");
    } finally {
      setSaving(false);
    }
  }

  async function handleReset() {
    setResetting(true);
    setError("");
    setNotice("");
    try {
      const res = await saveAppNameFn({ data: { reset: true } });
      setDraft(res.appName);
      onSaved(res.appName);
      setNotice("تمت استعادة الاسم الافتراضي للتطبيق.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذر استعادة الاسم الافتراضي.");
    } finally {
      setResetting(false);
    }
  }

  return (
    <section className="bth-panel-card" aria-labelledby="bth-app-name-heading">
      <div className="bth-panel-head">
        <div className="bth-panel-title-wrap">
          <span className="bth-panel-icon" aria-hidden="true">
            <Smartphone className="h-4 w-4" />
          </span>
          <div>
            <h2 id="bth-app-name-heading">تغيير اسم التطبيق</h2>
            <p>
              الاسم الذي يظهر مع أيقونة التطبيق بعد تثبيت صفحة البث (almoghani.net/bth) من المتصفح.
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSave} className="bth-labels-form">
        <div className="bth-labels-group">
          <h3>اسم التطبيق</h3>
          <div className="bth-labels-grid">
            <label className="bth-label-field">
              <span>الاسم الكامل</span>
              <input
                type="text"
                maxLength={BTH_APP_NAME_MAX_LENGTH}
                value={draft.name}
                placeholder={DEFAULT_BTH_APP_NAME.name}
                onChange={(e) => setDraft((prev) => ({ ...prev, name: e.target.value }))}
                className="bth-label-input"
              />
            </label>
            <label className="bth-label-field">
              <span>الاسم المختصر (تحت الأيقونة)</span>
              <input
                type="text"
                maxLength={BTH_APP_SHORT_NAME_MAX_LENGTH}
                value={draft.shortName}
                placeholder={DEFAULT_BTH_APP_NAME.shortName}
                onChange={(e) => setDraft((prev) => ({ ...prev, shortName: e.target.value }))}
                className="bth-label-input"
              />
            </label>
          </div>
        </div>

        <div className="bth-labels-footer">
          <button
            type="submit"
            className="bth-gold-btn bth-dashboard-action"
            disabled={saving || resetting || !dirty}
          >
            {saving ? <Check className="h-4 w-4" /> : <Save className="h-4 w-4" />}
            <span>{saving ? "جارٍ الحفظ…" : "حفظ اسم التطبيق"}</span>
          </button>
          <button
            type="button"
            className="bth-action-btn bth-action-silver"
            disabled={saving || resetting || !hasCustom}
            onClick={() => void handleReset()}
          >
            <RotateCcw className="h-4 w-4" />
            <span>{resetting ? "جارٍ الاستعادة…" : "استعادة الاسم الافتراضي"}</span>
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
