export const addedTimestamp = (item) => item.createdAt ?? item.updatedAt ?? 0;

// Legacy entries may lack a viewing date. An edit to a rating or note is not a viewing event.
export const watchedTimestamp = (item) => item.watchedAt || addedTimestamp(item);

export function orderLibrary(items, status) {
  const timestamp = status === "watched" ? watchedTimestamp : addedTimestamp;
  return [...items].sort((a, b) => timestamp(b) - timestamp(a));
}

export function buildWatchedNumbers(items, platform = "Wszystkie") {
  const watched = items.filter((item) => item.status === "watched" && (platform === "Wszystkie" || item.platform === platform));

  return new Map(orderLibrary(watched, "watched").reverse().map((item, index) => [item.id, index + 1]));
}
