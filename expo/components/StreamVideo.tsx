import { useEvent } from "expo";
import { useEffect } from "react";
import { useVideoPlayer, VideoView } from "expo-video";
import { ActivityIndicator, Platform, View } from "react-native";

import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { playableUrl } from "@/lib/playlist";
import { useThemeColors } from "@/lib/theme";

// Imported only where the phone carries the video module (see app/player.tsx).
export function StreamVideo({ url, title }: { url: string; title: string }) {
  const c = useThemeColors();
  const uri = playableUrl(url, Platform.OS);
  const source = { uri, contentType: /\.m3u8(\?|$)/i.test(uri) ? ("hls" as const) : ("auto" as const), metadata: { title } };
  const player = useVideoPlayer(source, (p) => {
    p.play();
  });
  const { status } = useEvent(player, "statusChange", { status: player.status });

  // Quick view attaches the picture only once the view is on screen, so start again after it is.
  useEffect(() => {
    player.play();
  }, [player]);

  const retry = () => {
    player.replaceAsync(source).then(
      () => player.play(),
      () => undefined,
    );
  };

  return (
    <View style={{ aspectRatio: 16 / 9, width: "100%", backgroundColor: "#000000" }}>
      <VideoView
        player={player}
        style={{ flex: 1 }}
        contentFit="contain"
        nativeControls
        fullscreenOptions={{ enable: true }}
        allowsPictureInPicture
        startsPictureInPictureAutomatically
      />
      {status === "loading" ? (
        <View pointerEvents="none" className="absolute inset-0 items-center justify-center gap-stack">
          <ActivityIndicator color={c.primary} />
          <Text className="text-[13px] text-muted-foreground">جارٍ الاتصال بالقناة…</Text>
        </View>
      ) : null}
      {status === "error" ? (
        <View className="absolute inset-0 items-center justify-center gap-stack bg-background px-margin">
          <Text className="text-center text-[17px] font-semibold text-foreground">تعذّر تشغيل هذه القناة</Text>
          <Text className="text-center text-[13px] text-muted-foreground">
            قد يكون مزوّد الاشتراك أوقفها أو رفض الاتصال، أو أن صيغتها لا يدعمها هذا الجهاز.
          </Text>
          <Button variant="tinted" onPress={retry}>
            إعادة المحاولة
          </Button>
        </View>
      ) : null}
    </View>
  );
}
