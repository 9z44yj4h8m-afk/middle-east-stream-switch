import { requireOptionalNativeModule } from "expo";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { type ComponentType, useEffect } from "react";
import { Platform, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { readable } from "@/lib/layout";
import { useLibrary } from "@/lib/library";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

// A phone whose installed shell predates the video module must not crash at launch: load the player only when it is there.
const videoAvailable = Platform.OS === "web" || !!requireOptionalNativeModule("ExpoVideo");
const StreamVideo: ComponentType<{ url: string; title: string }> | null = videoAvailable
  ? (require("@/components/StreamVideo") as typeof import("@/components/StreamVideo")).StreamVideo
  : null;

export default function PlayerScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const c = useThemeColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { status, channels, favourites, toggleFavourite, markWatched } = useLibrary();
  const index = channels.findIndex((channel) => channel.id === id);
  const channel = index === -1 ? null : channels[index];

  useEffect(() => {
    if (channel) markWatched(channel.id);
  }, [channel, markWatched]);

  const back = () => (router.canGoBack() ? router.back() : router.replace("/"));
  const go = (step: number) => {
    const next = channels[(index + step + channels.length) % channels.length];
    if (next) router.setParams({ id: next.id });
  };
  const favourite = channel ? favourites.has(channel.id) : false;

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}>
      <View className="min-h-[52px] flex-row items-center px-stack">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="رجوع إلى القنوات"
          onPress={back}
          className="h-[44px] w-[44px] items-center justify-center active:opacity-60"
        >
          <SymbolView {...symbolProps("chevron.right")} size={26} tintColor={c.primary} />
        </Pressable>
        <View className="flex-1" />
        {channel ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={favourite ? "إزالة من المفضلة" : "إضافة إلى المفضلة"}
            accessibilityState={{ selected: favourite }}
            onPress={() => toggleFavourite(channel.id)}
            className="h-[44px] w-[44px] items-center justify-center active:opacity-60"
          >
            <SymbolView {...symbolProps(favourite ? "star.fill" : "star")} size={24} tintColor={favourite ? c.primary : c.mutedForeground} />
          </Pressable>
        ) : null}
      </View>

      {channel ? (
        <View style={readable} className="flex-1">
          {StreamVideo ? (
            <StreamVideo key={channel.id} url={channel.url} title={channel.name} />
          ) : (
            <View style={{ aspectRatio: 16 / 9 }} className="items-center justify-center bg-card px-margin">
              <Text className="text-center text-[15px] text-muted-foreground">
                مشغّل الفيديو غير متوفر في هذه النسخة من التطبيق. ثبّت أحدث نسخة ثم افتحه من جديد.
              </Text>
            </View>
          )}
          <View className="gap-inline px-margin pt-inset">
            <View className="flex-row items-center gap-stack">
              <View className="h-[10px] w-[10px] rounded-full bg-destructive" />
              <Text className="text-[13px] text-muted-foreground">{channel.group}</Text>
            </View>
            <Text className="text-[28px] font-bold leading-[38px] text-foreground">{channel.name}</Text>
          </View>
          <View className="flex-1" />
          {channels.length > 1 ? (
            <View className="flex-row gap-item px-margin pb-inset">
              <Button variant="tinted" className="min-h-[52px] flex-1" onPress={() => go(-1)}>
                القناة السابقة
              </Button>
              <Button variant="tinted" className="min-h-[52px] flex-1" onPress={() => go(1)}>
                القناة التالية
              </Button>
            </View>
          ) : null}
        </View>
      ) : (
        <View className="flex-1 items-center justify-center gap-item px-margin">
          <Text className="text-center text-[17px] text-muted-foreground">
            {status === "boot" || status === "loading" ? "جارٍ جلب قنوات اشتراكك…" : "هذه القناة لم تعد في اشتراكك."}
          </Text>
          {status === "boot" || status === "loading" ? null : <Button onPress={back}>رجوع إلى القنوات</Button>}
        </View>
      )}
    </View>
  );
}
