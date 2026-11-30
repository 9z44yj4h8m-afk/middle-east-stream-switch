import type { Movie } from "./movies";
export type MovieOverride = { title?: string; description?: string; youtubeId?: string; lang?: Movie["lang"]; hidden?: boolean };
export type MovieOverrides = Record<string, MovieOverride>;
export function mergeMovieOverrides(movies: Movie[], overrides: MovieOverrides = {}): Movie[] {
  return movies.filter((movie) => !overrides[movie.id]?.hidden).map((movie) => {
    const patch = overrides[movie.id];
    if (!patch) return movie;
    return { ...movie,
      ...(patch.title?.trim() ? { title: patch.title.trim().slice(0, 150) } : {}),
      ...(typeof patch.description === "string" ? { description: patch.description.slice(0, 400) } : {}),
      ...(patch.youtubeId && /^[\w-]{11}$/.test(patch.youtubeId) ? { youtubeId: patch.youtubeId } : {}),
      ...(patch.lang === "عربي" || patch.lang === "عالمي" ? { lang: patch.lang } : {}),
    };
  });
}