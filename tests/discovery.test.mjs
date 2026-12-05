import assert from "node:assert/strict";
import test from "node:test";
import { catalogTitle, combineRecommendations, episodeDescriptions, recommendationSeeds } from "../src/discovery.mjs";

const movie = (id, fields = {}) => ({ id: `tmdb-movie-${id}`, title: `Film ${id}`, type: "Film", status: "watched", rating: 8, watchedAt: id, ...fields });

test("catalog references work with legacy IDs and catalog metadata; manual entries stay manual", () => {
  assert.deepEqual(catalogTitle(movie(12)), { type: "movie", id: 12 });
  assert.deepEqual(catalogTitle({ id: "older", tmdbId: "34", type: "Serial" }), { type: "tv", id: 34 });
  assert.equal(catalogTitle({ id: "manual-34", type: "Film / serial" }), null);
  assert.equal(catalogTitle(movie(0)), null);
});

test("recommendation seeds are the three newest eligible entries; a seed keeps its title", () => {
  const library = [movie(1), movie(2), movie(3), movie(4), movie(5, { status: "watchlist" }), movie(6, { rating: 6.5 })];
  const before = JSON.stringify(library);
  const [first, second, third] = recommendationSeeds(library);
  assert.deepEqual([first, second, third], [library[3], library[2], library[1]]);
  const found = combineRecommendations([
    { seed: first, titles: [movie(2), movie(12), movie(13)] },
    { seed: second, titles: [movie(11), movie(12), movie(14)] }
  ], library);
  assert.deepEqual(found.map(({ title, because }) => [title, because]), [
    ["Film 11", "Film 3"], ["Film 12", "Film 4"], ["Film 13", "Film 4"], ["Film 14", "Film 3"]
  ]);
  assert.equal(JSON.stringify(library), before);
});

test("personal movie picks favour frequently watched genres, including unrated movies", () => {
  const frequent = [
    movie(1, { genreIds: [878, 878], rating: null }),
    movie(2, { genreIds: [878] }),
    movie(3, { genreIds: [878, 12] })
  ];
  const recent = [
    movie(10, { genreIds: [35], rating: 10 }),
    movie(11, { genreIds: [35], status: "watchlist" }),
    { ...movie(12, { genreIds: [35] }), id: "tmdb-tv-12", type: "Serial" }
  ];
  assert.deepEqual(recommendationSeeds([...frequent, ...recent]).map(({ id }) => id), [
    "tmdb-movie-3", "tmdb-movie-2", "tmdb-movie-1"
  ]);
});

test("episode descriptions keep the preferred language and fill missing translations by episode number", () => {
  assert.deepEqual(episodeDescriptions([
    { episode_number: 1, name: "Pilot", overview: " Opis po polsku. " },
    { episode_number: 2, name: "Powrót", overview: "" },
    { episode_number: 3, name: "Finał" }
  ], [
    { episode_number: 2, overview: " English plot. " },
    { episode_number: 1, overview: "Other plot." }
  ]), [
    { number: 1, name: "Pilot", overview: "Opis po polsku.", english: false },
    { number: 2, name: "Powrót", overview: "English plot.", english: true },
    { number: 3, name: "Finał", overview: "", english: false }
  ]);
});

