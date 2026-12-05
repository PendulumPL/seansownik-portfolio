export function watchlistMovies(items, platform) {
  const selected = Array.isArray(platform) ? platform : platform === "Wszystkie" ? [] : [platform];
  const options = new Set(selected);
  // Older manual entries can have a combined movie / TV type.
  return items.filter((item) =>
    item.status === "watchlist" && item.type !== "Serial" &&
    (options.size === 0 || options.has(item.platform))
  );
}

export function drawMovie(candidates, previousId) {
  const pool = candidates.filter((item) => item.id !== previousId);
  return pool[Math.floor(Math.random() * pool.length)] ?? null;
}

export async function drawWithinTime(candidates, maxMinutes, readMinutes, { previousId, signal } = {}) {
  const pool = candidates.filter((item) => item.id !== previousId);
  for (let index = pool.length - 1; index > 0; index -= 1) {
    const random = Math.floor(Math.random() * (index + 1));
    [pool[index], pool[random]] = [pool[random], pool[index]];
  }
  let incomplete = false;
  for (let index = 0; index < pool.length && !signal?.aborted; index += 4) {
    const batch = await Promise.all(pool.slice(index, index + 4).map(async (movie) => {
      try {
        return { movie, minutes: await readMinutes(movie, signal) };
      } catch {
        incomplete = true;
        return null;
      }
    }));
    if (signal?.aborted) break;
    const result = batch.find((entry) => entry && Number.isInteger(entry.minutes) && entry.minutes > 0 && entry.minutes <= maxMinutes);
    if (result) return { ...result, incomplete };
  }
  return { movie: null, minutes: null, incomplete: incomplete || Boolean(signal?.aborted) };
}
