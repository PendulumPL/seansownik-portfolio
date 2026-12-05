function validDate(value) {
  return Number.isFinite(value) && value > 0 && value <= 8.64e15;
}

export function sectionTimestamp(item) {
  if (validDate(item.statusChangedAt)) return item.statusChangedAt;
  if (item.status === "watched" && validDate(item.watchedAt)) return item.watchedAt;
  return undefined;
}

export function nextSectionTimestamp(existing, status, now) {
  return existing?.status === status ? sectionTimestamp(existing) : now;
}

export function galleryDate(item) {
  const timestamp = sectionTimestamp(item);
  if (timestamp) return { timestamp, label: "inSectionSince" };
  if (validDate(item.createdAt)) return { timestamp: item.createdAt, label: "addedToListOn" };
  return null;
}
