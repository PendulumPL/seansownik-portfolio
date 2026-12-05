import AsyncStorage from "@react-native-async-storage/async-storage";
import { isAppLanguage } from "./localization.mjs";
import { findCompanion } from "./companions.mjs";
const { createLibraryStorage } = require("./library-storage");
const { createThemeStorage } = require("./themes");

const WELCOME_KEY = "seansownik-welcome-seen-v1";
const LANGUAGE_KEY = "seansownik-language-v1";
const COMPANION_KEY = "seansownik-companion-v1";
const PLATFORMS_KEY = "seansownik-platforms-v1";
const SETUP_NOTICE_KEY = "seansownik-platform-setup-notice-v1";
const TRANSLATION_ENABLED_KEY = "seansownik-english-description-translation-v1";
const THEME_NOTICE_KEY = "seansownik-cinema-themes-seen-v1";
const library = createLibraryStorage(AsyncStorage);
const themeStorage = createThemeStorage(AsyncStorage);

export async function loadAppData() {
  const [savedItems, welcomeSeen] = await Promise.all([
    library.load(),
    AsyncStorage.getItem(WELCOME_KEY)
  ]);

  return { items: savedItems, welcomeSeen: welcomeSeen === "1" };
}

export function saveItems(items) {
  return library.save(items);
}

export function flushItems() {
  return library.flush();
}

export async function loadPlatformSetup() {
  const [[, savedPlatforms], [, noticeSeen], [, translationEnabled]] = await AsyncStorage.multiGet([
    PLATFORMS_KEY, SETUP_NOTICE_KEY, TRANSLATION_ENABLED_KEY
  ]);
  let platforms = null;
  if (savedPlatforms) {
    try {
      const parsed = JSON.parse(savedPlatforms);
      if (Array.isArray(parsed)) platforms = parsed.filter((key) => typeof key === "string");
    } catch {
      // An unreadable preference can be selected again. Library storage is separate.
    }
  }
  const translationMode = translationEnabled === "mobile" ? "mobile" : translationEnabled === "1" ? "wifi" : null;
  return { platforms, noticeSeen: noticeSeen === "1", translationMode };
}

const welcomeSettings = () => [[WELCOME_KEY, "1"], [SETUP_NOTICE_KEY, "1"], [THEME_NOTICE_KEY, "1"]];

export async function savePlatformSetup(platforms, { finishWelcome = false } = {}) {
  const settings = finishWelcome ? welcomeSettings() : [];
  if (platforms !== null) settings.push([PLATFORMS_KEY, JSON.stringify(platforms)]);
  if (settings.length) await AsyncStorage.multiSet(settings);
}

export function saveDescriptionTranslation(mode, { finishWelcome = false } = {}) {
  const settings = finishWelcome ? welcomeSettings() : [];
  settings.push([TRANSLATION_ENABLED_KEY, mode === "mobile" ? "mobile" : mode === "wifi" ? "1" : "0"]);
  return AsyncStorage.multiSet(settings);
}

export function saveSetupNoticeSeen() {
  return AsyncStorage.setItem(SETUP_NOTICE_KEY, "1");
}

export function loadTheme() {
  return themeStorage.load();
}

export function saveTheme(key) {
  return themeStorage.save(key);
}

export async function loadThemeNoticeSeen() {
  return await AsyncStorage.getItem(THEME_NOTICE_KEY) === "1";
}

export function saveThemeNoticeSeen() {
  return AsyncStorage.setItem(THEME_NOTICE_KEY, "1");
}

export async function loadLanguage() {
  const language = await AsyncStorage.getItem(LANGUAGE_KEY);
  return isAppLanguage(language) ? language : null;
}

export async function saveLanguage(language) {
  if (!isAppLanguage(language)) throw new Error("Unknown language");
  await AsyncStorage.setItem(LANGUAGE_KEY, language);
}

export async function loadCompanion() {
  const id = await AsyncStorage.getItem(COMPANION_KEY);
  return findCompanion(id)?.id ?? null;
}

export async function saveCompanion(id) {
  if (id === null) return AsyncStorage.removeItem(COMPANION_KEY);
  if (!findCompanion(id)) throw new Error("Unknown companion");
  return AsyncStorage.setItem(COMPANION_KEY, id);
}
