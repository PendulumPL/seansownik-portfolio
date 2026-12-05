import { findDuplicate } from "./duplicates.mjs";
import { watchedTimestamp } from "./watchedOrder.mjs";

export function catalogTitle(item) {
  const legacy = /^tmdb-(movie|tv)-(\d+)$/.exec(String(item.id ?? ""));
  const type = legacy?.[1] ?? ({ Film: "movie", Serial: "tv" })[item.type];
  const id = Number(legacy?.[2] ?? item.tmdbId);
  return (type === "movie" || type === "tv") && Number.isSafeInteger(id) && id > 0 ? { type, id } : null;
}

export function recentWatchedMovies(items) {
  return items
    .filter((item) => item.status === "watched" && catalogTitle(item)?.type === "movie")
    .sort((a, b) => watchedTimestamp(b) - watchedTimestamp(a))
    .slice(0, 12);
}

export function genreIds(values) {
  return Array.isArray(values) ? [...new Set(values.filter((id) => Number.isSafeInteger(id) && id > 0))] : [];
}

export function recommendationSeeds(items) {
  const recent = recentWatchedMovies(items);
  const counts = new Map();
  for (const movie of recent) {
    for (const id of genreIds(movie.genreIds)) counts.set(id, (counts.get(id) || 0) + 1);
  }
  const affinity = (movie) => Math.max(0, ...genreIds(movie.genreIds).map((id) => counts.get(id)));
  const preferred = recent.filter((movie) => !Number(movie.rating) || Number(movie.rating) >= 7);
  return (preferred.length ? preferred : recent)
    .sort((a, b) => affinity(b) - affinity(a) || (Number(b.rating) || 0) - (Number(a.rating) || 0) || watchedTimestamp(b) - watchedTimestamp(a))
    .slice(0, 3);
}

export function combineRecommendations(groups, library, limit = 8) {
  const picks = [];
  const longest = Math.max(0, ...groups.map(({ titles }) => titles.length));
  for (let rank = 0; rank < longest && picks.length < limit; rank += 1) {
    for (const { seed, titles } of groups) {
      const item = titles[rank];
      if (!item || findDuplicate(library, item) || findDuplicate(picks, item)) continue;
      picks.push({ ...item, because: seed.title });
      if (picks.length === limit) break;
    }
  }
  return picks;
}

export function episodeDescriptions(episodes, fallback = []) {
  const englishByNumber = new Map(fallback.map((episode) => [episode.episode_number, episode.overview?.trim()]));
  return episodes.map(({ episode_number: number, name, overview }) => {
    const description = overview?.trim();
    const english = !description && englishByNumber.get(number);
    return { number, name, overview: description || english || "", english: Boolean(english) };
  });
}