test("TMDB requests fetch plot, similar titles, season episodes and recommendations with one data source", async (context) => {
  const previousToken = process.env.EXPO_PUBLIC_TMDB_TOKEN;
  process.env.EXPO_PUBLIC_TMDB_TOKEN = "test-token";
  context.after(() => {
    if (previousToken === undefined) delete process.env.EXPO_PUBLIC_TMDB_TOKEN;
    else process.env.EXPO_PUBLIC_TMDB_TOKEN = previousToken;
  });
  const request = context.mock.method(globalThis, "fetch", async (url) => {
    const { pathname, searchParams } = new URL(url);
    const english = searchParams.get("language") === "en-US";
    const title = { id: 42, title: "Film 42" };
    switch (pathname) {
      case "/3/movie/10":
        if (english) return Response.json({ overview: "English plot" });
        if (!searchParams.has("append_to_response")) return Response.json({ genres: [{ id: 878 }] });
        assert.equal(searchParams.get("append_to_response"), "similar,translations");
        return Response.json({ overview: "", similar: { results: [title, { id: 90, adult: true }] } });
      case "/3/movie/12":
      case "/3/movie/13":
        if (!searchParams.has("append_to_response")) return new Response("unavailable", { status: 503 });
        const englishPlot = { iso_639_1: "en", data: { overview: "English default plot" } };
        const translations = pathname.endsWith("/13")
          ? [englishPlot, { iso_639_1: "pl", data: { overview: "Polski opis z TMDB" } }]
          : [englishPlot];
        return Response.json({ overview: "English default plot", translations: { translations } });
      case "/3/tv/22/season/1":
        return Response.json({ episodes: [{ episode_number: 1, name: "Pilot", overview: english ? "English episode" : "" }] });
      case "/3/movie/10/recommendations":
        return Response.json({ results: [title, { id: 65, name: "Serial 65", media_type: "tv" }] });
      case "/3/trending/movie/day":
        return Response.json({ results: [
          { id: 10, title: "Film 10" },
          { id: 61, title: "Film 61", poster_path: "/poster.jpg" },
          { id: 62, title: "Film 62", adult: true }
        ] });
      default:
        return new Response("unavailable", { status: 503 });
    }
  });
  const { getTitleDetails, getSeasonEpisodes, getRecommendations, getPersonalMoviePicks, getStartMoviePicks } = await import("../src/tmdb.js");
  const options = { language: "pl-PL" };
  const details = await getTitleDetails({ type: "movie", id: 10 }, options);
  assert.equal(details.overview, "English plot");
  assert.equal(details.english, true);
  assert.deepEqual(details.similar.map((item) => item.id), ["tmdb-movie-42"]);
  assert.equal((await getSeasonEpisodes(22, 1, options))[0].overview, "English episode");
  assert.equal((await getRecommendations([movie(10), movie(11)], [], options))[0].because, "Film 10");
  await assert.rejects(getRecommendations([movie(11)], [], options), /unavailable/);
  assert.equal(request.mock.callCount(), 7);
  const picks = await getPersonalMoviePicks([movie(10)], [movie(10)], options);
  assert.deepEqual(picks.map(({ id, because }) => [id, because]), [["tmdb-movie-42", "Film 10"]]);
  assert.equal(request.mock.callCount(), 9);

  const day = "2026-11-29";
  const everyday = await getStartMoviePicks([movie(10)], day, options);
  assert.equal(everyday.personal, false);
  assert.deepEqual(everyday.titles.map((item) => item.id), ["tmdb-movie-61"]);
  assert.match(everyday.titles[0].poster, /\/poster\.jpg$/);
  assert.equal(request.mock.callCount(), 10);
  const sameDay = await getStartMoviePicks([], day, options);
  assert.equal(sameDay.titles.length, 2);
  assert.equal(request.mock.callCount(), 10);
  await getStartMoviePicks([], "2026-11-30", options);
  assert.equal(request.mock.callCount(), 11);

  const forYou = [10, 11, 12].map((id) => movie(id, { genreIds: [878] }));
  const tailored = await getStartMoviePicks(forYou, day, options);
  assert.equal(tailored.personal, true);
  assert.equal(tailored.titles[0].because, "Film 10");
  assert.equal(request.mock.callCount(), 14);
  assert.deepEqual(await getStartMoviePicks(forYou, day, options), tailored);
  assert.equal(request.mock.callCount(), 14);
  const defaultEnglish = await getTitleDetails({ type: "movie", id: 12 }, options);
  assert.equal(defaultEnglish.overview, "English default plot");
  assert.equal(defaultEnglish.english, true);
  const existingPolish = await getTitleDetails({ type: "movie", id: 13 }, options);
  assert.equal(existingPolish.overview, "Polski opis z TMDB");
  assert.equal(existingPolish.english, false);
});
