import { NativeModules } from "react-native";

const translator = NativeModules.DescriptionTranslation;
export const supportsDescriptionTranslation = Boolean(translator);
const catalogTranslationOrigin = process.env.EXPO_PUBLIC_CATALOG_TRANSLATION_ORIGIN?.replace(/\/$/, "");
export const supportsCatalogTranslation = Boolean(catalogTranslationOrigin?.startsWith("https://"));
const cache = new Map();
const catalogCache = new Map();

export function prepareDescriptionPack(mode) {
  return translator.prepare(mode === "mobile");
}

export function cancelDescriptionPack() {
  return translator.cancel();
}

export async function translateDescription(text) {
  if (cache.has(text)) return cache.get(text);
  const translation = await translator.translate(text);
  if (translation) {
    if (cache.size >= 100) cache.delete(cache.keys().next().value);
    cache.set(text, translation);
  }
  return translation;
}

export async function translateCatalogDescription(path, signal) {
  if (catalogCache.has(path)) return catalogCache.get(path);
  const response = await fetch(`${catalogTranslationOrigin}/api/catalog-translation/${path}`, { signal });
  if (!response.ok) throw new Error("Catalog translation unavailable");
  const { text, source } = await response.json();
  if (typeof text !== "string" || !text.trim() || !["deepl", "tmdb"].includes(source)) {
    throw new Error("No translated catalog description");
  }
  const translated = { text, source };
  if (catalogCache.size >= 100) catalogCache.delete(catalogCache.keys().next().value);
  catalogCache.set(path, translated);
  return translated;
}
