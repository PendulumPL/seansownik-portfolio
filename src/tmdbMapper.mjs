import { genreIds } from "./discovery.mjs";

function audienceRating({ vote_average: average, vote_count: count }) {
  if (!Number.isFinite(average) || average < 0 || average > 10 || !Number.isSafeInteger(count) || count <= 0) return null;
  return { average, count };
}

export function mapCinemaPremieres(results, { first, last }, untitled) {
  const seen = new Set();
  return results
    .filter(({ id, adult, release_date: day }) => {
      if (adult === true || !Number.isSafeInteger(id) || id <= 0 || !/^\d{4}-\d{2}-\d{2}$/.test(day) ||
          day < first || day > last || seen.has(id)) return false;
      seen.add(id);
      return true;
    })
    .sort((a, b) => b.release_date.localeCompare(a.release_date))
    .map((result) => ({
      item: mapSearchResults([{ ...result, media_type: "movie" }], untitled)[0],
      day: result.release_date,
      rating: audienceRating(result)
    }));
}

export function mapSearchResults(results = [], untitled = "Bez tytułu", limit = 8) {
  return results
    .filter((item) => item.media_type === "movie" || item.media_type === "tv")
    .slice(0, limit)
    .map((item) => ({
      id: `tmdb-${item.media_type}-${item.id}`,
      tmdbId: item.id,
      title: item.title || item.name || untitled,
      type: item.media_type === "movie" ? "Film" : "Serial",
      year: (item.release_date || item.first_air_date || "").slice(0, 4),
      overview: item.overview || "",
      poster: item.poster_path ? `https://image.tmdb.org/t/p/w342${item.poster_path}` : null,
      genreIds: genreIds(item.genre_ids)
    }));
}
export function mapPolishWatchProviders(results) {
  const polish = results?.PL;
  const services = (entries) => [...new Map((entries ?? [])
    .filter((entry) => Number.isInteger(entry?.provider_id) && entry.provider_name?.trim())
    .map(({ provider_id: id, provider_name: name, logo_path: logo }) => [id, {
      id, name, logo: /^\/[a-zA-Z0-9._-]+$/.test(logo ?? "") ? `https://image.tmdb.org/t/p/w45${logo}` : null
    }])).values()];
  return {
    link: polish?.link?.startsWith("https://www.themoviedb.org/") ? polish.link : null,
    subscription: services(polish?.flatrate),
    free: services([...(polish?.free ?? []), ...(polish?.ads ?? [])]),
    rent: services(polish?.rent),
    buy: services(polish?.buy)
  };
}
