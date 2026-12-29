import { useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useCallback, useMemo, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, RefreshControl, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ChannelRow, CHANNEL_ROW_HEIGHT } from "@/components/ChannelRow";
import { HeaderActions } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { readable } from "@/lib/layout";
import { useLibrary } from "@/lib/library";
import { type Channel, groupsOf, loadErrorText } from "@/lib/playlist";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

const ALL = "\u0000all";
const FAVOURITES = "\u0000fav";

function Skeleton() {
  return (
    <View className="px-margin pt-inset">
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <View key={i} style={{ height: CHANNEL_ROW_HEIGHT }} className="flex-row items-center gap-item">
          <View className="h-[44px] w-[44px] rounded-control bg-muted" />
          <View className="flex-1 gap-stack">
            <View className="h-[14px] w-2/3 rounded-control bg-muted" />
            <View className="h-[10px] w-1/3 rounded-control bg-muted" />
          </View>
        </View>
      ))}
    </View>
  );
}

function Notice({ title, body, children }: { title: string; body: string; children: React.ReactNode }) {
  return (
    <View style={readable} className="flex-1 justify-center gap-item px-margin">
      <Text className="text-[28px] font-bold leading-[36px] text-primary">{title}</Text>
      <Text className="text-[17px] leading-[26px] text-muted-foreground">{body}</Text>
      <View className="mt-item gap-item">{children}</View>
    </View>
  );
}

export default function ChannelsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const c = useThemeColors();
  const { status, error, channels, favourites, lastId, reload, toggleFavourite } = useLibrary();
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState(ALL);
  const [refreshing, setRefreshing] = useState(false);

  const groups = useMemo(() => [ALL, FAVOURITES, ...groupsOf(channels)], [channels]);
  const shown = useMemo(() => {
    const text = query.trim().toLowerCase();
    return channels.filter(
      (channel) =>
        (group === ALL || (group === FAVOURITES ? favourites.has(channel.id) : channel.group === group)) &&
        (!text || channel.name.toLowerCase().includes(text)),
    );
  }, [channels, favourites, group, query]);
  const last = useMemo(() => channels.find((channel) => channel.id === lastId), [channels, lastId]);

  const play = useCallback((id: string) => router.push({ pathname: "/player", params: { id } }), [router]);
  const renderItem = useCallback(
    ({ item }: { item: Channel }) => (
      <ChannelRow channel={item} favourite={favourites.has(item.id)} onPlay={play} onToggleFavourite={toggleFavourite} />
    ),
    [favourites, play, toggleFavourite],
  );
  const refresh = useCallback(async () => {
    setRefreshing(true);
    await reload();
    setRefreshing(false);
  }, [reload]);

  const actions = <HeaderActions tint={c.primary} actions={[{ icon: "gearshape", label: "الاشتراك", onPress: () => router.push("/subscription") }]} />;

  if (status === "boot" || status === "loading") {
    return (
      <View className="flex-1 bg-background">
        {actions}
        <Skeleton />
        {status === "loading" ? (
          <Text className="px-margin pt-item text-[13px] text-muted-foreground">جارٍ جلب قنوات اشتراكك…</Text>
        ) : null}
      </View>
    );
  }

  if (status === "empty") {
    return (
      <View className="flex-1 bg-background" style={{ paddingBottom: insets.bottom }}>
        <Notice title="مشغّل المغني" body="أضف اشتراكك برابط القائمة أو ببيانات السيرفر، وستظهر قنواتك هنا جاهزة للتشغيل.">
          <Button className="min-h-[52px]" onPress={() => router.push("/subscription")}>
            إضافة اشتراك
          </Button>
        </Notice>
      </View>
    );
  }

  if (status === "error") {
    return (
      <View className="flex-1 bg-background" style={{ paddingBottom: insets.bottom }}>
        {actions}
        <Notice title="لم تصل القنوات" body={loadErrorText[error ?? "network"]}>
          <Button className="min-h-[52px]" onPress={reload}>
            إعادة المحاولة
          </Button>
          <Button variant="tinted" onPress={() => router.push("/subscription")}>
            تعديل الاشتراك
          </Button>
        </Notice>
      </View>
    );
  }

  const header = (
    <View className="gap-item pb-stack pt-stack">
      {last ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`تابع مشاهدة ${last.name}`}
          onPress={() => play(last.id)}
          className="mx-margin flex-row items-center gap-item rounded-card border-hairline border-primary bg-card p-inset active:opacity-80"
        >
          <View className="h-[10px] w-[10px] rounded-full bg-destructive" />
          <View className="flex-1">
            <Text className="text-[13px] text-primary">تابع المشاهدة</Text>
            <Text className="text-[22px] font-bold leading-[30px] text-foreground">{last.name}</Text>
          </View>
          <SymbolView {...symbolProps("play.fill")} size={28} tintColor={c.primary} />
        </Pressable>
      ) : null}
      <View className="px-margin">
        <Input
          value={query}
          onChangeText={setQuery}
          placeholder="ابحث باسم القناة"
          accessibilityLabel="بحث في القنوات"
          autoCorrect={false}
          returnKeyType="search"
          clearButtonMode="while-editing"
          className="text-right"
        />
      </View>
      <FlatList
        horizontal
        data={groups}
        keyExtractor={(item) => item}
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}
        renderItem={({ item }) => {
          const selected = item === group;
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => setGroup(item)}
              className={cn(
                "min-h-[44px] items-center justify-center rounded-control px-4",
                selected ? "bg-primary" : "bg-secondary active:opacity-70",
              )}
            >
              <Text className={cn("text-[15px]", selected ? "font-semibold text-primary-foreground" : "text-foreground")}>
                {item === ALL ? `الكل ${channels.length}` : item === FAVOURITES ? "المفضلة" : item}
              </Text>
            </Pressable>
          );
        }}
      />
    </View>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} className="bg-background">
      {actions}
      <FlatList
        data={shown}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        getItemLayout={(_, index) => ({ length: CHANNEL_ROW_HEIGHT, offset: CHANNEL_ROW_HEIGHT * index, index })}
        ListHeaderComponent={header}
        ListEmptyComponent={
          <Text className="px-margin pt-group text-center text-[15px] text-muted-foreground">
            {group === FAVOURITES && !query ? "اضغط النجمة بجانب أي قناة لتظهر هنا." : "لا توجد قناة بهذا الاسم."}
          </Text>
        }
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        initialNumToRender={14}
        windowSize={9}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={c.primary} />}
        contentContainerStyle={{ ...readable, paddingBottom: insets.bottom + 20 }}
      />
    </KeyboardAvoidingView>
  );
}
