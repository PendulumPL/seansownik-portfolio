const TOKEN = process.env.EXPO_PUBLIC_TMDB_TOKEN || "";
const API = "https://api.themoviedb.org/3";

import { mapCinemaPremieres, mapPolishWatchProviders, mapSearchResults } from "./tmdbMapper.mjs";
import { premiereWindow } from "./cinemaDates.mjs";
import { catalogTitle, combineRecommendations, episodeDescriptions, genreIds, recentWatchedMovies, recommendationSeeds } from "./discovery.mjs";
import { findDuplicate } from "./duplicates.mjs";

async function fetchTmdb(path, options, query = "") {
  if (!TOKEN) throw new Error("TMDB unavailable");
  const language = encodeURIComponent(options.language || "pl-PL");
  const response = await fetch(`${API}${path}?language=${language}${query}`, {
    headers: { Authorization: `Bearer ${TOKEN}`, accept: "application/json" },
    signal: options.signal
  });
  if (!response.ok) throw new Error(`TMDB HTTP ${response.status}`);
  return response.json();
}

export async function searchTitles(query, options = {}) {
  if (!TOKEN || !query.trim()) return [];
  const json = await fetchTmdb("/search/multi", options, `&query=${encodeURIComponent(query)}&include_adult=false`);
  return mapSearchResults(json.results, options.untitled);
}

export async function getWatchProviders({ type, id }, signal) {
  const data = await fetchTmdb(`/${type}/${id}/watch/providers`, { signal });
  return mapPolishWatchProviders(data.results);
}

const premieresByLanguage = new Map();

export async function getCinemaPremieres(day, options) {
  const cached = premieresByLanguage.get(options.language);
  if (cached?.day === day) return cached.movies;
  const window = premiereWindow(day);
  const query = `&region=PL&with_release_type=3&release_date.gte=${window.first}&release_date.lte=${window.last}&sort_by=release_date.desc&include_adult=false`;
  const firstPage = await fetchTmdb("/discover/movie", options, query);
  const secondPage = firstPage.total_pages > 1
    ? await fetchTmdb("/discover/movie", options, `${query}&page=2`)
    : null;
  const movies = mapCinemaPremieres([...firstPage.results, ...(secondPage?.results ?? [])], window, options.untitled);
  if (!options.signal?.aborted) premieresByLanguage.set(options.language, { day, movies });
  return movies;
}

function mapCatalogTitles(results, type, untitled, limit) {
  const suitable = (results ?? []).filter((item) => item.adult !== true && Number.isSafeInteger(item.id) && item.id > 0);
  return mapSearchResults(suitable.map((item) => ({ ...item, media_type: item.media_type ?? type })), untitled, limit);
}

export async function getTitleDetails({ type, id }, options) {
  const path = `/${type}/${id}`;
  const json = await fetchTmdb(path, options, "&append_to_response=similar,translations");
  let overview = json.overview?.trim() || "";
  let english = false;
  if (options.language === "pl-PL") {
    const translations = json.translations?.translations ?? [];
    const polish = translations.find((entry) => entry.iso_639_1 === "pl" && entry.data?.overview?.trim());
    const englishOverviews = translations.filter((entry) => entry.iso_639_1 === "en")
      .map((entry) => entry.data?.overview?.trim()).filter(Boolean);
    if (polish) {
      overview = polish.data.overview.trim();
    } else if (overview) {
      english = englishOverviews.includes(overview);
    } else {
      const fallback = englishOverviews.length ? null : await fetchTmdb(path, { ...options, language: "en-US" }).catch(() => null);
      overview = englishOverviews[0] || fallback?.overview?.trim() || "";
      english = Boolean(overview);
    }
  }
  const seasons = (json.seasons ?? [])
    .filter((season) => Number.isInteger(season.season_number) && season.season_number >= 0 && season.episode_count > 0)
    .map((season) => season.season_number)
    .sort((a, b) => (a || Infinity) - (b || Infinity));
  return { overview, english, seasons, runtime: type === "movie" && Number.isInteger(json.runtime) && json.runtime > 0 ? json.runtime : null, similar: mapCatalogTitles(json.similar?.results, type, options.untitled, 12).filter((item) => item.tmdbId !== id).slice(0, 6) };
}

export async function getMovieRuntime(id, signal) {
  const { runtime } = await fetchTmdb(`/movie/${id}`, { language: "en-US", signal });
  return Number.isInteger(runtime) && runtime > 0 ? runtime : null;
}

export async function getSeasonEpisodes(id, season, options) {
  const path = `/tv/${id}/season/${season}`;
  const json = await fetchTmdb(path, options);
  const episodes = json.episodes ?? [];
  const fallback = options.language === "pl-PL" && episodes.some((episode) => !episode.overview?.trim())
    ? await fetchTmdb(path, { ...options, language: "en-US" }).catch(() => null)
    : null;
  return episodeDescriptions(episodes, fallback?.episodes);
}

export async function getRecommendations(seeds, library, options) {
  const results = await Promise.allSettled(seeds.map(async (seed) => {
    const { type, id } = catalogTitle(seed);
    const json = await fetchTmdb(`/${type}/${id}/recommendations`, options);
    const titles = mapCatalogTitles(json.results, type, options.untitled, 20);
    return { seed, titles: options.moviesOnly ? titles.filter((item) => item.type === "Film") : titles };
  }));
  const groups = results.flatMap((result) => result.status === "fulfilled" ? [result.value] : []);
  if (seeds.length && !groups.length) throw new Error("TMDB recommendations unavailable");
  return combineRecommendations(groups, library);
}

export async function getPersonalMoviePicks(history, library, options) {
  const enriched = await Promise.all(history.map(async (movie) => {
    if (genreIds(movie.genreIds).length) return movie;
    const { id } = catalogTitle(movie);
    const data = await fetchTmdb(`/movie/${id}`, options).catch(() => null);
    return { ...movie, genreIds: genreIds(data?.genres?.map((genre) => genre.id)) };
  }));
  if (options.signal?.aborted) return [];
  return getRecommendations(recommendationSeeds(enriched), library, { ...options, moviesOnly: true });
}

const trendingByLanguage = new Map();
const personalByLibrary = new WeakMap();

export async function getStartMoviePicks(library, day, options) {
  const { language, signal, untitled } = options;
  const history = recentWatchedMovies(library);
  if (history.length >= 3) {
    const cached = personalByLibrary.get(library);
    const titles = cached?.day === day && cached.language === language
      ? cached.titles
      : await getPersonalMoviePicks(history, library, options).catch((error) => {
        if (signal?.aborted) throw error;
        return [];
      });
    if (titles.length) {
      if (!signal?.aborted) personalByLibrary.set(library, { day, language, titles });
      return { personal: true, titles };
    }
  }

  let cached = trendingByLanguage.get(language);
  if (cached?.day !== day) {
    const json = await fetchTmdb("/trending/movie/day", options);
    cached = { day, titles: mapCatalogTitles(json.results, "movie", untitled, 20) };
    if (!signal?.aborted) trendingByLanguage.set(language, cached);
  }
  return { personal: false, titles: cached.titles.filter((title) => !findDuplicate(library, title)) };
}

export const hasTmdbToken = Boolean(TOKEN);
