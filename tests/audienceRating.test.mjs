import test from "node:test";
import assert from "node:assert/strict";
import { mapCinemaPremieres } from "../src/tmdbMapper.mjs";

const movie = { id: 42, title: "Przepis na święta", release_date: "2026-11-06", vote_average: 7.2, vote_count: 1100 };
const window = { first: "2026-10-28", last: "2026-11-10" };

test("maps rating, poster and Polish release day with a stable TMDB title ID", () => {
  const [release] = mapCinemaPremieres([{ ...movie, poster_path: "/poster.jpg" }], window);
  assert.deepEqual(release.rating, { average: 7.2, count: 1100 });
  assert.equal(release.day, movie.release_date);
  assert.equal(release.item.id, "tmdb-movie-42");
  assert.match(release.item.poster, /\/poster\.jpg$/);
});

test("sorts recent releases, skips ineligible entries and hides scores without votes", () => {
  const result = mapCinemaPremieres([
    movie, movie, { ...movie, id: 43, release_date: "2026-11-10", vote_count: 0 },
    { ...movie, id: 44, release_date: "2026-11-11" },
    { ...movie, id: 45, release_date: "2026-10-27" },
    { ...movie, id: 46, adult: true }
  ], window);
  assert.deepEqual(result.map(({ item }) => item.tmdbId), [43, 42]);
  assert.equal(result[0].rating, null);
});
