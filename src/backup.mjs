import { copyByLanguage } from "./localization.mjs";

const VALID_STATUSES = new Set(["watched", "watching", "watchlist"]);
const MAX_BACKUP_SIZE = 5 * 1024 * 1024;

const optionalString = (value, maxLength, invalidText) => {
  if (value == null) return value;
  if (typeof value !== "string") throw new Error(invalidText);
  return value.slice(0, maxLength);
};

const optionalTimestamp = (value, invalidDate) => {
  if (value == null) return value;
  if (!Number.isFinite(value) || value < 0) throw new Error(invalidDate);
  return value;
};

export function parseBackupText(text, errors = copyByLanguage.pl.backupErrors) {
  if (typeof text !== "string" || text.length === 0) throw new Error(errors.empty);
  if (text.length > MAX_BACKUP_SIZE) throw new Error(errors.tooLarge);

  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error(errors.invalidJson);
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed) || parsed.version !== 1 || !Array.isArray(parsed.items)) {
    throw new Error(errors.unsupported);
  }

  const ids = new Set();
  const items = parsed.items.map((item) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) throw new Error(errors.invalidItem);
    if ((typeof item.id !== "string" && typeof item.id !== "number") || String(item.id).length === 0) throw new Error(errors.missingId);
    if (ids.has(String(item.id))) throw new Error(errors.duplicateId);
    ids.add(String(item.id));
    if (typeof item.title !== "string" || item.title.trim().length === 0) throw new Error(errors.missingTitle);
    if (!VALID_STATUSES.has(item.status)) throw new Error(errors.invalidStatus);
    if (typeof item.platform !== "string" || item.platform.trim().length === 0) throw new Error(errors.missingPlatform);
    if (item.rating != null && (!Number.isFinite(item.rating) || item.rating < 0 || item.rating > 10)) throw new Error(errors.invalidRating);

    return {
      ...item,
      title: item.title.trim().slice(0, 200),
      platform: item.platform.trim().slice(0, 100),
      type: optionalString(item.type, 100, errors.invalidText),
      year: optionalString(item.year, 20, errors.invalidText),
      info: optionalString(item.info, 200, errors.invalidText),
      poster: optionalString(item.poster, 1000, errors.invalidText),
      note: optionalString(item.note, 5000, errors.invalidText),
      createdAt: optionalTimestamp(item.createdAt, errors.invalidDate),
      updatedAt: optionalTimestamp(item.updatedAt, errors.invalidDate),
      watchedAt: optionalTimestamp(item.watchedAt, errors.invalidDate),
      statusChangedAt: optionalTimestamp(item.statusChangedAt, errors.invalidDate)
    };
  });

  return { items, exportedAt: parsed.exportedAt || null };
}
