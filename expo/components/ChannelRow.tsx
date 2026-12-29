import { Image } from "expo-image";
import { SymbolView } from "expo-symbols";
import { memo } from "react";
import { Pressable, View } from "react-native";

import { Text } from "@/components/ui/Text";
import type { Channel } from "@/lib/playlist";
import { useLogoSource } from "@/lib/relay";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

export const CHANNEL_ROW_HEIGHT = 64;

interface ChannelRowProps {
  channel: Channel;
  favourite: boolean;
  onPlay: (id: string) => void;
  onToggleFavourite: (id: string) => void;
}

export const ChannelRow = memo(function ChannelRow({ channel, favourite, onPlay, onToggleFavourite }: ChannelRowProps) {
  const c = useThemeColors();
  const logo = useLogoSource(channel.logo);
  return (
    <View style={{ height: CHANNEL_ROW_HEIGHT }} className="flex-row items-center px-margin">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`تشغيل ${channel.name}`}
        onPress={() => onPlay(channel.id)}
        className="h-full flex-1 flex-row items-center gap-item active:opacity-60"
      >
        <View className="h-[44px] w-[44px] items-center justify-center overflow-hidden rounded-control bg-secondary">
          {logo ? (
            <Image source={{ uri: logo }} style={{ width: 44, height: 44 }} contentFit="contain" transition={200} />
          ) : (
            <SymbolView {...symbolProps("tv")} size={22} tintColor={c.mutedForeground} />
          )}
        </View>
        <View className="flex-1">
          <Text numberOfLines={1} className="text-[17px] text-foreground">
            {channel.name}
          </Text>
          <Text numberOfLines={1} className="text-[13px] text-muted-foreground">
            {channel.group}
          </Text>
        </View>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={favourite ? `إزالة ${channel.name} من المفضلة` : `إضافة ${channel.name} إلى المفضلة`}
        accessibilityState={{ selected: favourite }}
        onPress={() => onToggleFavourite(channel.id)}
        className="h-[44px] w-[44px] items-center justify-center active:opacity-60"
      >
        <SymbolView {...symbolProps(favourite ? "star.fill" : "star")} size={22} tintColor={favourite ? c.primary : c.mutedForeground} />
      </Pressable>
    </View>
  );
});
