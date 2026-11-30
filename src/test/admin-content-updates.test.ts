import { describe, expect, it } from "vitest";
import { QueryClient } from "@tanstack/react-query";
import { mergeMovieOverrides } from "@/lib/movie-overrides";
import { refreshSiteContent } from "@/lib/content-updates";
import { mergeChannels, applyMovieConfig, type SiteConfig } from "@/lib/site-config";
import { movies } from "@/lib/movies";
import { channels } from "@/lib/channels";

describe("comprehensive admin content", () => {
  it("applies saved film edits to the public catalog", () => {
    const movie = movies[0];
    if (!movie) throw new Error("Missing movie fixture");
    const changed = mergeMovieOverrides([movie], { [movie.id]: { title: "فيلم المالك", description: "الوصف الجديد", lang: "عالمي", youtubeId: "abcdefghijk" } });
    expect(changed[0]).toMatchObject({ title: "فيلم المالك", description: "الوصف الجديد", lang: "عالمي", youtubeId: "abcdefghijk" });
  });
  it("hides a saved film without deleting other films", () => {
    const movie = movies[0];
    if (!movie) throw new Error("Missing fixture");
    expect(mergeMovieOverrides(movies, { [movie.id]: { hidden: true } }).some((m) => m.id === movie.id)).toBe(false);
    expect(mergeMovieOverrides(movies, { [movie.id]: { hidden: true } })).toHaveLength(movies.length - 1);
  });
  it("hides custom movies in IPTV as well as the movie page", () => {
    const config = { customMovies: [{ id: "one", youtube_id: "abcdefghijk", title: "فيلم", description: "" }], movieOverrides: { "custom-one": { hidden: true } } } as unknown as SiteConfig;
    expect(applyMovieConfig([], config)).toEqual([]);
  });
  it("changes original channel playback rather than following its old live channel", () => {
    const original = channels.find((c) => c.youtubeChannelId);
    if (!original) throw new Error("Missing live fixture");
    const config = { customChannels: [], overrides: [{ channel_id: original.id, hidden: false, category: null, name: "قناة معدّلة", stream_url: "https://example.com/live.m3u8", logo: "https://example.com/logo.png", description: "وصف جديد" }] } as unknown as SiteConfig;
    const changed = mergeChannels(config).find((c) => c.id === original.id);
    expect(changed).toMatchObject({ name: "قناة معدّلة", streamUrl: "https://example.com/live.m3u8", thumbnail: "https://example.com/logo.png", description: "وصف جديد" });
    expect(changed?.youtubeChannelId).toBeUndefined();
    expect(changed?.youtubeId).toBeUndefined();
  });
  it("invalidates channels, films, schedules and branding after an edit", async () => {
    const client = new QueryClient();
    for (const key of ["site-config", "hidden-movies", "almoghani-platform", "site-shell-mode", "channel-schedules"]) client.setQueryData([key], { saved: true });
    await refreshSiteContent(client);
    for (const key of ["site-config", "hidden-movies", "almoghani-platform", "site-shell-mode", "channel-schedules"]) expect(client.getQueryState([key])?.isInvalidated).toBe(true);
  });
});