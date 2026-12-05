import test from "node:test";
import assert from "node:assert/strict";
import { mapPolishWatchProviders, mapSearchResults } from "../src/tmdbMapper.mjs";

test("dostępność wybiera Polskę i łączy darmowe oferty bez duplikatów", () => {
  const provider = (id, name, logo) => ({ provider_id: id, provider_name: name, logo_path: logo });
  const result = mapPolishWatchProviders({
    US: { flatrate: [provider(9, "Tylko w USA")] },
    PL: {
      link: "https://www.themoviedb.org/movie/123/watch?locale=PL",
      flatrate: [provider(8, "Netflix", "/netflix.jpg")],
      free: [provider(10, "Darmowa telewizja")],
      ads: [provider(10, "Darmowa telewizja"), provider(11, "Kanał reklamowy")],
      rent: [provider(12, "Wypożyczalnia")],
      buy: [provider(12, "Wypożyczalnia")]
    }
  });
  assert.deepEqual(result.subscription, [{ id: 8, name: "Netflix", logo: "https://image.tmdb.org/t/p/w45/netflix.jpg" }]);
  assert.deepEqual(result.free.map(({ id }) => id), [10, 11]);
  assert.deepEqual(result.rent.map(({ id }) => id), [12]);
  assert.deepEqual(result.buy.map(({ id }) => id), [12]);
  assert.equal(result.link, "https://www.themoviedb.org/movie/123/watch?locale=PL");
  assert.deepEqual(mapPolishWatchProviders(undefined), { link: null, subscription: [], free: [], rent: [], buy: [] });
  assert.equal(mapPolishWatchProviders({ PL: { link: "https://www.themoviedb.org.example.com/" } }).link, null);
});

test("mapuje filmy i seriale oraz pomija inne typy", () => {
  const result = mapSearchResults([
    { id: 1, media_type: "movie", title: "Film", release_date: "2025-01-02", poster_path: "/film.jpg" },
    { id: 2, media_type: "person", name: "Osoba" },
    { id: 3, media_type: "tv", name: "Serial", first_air_date: "2024-02-03", poster_path: null }
  ]);

  assert.equal(result.length, 2);
  assert.deepEqual(result.map((item) => item.type), ["Film", "Serial"]);
  assert.equal(result[0].year, "2025");
  assert.equal(result[1].poster, null);
});

test("ogranicza wynik do ośmiu pozycji", () => {
  const source = Array.from({ length: 12 }, (_, index) => ({
    id: index,
    media_type: "movie",
    title: `Film ${index}`
  }));
  assert.equal(mapSearchResults(source).length, 8);
});
