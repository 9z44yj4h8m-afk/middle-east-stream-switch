import { useRouter } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { SegmentedControl } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { readable } from "@/lib/layout";
import { useLibrary } from "@/lib/library";
import { checkM3uForm, checkXtreamForm, loadErrorText, serverHost } from "@/lib/playlist";
import { useThemeColors } from "@/lib/theme";
import { vaultAvailable } from "@/lib/vault";

type Mode = "xtream" | "m3u";

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <View className="gap-stack">
      <Text className="text-[13px] text-muted-foreground">{label}</Text>
      {children}
      {error ? <Text className="text-[13px] text-destructive">{error}</Text> : null}
    </View>
  );
}

export default function SubscriptionScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const c = useThemeColors();
  const { subscription, channels, connect, remove } = useLibrary();
  const [mode, setMode] = useState<Mode>(subscription?.kind === "m3u" ? "m3u" : "xtream");
  const [url, setUrl] = useState(subscription?.kind === "m3u" ? subscription.url : "");
  const [server, setServer] = useState(subscription?.kind === "xtream" ? subscription.server : "");
  const [username, setUsername] = useState(subscription?.kind === "xtream" ? subscription.username : "");
  const [password, setPassword] = useState(subscription?.kind === "xtream" ? subscription.password : "");
  const [problem, setProblem] = useState<{ field: string; message: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);

  const submit = async () => {
    const result = mode === "m3u" ? checkM3uForm(url) : checkXtreamForm(server, username, password);
    if ("field" in result) {
      setProblem(result);
      return;
    }
    setProblem(null);
    setBusy(true);
    const failure = await connect(result.subscription);
    setBusy(false);
    if (failure) {
      setProblem({ field: "form", message: loadErrorText[failure] });
      return;
    }
    if (router.canGoBack()) router.back();
    else router.replace("/");
  };

  const errorFor = (field: string) => (problem?.field === field ? problem.message : undefined);
  const savedAt = subscription ? serverHost(subscription.kind === "m3u" ? subscription.url : subscription.server) : "";

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} className="bg-background">
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ ...readable, padding: 20, paddingBottom: insets.bottom + 32, gap: 32 }}
      >
        <View className="gap-inset">
          <SegmentedControl
            options={[
              { label: "بيانات السيرفر", value: "xtream" },
              { label: "رابط القائمة", value: "m3u" },
            ]}
            value={mode}
            onChange={(value) => {
              setMode(value);
              setProblem(null);
            }}
          />
          {mode === "m3u" ? (
            <Field label="رابط قائمة M3U" error={errorFor("url")}>
              <Input
                value={url}
                onChangeText={setUrl}
                placeholder="http://example.com/list.m3u"
                accessibilityLabel="رابط قائمة M3U"
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
                textContentType="URL"
                style={{ writingDirection: "ltr", textAlign: "left" }}
              />
            </Field>
          ) : (
            <>
              <Field label="عنوان السيرفر" error={errorFor("server")}>
                <Input
                  value={server}
                  onChangeText={setServer}
                  placeholder="http://example.com:8080"
                  accessibilityLabel="عنوان السيرفر"
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="url"
                  textContentType="URL"
                  style={{ writingDirection: "ltr", textAlign: "left" }}
                />
              </Field>
              <Field label="اسم المستخدم" error={errorFor("username")}>
                <Input
                  value={username}
                  onChangeText={setUsername}
                  accessibilityLabel="اسم المستخدم"
                  autoCapitalize="none"
                  autoCorrect={false}
                  textContentType="username"
                  style={{ writingDirection: "ltr", textAlign: "left" }}
                />
              </Field>
              <Field label="كلمة المرور" error={errorFor("password")}>
                <Input
                  value={password}
                  onChangeText={setPassword}
                  accessibilityLabel="كلمة المرور"
                  autoCapitalize="none"
                  autoCorrect={false}
                  secureTextEntry
                  textContentType="password"
                  style={{ writingDirection: "ltr", textAlign: "left" }}
                />
              </Field>
            </>
          )}
          {errorFor("form") ? <Text className="text-[15px] text-destructive">{errorFor("form")}</Text> : null}
          {busy ? (
            <View className="min-h-[52px] flex-row items-center justify-center gap-stack rounded-control bg-secondary">
              <ActivityIndicator color={c.primary} />
              <Text className="text-[15px] text-foreground">جارٍ جلب القنوات…</Text>
            </View>
          ) : (
            <Button className="min-h-[52px]" onPress={submit}>
              {subscription ? "تحديث الاشتراك" : "جلب القنوات"}
            </Button>
          )}
          <Text className="text-[13px] leading-[20px] text-muted-foreground">
            {vaultAvailable
              ? "بيانات اشتراكك تُحفظ على هذا الجهاز فقط."
              : "تعذّر الحفظ الآمن على هذا الجهاز الآن، لذلك يبقى الاشتراك حتى إغلاق التطبيق فقط."}
          </Text>
        </View>

        {subscription ? (
          <View className="gap-item">
            <Text className="text-[13px] text-muted-foreground">الاشتراك الحالي</Text>
            <View className="rounded-card bg-card p-inset">
              <Text className="text-[17px] text-foreground" style={{ writingDirection: "ltr" }}>
                {savedAt}
              </Text>
              <Text className="text-[13px] text-muted-foreground">{channels.length} قناة</Text>
            </View>
            {confirmRemove ? (
              <View className="flex-row gap-item">
                <Button variant="tinted" className="flex-1" onPress={() => setConfirmRemove(false)}>
                  إلغاء
                </Button>
                <Button
                  className="flex-1 bg-destructive active:bg-destructive/90"
                  onPress={async () => {
                    await remove();
                    setConfirmRemove(false);
                    setUrl("");
                    setServer("");
                    setUsername("");
                    setPassword("");
                  }}
                >
                  تأكيد الحذف
                </Button>
              </View>
            ) : (
              <Button variant="ghost" onPress={() => setConfirmRemove(true)}>
                حذف الاشتراك من الجهاز
              </Button>
            )}
          </View>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
