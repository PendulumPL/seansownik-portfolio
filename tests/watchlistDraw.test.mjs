import test from "node:test";
import assert from "node:assert/strict";
import { drawMovie, drawWithinTime, watchlistMovies } from "../src/watchlistDraw.mjs";

const movie = { id: "movie", status: "watchlist", type: "Film", platform: "Netflix" };
const manual = { id: "manual", status: "watchlist", type: "Film / serial", platform: "CDA" };

test("the draw uses unwatched movies and manual entries on the selected platform", () => {
  const items = [
    movie,
    manual,
    { ...movie, id: "series", type: "Serial" },
    { ...movie, id: "finished", status: "watched" },
    { ...movie, id: "started", status: "watching" }
  ];
  assert.deepEqual(watchlistMovies(items, "Wszystkie"), [movie, manual]);
  assert.deepEqual(watchlistMovies(items, "Netflix"), [movie]);
  assert.deepEqual(watchlistMovies(items, "Max"), []);
  assert.deepEqual(watchlistMovies(items, []), [movie, manual]);
  assert.deepEqual(watchlistMovies(items, ["CDA", "Max"]), [manual]);
  assert.deepEqual(watchlistMovies(items, ["Netflix", "CDA"]), [movie, manual]);
});

test("drawing again skips the current title and handles empty lists", () => {
  assert.equal(drawMovie([]), null);
  assert.equal(drawMovie([movie]), movie);
  assert.equal(drawMovie([movie, manual], movie.id), manual);
  assert.equal(drawMovie([movie], movie.id), null);
});

test("timed draw accepts an exact duration and leaves out longer or unknown titles", async () => {
  const long = { id: "long" };
  const minutes = new Map([[movie.id, 90], [long.id, 91], [manual.id, null]]);
  const candidates = [movie, long, manual];
  const readMinutes = async (item) => minutes.get(item.id);
  assert.deepEqual(await drawWithinTime(candidates, 90, readMinutes), { movie, minutes: 90, incomplete: false });
  assert.deepEqual(await drawWithinTime(candidates, 90, readMinutes, { previousId: movie.id }), { movie: null, minutes: null, incomplete: false });
  assert.deepEqual(await drawWithinTime(candidates, 89, readMinutes), { movie: null, minutes: null, incomplete: false });
});

test("timed draw reports failure and cancellation without returning unchecked movies", async () => {
  assert.deepEqual(await drawWithinTime([movie], 90, async () => { throw new Error("offline"); }), { movie: null, minutes: null, incomplete: true });
  const controller = new AbortController();
  const readMinutes = async () => { controller.abort(); return 82; };
  assert.deepEqual(await drawWithinTime([movie], 90, readMinutes, { signal: controller.signal }), { movie: null, minutes: null, incomplete: true });
});
