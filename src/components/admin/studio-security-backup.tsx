import { useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Download, KeyRound, Lock, RotateCcw, Save, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { changeOwnerPasscode } from "@/lib/admin.functions";
import { defaultRoyalConfig, RoyalConfigSchema, type RoyalConfig } from "@/lib/royal-config";

type Props = {
  draft: RoyalConfig;
  dirty: boolean;
  busy: boolean;
  uploading: boolean;
  onSaveAll: () => Promise<void>;
  onImport: (next: RoyalConfig) => void;
  onResetDefault: () => void;
  onLockNow: () => void;
  onNotice: (msg: string) => void;
};

const card = "rounded-2xl border border-border bg-card/65 p-4 sm:p-5 space-y-4 backdrop-blur-md";
const input = "h-11 w-full rounded-xl border border-border bg-background/80 px-3 text-sm text-foreground outline-none focus:border-primary";

export function StudioSecurityAndBackupPanel({
  draft,
  dirty,
  busy,
  uploading,
  onSaveAll,
  onImport,
  onResetDefault,
  onLockNow,
  onNotice,
}: Props) {
  const updatePasscode = useServerFn(changeOwnerPasscode);
  const fileRef = useRef<HTMLInputElement>(null);
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [pinBusy, setPinBusy] = useState(false);
  const [pinMsg, setPinMsg] = useState("");

  async function applyPasscode(code: string) {
    const clean = code.trim();
    if (clean.length < 4) {
      setPinMsg("الرمز يجب أن يكون 4 خانات على الأقل.");
      return;
    }
    setPinBusy(true);
    setPinMsg("");
    try {
      await updatePasscode({ data: { passcode: clean } });
      setNewPin("");
      setConfirmPin("");
      setPinMsg("تم تحديث رمز دخول لوحة التحكم بنجاح ✓");
      toast.success("تم تحديث رمز الدخول بنجاح ✓");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "تعذّر تحديث الرمز.";
      setPinMsg(msg);
      toast.error(msg);
    } finally {
      setPinBusy(false);
    }
  }

  function handleExportJson() {
    const payload = JSON.stringify(draft, null, 2);
    const blob = new Blob([payload], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `almoghani-panel-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success("تم تصدير ملف الإعدادات JSON ✓");
    onNotice("تم تصدير نسخة الإعدادات بصيغة JSON.");
  }

  async function handleImportFile(file: File) {
    try {
      const rawText = await file.text();
      const parsed = RoyalConfigSchema.safeParse(JSON.parse(rawText));
      if (!parsed.success) {
        const reason = parsed.error.issues[0]?.message ?? "تنسيق الملف غير صالح";
        toast.error(`تعذّر الاستيراد: ${reason}`);
        onNotice(`تعذّر الاستيراد: ${reason}`);
        return;
      }
      onImport(parsed.data);
      toast.success("تم استيراد الإعدادات — اضغط «حفظ وتطبيق الكل» لتثبيتها للزوار");
      onNotice("تم استيراد الإعدادات بنجاح؛ اضغط «حفظ وتطبيق الكل» لاعتمادها على الموقع.");
    } catch {
      toast.error("ملف JSON غير صالح أو تالف.");
      onNotice("ملف JSON غير صالح.");
    }
  }

  function handleReset() {
    if (!window.confirm("هل أنت متأكد من استعادة ضبط المصنع لكل ألوان وإعدادات الواجهة؟")) return;
    onResetDefault();
    onImport(structuredClone(defaultRoyalConfig));
    toast.info("تمت استعادة الإعدادات الافتراضية — اضغط «حفظ وتطبيق الكل» للتأكيد");
  }

  return (
    <div className="space-y-6">
      <section className={card} aria-label="حماية اللوحة ورمز الدخول">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-primary" />
            <h3 className="text-lg font-black">حماية لوحة التحكم ورمز الدخول (PIN / Passcode)</h3>
          </div>
          <Button type="button" size="sm" variant="outline" onClick={onLockNow}>
            <Lock className="h-4 w-4" />
            قفل اللوحة الآن
          </Button>
        </div>
        <p className="text-sm text-muted-foreground">
          يمكنك تعيين رمز الدخول إلى <strong dir="ltr" className="text-foreground">212121</strong> بضغطة زر أو اختيار أي رمز مرور خاص بك، ويُطبّق فورًا على دخول لوحة التحكم والصفحات الإدارية.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="secondary"
            disabled={pinBusy}
            onClick={() => {
              if (window.confirm("تعيين رمز دخول المالك إلى 212121؟")) void applyPasscode("212121");
            }}
          >
            تعيين الرمز إلى 212121
          </Button>
        </div>
        <form
          className="grid gap-3 sm:grid-cols-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (newPin.trim() !== confirmPin.trim()) {
              setPinMsg("الرمزان غير متطابقين.");
              return;
            }
            void applyPasscode(newPin);
          }}
        >
          <input
            aria-label="الرمز السري الجديد"
            type="password"
            autoComplete="new-password"
            minLength={4}
            maxLength={72}
            required
            placeholder="الرمز الجديد (مثل 212121)"
            className={input}
            value={newPin}
            onChange={(e) => setNewPin(e.target.value)}
          />
          <input
            aria-label="تأكيد الرمز السري الجديد"
            type="password"
            autoComplete="new-password"
            minLength={4}
            maxLength={72}
            required
            placeholder="أعد كتابة الرمز للتأكيد"
            className={input}
            value={confirmPin}
            onChange={(e) => setConfirmPin(e.target.value)}
          />
          <Button type="submit" disabled={pinBusy || !newPin.trim()}>
            {pinBusy ? "جارٍ التحديث…" : "تغيير رمز الدخول"}
          </Button>
        </form>
        {pinMsg && <p role="status" className="text-sm font-semibold text-primary">{pinMsg}</p>}
      </section>

      <section className={card} aria-label="الحفظ والنسخ الاحتياطي">
        <h3 className="text-lg font-black">الحفظ والنسخ الاحتياطي (JSON & Real-Time)</h3>
        <p className="text-sm text-muted-foreground">
          يُحفظ كل تعديل في قاعدة البيانات السحابية مع مزامنة فورية للذاكرة المحلية (localStorage) فينعكس مباشرة على الروابط الخمسة دون إعادة تحميل.
        </p>
        <div className="flex flex-wrap gap-2.5">
          <Button type="button" disabled={busy || uploading} onClick={() => void onSaveAll()}>
            <Save className="h-4 w-4" />
            {busy ? "جارٍ الحفظ…" : dirty ? "حفظ وتطبيق الكل *" : "حفظ وتطبيق الكل"}
          </Button>
          <Button type="button" variant="outline" onClick={handleExportJson}>
            <Download className="h-4 w-4" />
            تصدير JSON
          </Button>
          <Button type="button" variant="outline" onClick={() => fileRef.current?.click()}>
            <Upload className="h-4 w-4" />
            استيراد JSON
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) void handleImportFile(file);
            }}
          />
          <Button type="button" variant="outline" onClick={handleReset}>
            <RotateCcw className="h-4 w-4" />
            استعادة ضبط المصنع
          </Button>
        </div>
      </section>
    </div>
  );
}