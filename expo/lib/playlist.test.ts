import { describe, expect, test } from "bun:test";

import {
  checkM3uForm,
  checkXtreamForm,
  LoadError,
  loadChannels,
  parseM3u,
  playableUrl,
  UNGROUPED,
  xtreamFromM3uLink,
} from "./playlist";

const list = `#EXTM3U
#EXTINF:-1 tvg-id="a" tvg-logo="http://img.example/a.png" group-title="رياضة, مباشر",قناة الرياضة 1
http://host.example:8080/user/pass/101
#EXTINF:-1,بدون مجموعة
#EXTGRP:أخبار
https://host.example/news.m3u8
#EXTINF:-1 group-title="x",رابط مرفوض
javascript:alert(1)
`;

describe("parseM3u", () => {
  test("reads name, group and logo, and keeps only web links", () => {
    const channels = parseM3u(list);
    expect(channels).toHaveLength(2);
    expect(channels[0]).toMatchObject({ name: "قناة الرياضة 1", group: "رياضة, مباشر", logo: "http://img.example/a.png" });
    expect(channels[1]).toMatchObject({ name: "بدون مجموعة", group: "أخبار", logo: null });
  });

  test("a channel without a group goes under the ungrouped name", () => {
    expect(parseM3u("#EXTINF:-1,قناة\nhttp://h.example/1.m3u8")[0].group).toBe(UNGROUPED);
  });
});

describe("subscription forms", () => {
  test("a server pasted with a path keeps only its address", () => {
    const result = checkXtreamForm(" host.example:8080/player_api.php ", " ahmed ", " 123 ");
    expect(result).toEqual({
      subscription: { kind: "xtream", server: "http://host.example:8080", username: "ahmed", password: "123" },
    });
  });

  test("missing details are refused beside their field", () => {
    expect(checkXtreamForm("host.example", "", "1")).toMatchObject({ field: "username" });
    expect(checkXtreamForm("host.example", "a", "")).toMatchObject({ field: "password" });
    expect(checkM3uForm("   ")).toMatchObject({ field: "url" });
    expect(checkM3uForm("javascript:alert(1)")).toMatchObject({ field: "url" });
  });

  test("a get.php list link is read as a server sign-in", () => {
    expect(xtreamFromM3uLink("http://h.example:80/get.php?username=u%401&password=p&type=m3u_plus")).toEqual({
      kind: "xtream",
      server: "http://h.example:80",
      username: "u@1",
      password: "p",
    });
  });
});

describe("loadChannels", () => {
  test("server sign-in builds each channel's link from the subscription", async () => {
    const channels = await loadChannels(
      { kind: "xtream", server: "http://h.example", username: "u", password: "p" },
      async (url) =>
        url.includes("get_live_categories")
          ? JSON.stringify([{ category_id: "7", category_name: "رياضة" }])
          : JSON.stringify([{ stream_id: 55, name: "beIN 1", category_id: "7", stream_icon: "" }]),
    );
    expect(channels).toEqual([
      { id: "x55", name: "beIN 1", group: "رياضة", logo: null, url: "http://h.example/live/u/p/55.m3u8" },
    ]);
  });

  test("a wrong sign-in is reported as refused, not as an empty list", async () => {
    const attempt = loadChannels({ kind: "xtream", server: "http://h.example", username: "u", password: "x" }, async () =>
      JSON.stringify({ user_info: { auth: 0 } }),
    );
    await expect(attempt).rejects.toMatchObject({ code: "refused" });
  });

  test("a single stream link becomes one channel", async () => {
    const url = "http://h.example/u/p/124262.m3u8";
    const channels = await loadChannels({ kind: "m3u", url }, async () => "#EXTM3U\n#EXT-X-TARGETDURATION:10\n#EXTINF:10,\nseg1.ts");
    expect(channels).toHaveLength(1);
    expect(channels[0].url).toBe(url);
  });

  test("a page that is not a list is refused as invalid", async () => {
    const attempt = loadChannels({ kind: "m3u", url: "http://h.example/x" }, async () => "<html>blocked</html>");
    await expect(attempt).rejects.toBeInstanceOf(LoadError);
    await expect(attempt).rejects.toMatchObject({ code: "invalid" });
  });
});

describe("playableUrl", () => {
  test("iPhone asks for the HLS form of a raw subscription link", () => {
    expect(playableUrl("http://h.example:8080/u/p/101", "ios")).toBe("http://h.example:8080/live/u/p/101.m3u8");
    expect(playableUrl("http://h.example/live/u/p/101.ts", "ios")).toBe("http://h.example/live/u/p/101.m3u8");
    expect(playableUrl("http://h.example:8080/u/p/101", "web")).toBe("http://h.example:8080/live/u/p/101.m3u8");
  });

  test("other links and other phones keep the link as it is", () => {
    expect(playableUrl("http://h.example/u/p/101", "android")).toBe("http://h.example/u/p/101");
    expect(playableUrl("https://h.example/news.m3u8", "ios")).toBe("https://h.example/news.m3u8");
  });
});
