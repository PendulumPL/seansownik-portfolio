import React, { useEffect, useMemo, useRef, useState } from "react";
import { Alert, AppState, BackHandler, Clipboard, FlatList, I18nManager, Keyboard, KeyboardAvoidingView, Linking, Modal, Platform, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from "react-native";
import { SafeAreaProvider, initialWindowMetrics } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { LinearGradient } from "expo-linear-gradient";
import StartCurtain from "./src/StartCurtain";
import StartRecommendations from "./src/StartRecommendations";
import { useFonts } from "expo-font";
import { BarlowCondensed_700Bold } from "@expo-google-fonts/barlow-condensed/700Bold";
import { SourceSans3_400Regular } from "@expo-google-fonts/source-sans-3/400Regular";
import { SourceSans3_600SemiBold } from "@expo-google-fonts/source-sans-3/600SemiBold";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system";
import * as Sharing from "expo-sharing";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "react-native";
import { hasTmdbToken, searchTitles } from "./src/tmdb";
import { loadAppData, saveItems, flushItems, loadPlatformSetup, savePlatformSetup, saveSetupNoticeSeen, saveDescriptionTranslation, loadLanguage, saveLanguage, loadCompanion, saveCompanion, loadTheme, saveTheme, loadThemeNoticeSeen, saveThemeNoticeSeen } from "./src/storage";
import { copyByLanguage, getDefaultLanguage } from "./src/localization.mjs";
import { balconyCompanion, companions, companionLevelLines, findCompanion } from "./src/companions.mjs";
import { cinemaProgress } from "./src/cinemaProgress.mjs";
import CinemaProgress from "./src/CinemaProgress";
import { buildWatchedNumbers, orderLibrary } from "./src/watchedOrder.mjs";
import { nextSectionTimestamp } from "./src/sectionDate.mjs";
import { drawMovie, watchlistMovies } from "./src/watchlistDraw.mjs";
import { parseBackupText } from "./src/backup.mjs";
import { findDuplicate } from "./src/duplicates.mjs";
import { GalleryTile } from "./src/CinemaGallery";
import CinemaNow from "./src/CinemaNow";
import { DiscoveryOverlay, SlidingTicket } from "./src/CinemaMotion";
import { MotionPressable as Pressable, MotionProvider, MotionView, useReducedMotion } from "./src/uiMotion";
import { CinemaSafeArea, CinemaThemeContext, cinemaStyles, useCinema } from "./src/cinemaStyle";
import ThemePicker from "./src/ThemePicker";
import TicketComposer from "./src/TicketComposer";
import { AboutScreen, WelcomeScreen } from "./src/Welcome";
import { AvatarSetup, PlatformSetup, SetupNotice, TranslationSetup } from "./src/SetupScreens";
import { allPlatforms, defaultPlatforms, otherPlatform, platformLabel, platformLogos, platformNames } from "./src/platformCatalog";
import { cancelDescriptionPack, prepareDescriptionPack, supportsDescriptionTranslation } from "./src/descriptionTranslation";
import appConfig from "./app.json";

const { DEFAULT_THEME, themes } = require("./src/themes");

const privacyPolicyUrl = "https://pendulumpl.github.io/seansownik-portfolio/privacy.html";
const feedbackEmail = "przywrocwspomnienia@gmail.com";

const statuses = [
  { key: "watched", icon: "checkmark-circle" },
  { key: "watching", icon: "play-circle" },
  { key: "watchlist", icon: "bookmark" }
];
const galleryStatuses = ["all", "watchlist", "watching", "watched"];
const mainTabs = [
  { key: "home", icon: "home-outline", label: "homeTab" },
  { key: "list", icon: "bookmark-outline", label: "listTab" },
  { key: "cinema", icon: "ticket-outline", label: "cinemaTab" }
];
const initials = (text = "?") => text.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
const ratingText = (value, separator) => Number(value).toFixed(1).replace(/\.0$/, "").replace(".", separator);
const localizedLabel = (labels, value) => Object.prototype.hasOwnProperty.call(labels, value) ? labels[value] : value;
const defaultLanguage = getDefaultLanguage(I18nManager.getConstants().localeIdentifier);
const companionAtlas = require("./assets/companions.png");

function CompanionAvatar({ companion, size, frame }) {
  const cinema = useCinema();
  const companionStyles = getCompanionStyles(cinema);
  const tile = companions.indexOf(companion);
  // The atlas has five columns and two rows. Each tile is 25% taller than it is wide.
  const tileHeight = size * 1.25;
  return (
    <View pointerEvents="none" style={[companionStyles.avatar, { width: size, height: size, borderRadius: size / 2 }]}>
      {tile < 0 ? <Text accessible={false} allowFontScaling={false} style={{ fontSize: size * 0.68 }}>🦝</Text> : <Image
        source={companionAtlas}
        accessible={false}
        fadeDuration={0}
        resizeMode="stretch"
        style={{ position: "absolute", width: size * 5, height: tileHeight * 2, left: -(tile % 5) * size, top: -Math.floor(tile / 5) * tileHeight - (tileHeight - size) / 2 }}
      />}
      {frame && <View style={[StyleSheet.absoluteFillObject, { borderWidth: 2, borderRadius: size / 2, borderColor: frame }]} />}
    </View>
  );
}

function Brand({ name, small = false }) {
  const cinema = useCinema();
  const styles = getStyles(cinema);
  const logo = platformLogos.get(name);
  const size = small ? 28 : 32;
  return <View style={[styles.brand, { width: size, height: size, borderRadius: small ? 8 : 10, backgroundColor: cinema.background }]}>
    {logo ? <Image source={logo} fadeDuration={0} style={styles.brandImage} /> :
      <Ionicons name={name === "Kino" ? "ticket-outline" : "grid-outline"} size={15} color={cinema.accent} />}
  </View>;
}

function Rating({ value, onChange, copy }) {
  const cinema = useCinema();
  const styles = getStyles(cinema);
  return <View style={styles.rating}>
    <View style={styles.stars}>{Array.from({ length: 10 }, (_, index) => {
      const star = index + 1;
      return <View key={star} style={styles.star}>
        <Text style={styles.starEmpty}>☆</Text>
        {value >= star && <Text style={styles.starFull}>★</Text>}
        {value === star - 0.5 && <View style={styles.starHalf}><Text style={styles.starFull}>★</Text></View>}
        <Pressable style={styles.starLeft} onPress={() => onChange(star - 0.5)} />
        <Pressable style={styles.starRight} onPress={() => onChange(star)} />
      </View>;
    })}</View>
    <View style={styles.ratingFooter}><Text style={styles.ratingValue}>{value ? ratingText(value, copy.decimalSeparator) + " / 10" : copy.noRating}</Text>{value > 0 && <Pressable onPress={() => onChange(0)}><Text style={styles.ratingClear}>{copy.clear}</Text></Pressable>}</View>
  </View>;
}

export default function App() {
  useFonts({ BarlowCondensed_700Bold, SourceSans3_400Regular, SourceSans3_600SemiBold });
  const [themeKey, setThemeKey] = useState(DEFAULT_THEME);
  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <CinemaThemeContext.Provider value={themes[themeKey]}>
        <MotionProvider><Seansownik themeKey={themeKey} setThemeKey={setThemeKey} /></MotionProvider>
      </CinemaThemeContext.Provider>
    </SafeAreaProvider>
  );
}

function ModalSafeArea({ style, children }) {
  return <SafeAreaProvider><CinemaSafeArea style={style}>{children}</CinemaSafeArea></SafeAreaProvider>;
}

function Seansownik({ themeKey, setThemeKey }) {
  const cinema = useCinema();
  const galleryStyles = getGalleryStyles(cinema);
  const companionStyles = getCompanionStyles(cinema);
  const drawStyles = getDrawStyles(cinema);
  const styles = getStyles(cinema);
  const { height, width, fontScale } = useWindowDimensions();
  const [items, setItems] = useState([]);
  const itemsRef = useRef([]);
  const [ready, setReady] = useState(false);
  const [welcome, setWelcome] = useState(true);
  const [tab, setTab] = useState("home");
  const [listStatus, setListStatus] = useState("all");
  const [platformMenu, setPlatformMenu] = useState(false);
  const [libraryMenu, setLibraryMenu] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [themePicker, setThemePicker] = useState(null);
  const [themeSaving, setThemeSaving] = useState(false);
  const themeSavingRef = useRef(false);
  const reducedMotion = useReducedMotion();
  const [platform, setPlatform] = useState(allPlatforms);
  const [drawPlatforms, setDrawPlatforms] = useState([]);
  const [platformPreferences, setPlatformPreferences] = useState(null);
  const [setupScreen, setSetupScreen] = useState(null);
  const [setupAvatar, setSetupAvatar] = useState(null);
  const [setupPlatforms, setSetupPlatforms] = useState([]);
  const [translationMode, setTranslationMode] = useState(null);
  const [packAttempt, setPackAttempt] = useState(0);
  const [packStatus, setPackStatus] = useState(null);
  const [setupBusy, setSetupBusy] = useState(false);
  const setupBusyRef = useRef(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState(null);
  const [storageError, setStorageError] = useState(null);
  const [editor, setEditor] = useState(null);
  const [titleDraft, setTitleDraft] = useState("");
  const [statusDraft, setStatusDraft] = useState(null);
  const [platformDraft, setPlatformDraft] = useState(null);
  const [ratingDraft, setRatingDraft] = useState(0);
  const [noteDraft, setNoteDraft] = useState("");
  const [undo, setUndo] = useState(null);
  const [saveNotice, setSaveNotice] = useState(null);
  const [drawnMovie, setDrawnMovie] = useState(null);
  const [drawError, setDrawError] = useState(null);
  const [invitation, setInvitation] = useState(null);
  const [discovery, setDiscovery] = useState([]);
  const [companionId, setCompanionId] = useState(null);
  const [companionPicker, setCompanionPicker] = useState(false);
  const [companionPreview, setCompanionPreview] = useState(undefined);
  const [companionSaving, setCompanionSaving] = useState(false);
  const companionSavingRef = useRef(false);
  const progress = useMemo(() => cinemaProgress(items), [items]);
  const companion = progress.level < 6 && companionId === balconyCompanion.id ? null : findCompanion(companionId);
  const companionFrame = progress.level >= 5 ? cinema.warm : progress.level >= 2 ? cinema.accent : null;
  const availableCompanions = progress.level >= 6 ? [...companions, balconyCompanion] : companions;
  const previewCompanion = findCompanion(companionPreview);
  const showingCompanionPreview = companionPreview !== undefined;
  const [language, setLanguage] = useState(defaultLanguage);
  const [languageSaving, setLanguageSaving] = useState(false);
  const languageSavingRef = useRef(false);
  const copy = copyByLanguage[language];
  const canTranslate = language === "pl" && supportsDescriptionTranslation;
  const isStart = tab === "home";
  const isList = tab === "list";
  const statusWidth = (width - 36) / fontScale;
  const statusTabWidth = statusWidth >= 375 ? undefined : statusWidth >= 190 ? "48%" : "100%";
  const stackNavigation = width / fontScale < 355;

  const loadLibrary = async () => {
    setReady(false);
    setStorageError(null);
    try {
      const [{ items: savedItems, welcomeSeen }, savedLanguage, savedCompanion, setup, savedTheme, themeNoticeSeen] = await Promise.all([
        loadAppData(),
        loadLanguage().catch(() => null),
        loadCompanion().catch(() => null),
        loadPlatformSetup(),
        loadTheme().catch(() => DEFAULT_THEME),
        loadThemeNoticeSeen().catch(() => true)
      ]);
      itemsRef.current = savedItems;
      setItems(savedItems);
      setWelcome(!welcomeSeen);
      if (savedLanguage) setLanguage(savedLanguage);
      setCompanionId(savedCompanion);
      setPlatformPreferences(setup.platforms === null ? null : [...new Set(setup.platforms.filter((key) => platformNames.has(key)))]);
      setTranslationMode(setup.translationMode);
      setThemeKey(savedTheme);
      setThemePicker(welcomeSeen && !themeNoticeSeen ? "update" : null);
      setSetupScreen(welcomeSeen && !setup.noticeSeen ? "notice" : null);
      setReady(true);
    } catch {
      setStorageError("loadError");
    }
  };

  useEffect(() => { loadLibrary(); }, []);

  const finishThemePicker = async (choice) => {
    if (themeSavingRef.current) return;
    themeSavingRef.current = true;
    setThemeSaving(true);
    try {
      if (choice && choice !== themeKey) {
        await saveTheme(choice);
        setThemeKey(choice);
      }
      if (themePicker === "update") await saveThemeNoticeSeen();
      setThemePicker(null);
    } catch {
      Alert.alert(copy.themeSaveError, copy.themeSaveErrorAdvice);
    } finally {
      themeSavingRef.current = false;
      setThemeSaving(false);
    }
  };

  useEffect(() => {
    if (!translationMode || !canTranslate) return;
    let active = true;
    setPackStatus("downloading");
    prepareDescriptionPack(translationMode).then(
      () => { if (active) setPackStatus("ready"); },
      () => { if (active) setPackStatus("retry"); }
    );
    return () => { active = false; };
  }, [translationMode, canTranslate, packAttempt]);

  useEffect(() => {
    const listener = AppState.addEventListener("change", (next) => {
      if (next !== "active") flushItems().catch(() => setStorageError("listSaveError"));
    });
    return () => listener.remove();
  }, []);

  useEffect(() => {
    const phrase = query.trim();
    if (!isStart || !hasTmdbToken || phrase.length < 2) {
      setResults([]);
      setSearching(false);
      setSearchError(isStart && !hasTmdbToken && phrase.length >= 2 ? "searchUnavailable" : null);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setSearching(true);
      setSearchError(null);
      try {
        const found = await searchTitles(phrase, { signal: controller.signal, language: copy.locale, untitled: copy.untitled });
        if (!controller.signal.aborted) setResults(found);
      } catch (error) {
        if (!controller.signal.aborted && error?.name !== "AbortError") {
          setResults([]);
          setSearchError("searchError");
        }
      } finally {
        if (!controller.signal.aborted) setSearching(false);
      }
    }, 350);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [isStart, query, copy.locale, copy.untitled]);

  useEffect(() => {
    if (!undo) return;
    const timer = setTimeout(() => setUndo(null), 6000);
    return () => clearTimeout(timer);
  }, [undo]);

  useEffect(() => {
    if (!saveNotice) return;
    const timer = setTimeout(() => setSaveNotice(null), saveNotice.promotion ? 3800 : 1700);
    return () => clearTimeout(timer);
  }, [saveNotice]);

  const persist = async (updater) => {
    if (!ready) return false;
    const next = updater(itemsRef.current);
    itemsRef.current = next;
    setItems(next);
    try {
      await saveItems(next);
      setStorageError(null);
      return true;
    } catch {
      setStorageError("listSaveError");
      Alert.alert(copy.listSaveErrorTitle, copy.listSaveErrorAdvice);
      return false;
    }
  };

  const openEditor = (item) => {
    setEditor(item);
    setTitleDraft(item.title || "");
    setStatusDraft(item.status || null);
    setPlatformDraft(item.platform || null);
    setRatingDraft(item.rating || 0);
    setNoteDraft(item.note || "");
  };
  const closeEditor = () => setEditor(null);

  const exportBackup = async () => {
    try {
      if (!(await Sharing.isAvailableAsync())) throw new Error(copy.sharingUnavailable);
      const now = new Date();
      const stamp = now.toISOString().replace(/[:.]/g, "-");
      const fileUri = `${FileSystem.cacheDirectory}Co-Na-Seans-kopia-${stamp}.json`;
      await FileSystem.writeAsStringAsync(fileUri, JSON.stringify({ version: 1, appVersion: appConfig.expo.version, appVersionCode: appConfig.expo.android.versionCode, exportedAt: now.toISOString(), items: itemsRef.current }, null, 2), { encoding: FileSystem.EncodingType.UTF8 });
      await Sharing.shareAsync(fileUri, { mimeType: "application/json", dialogTitle: copy.exportBackupDialog, UTI: "public.json" });
    } catch (error) {
      Alert.alert(copy.exportBackupError, error?.message || copy.retryLater);
    }
  };

  const applyImportedBackup = async (importedItems, fromWelcome) => {
    try {
      await saveItems(importedItems);
      itemsRef.current = importedItems;
      setItems(importedItems);
      setEditor(null);
      setUndo(null);
      setTab("home");
      setListStatus("all");
      setPlatform("Wszystkie");
      setDrawPlatforms([]);
      setQuery("");
      setResults([]);
      setStorageError(null);
      Alert.alert(copy.importBackupSuccess, copy.backupRestored(importedItems.length), fromWelcome
        ? [{ text: copy.setup.avatarNext, onPress: () => openAvatarSetup("welcomeAvatar") }]
        : undefined);
    } catch {
      Alert.alert(copy.importBackupError, copy.importSaveError);
    }
  };

  const importBackup = async ({ fromWelcome = false } = {}) => {
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: "*/*", copyToCacheDirectory: true, multiple: false });
      if (result.canceled) return;
      const asset = result.assets?.[0];
      if (!asset?.uri) throw new Error(copy.importReadError);
      if (asset.size && asset.size > 5 * 1024 * 1024) throw new Error(copy.backupErrors.tooLarge);

      const text = await FileSystem.readAsStringAsync(asset.uri);
      const { items: importedItems } = parseBackupText(text, copy.backupErrors);
      const currentCount = itemsRef.current.length;
      const summary = copy.backupCount(importedItems.length);
      Alert.alert(
        copy.importBackupConfirm,
        currentCount > 0 ? `${summary} ${copy.backupReplace(currentCount)}` : summary,
        [
          { text: copy.cancel, style: "cancel" },
          { text: copy.importAction, style: currentCount > 0 ? "destructive" : "default", onPress: () => applyImportedBackup(importedItems, fromWelcome) }
        ]
      );
    } catch (error) {
      Alert.alert(copy.importBackupError, error?.message || copy.importSaveError);
    }
  };
  const visible = useMemo(() => {
    const term = query.trim().toLocaleLowerCase(copy.locale);
    const matches = items.filter((item) => (listStatus === "all" || item.status === listStatus) && (platform === "Wszystkie" || item.platform === platform) && (!term || item.title.toLocaleLowerCase(copy.locale).includes(term)));
    return orderLibrary(matches, listStatus);
  }, [items, platform, query, listStatus, copy.locale]);

  const watchedNumbers = useMemo(() => buildWatchedNumbers(items, platform), [items, platform]);
  const preferredPlatforms = platformPreferences ?? defaultPlatforms;
  const filterPlatforms = useMemo(() => [...new Set([
    ...preferredPlatforms, ...items.map((item) => item.platform).filter((key) => key && key !== allPlatforms)
  ])], [preferredPlatforms, items]);
  const editorPlatforms = [...new Set([...preferredPlatforms, "Kino", otherPlatform,
    ...(editor?.platform && editor.platform !== allPlatforms ? [editor.platform] : [])
  ])];
  const drawSelection = useMemo(() => drawPlatforms.filter((key) => filterPlatforms.includes(key)), [drawPlatforms, filterPlatforms]);
  const drawCandidates = useMemo(() => watchlistMovies(items, drawSelection), [items, drawSelection]);

  const closeMovieDraw = () => setDrawnMovie(null);
  const openMovieDraw = (previousId) => {
    Keyboard.dismiss();
    setDrawError(null);
    if (!drawCandidates.length) {
      setDrawError(drawSelection.length ? "drawEmptyPlatform" : "drawEmptyList");
      return;
    }
    const movie = drawMovie(drawCandidates, previousId);
    if (movie) setDrawnMovie(movie);
  };
  const openCompanionPicker = () => {
    Keyboard.dismiss();
    setCompanionPreview(undefined);
    setCompanionPicker(true);
  };
  const closeCompanionPicker = () => setCompanionPicker(false);
  const backFromCompanionPicker = () => {
    if (showingCompanionPreview) setCompanionPreview(undefined);
    else closeCompanionPicker();
  };
  const chooseCompanion = async () => {
    if (!showingCompanionPreview || companionSavingRef.current) return;
    companionSavingRef.current = true;
    setCompanionSaving(true);
    try {
      await saveCompanion(companionPreview);
      setCompanionId(companionPreview);
      setCompanionPicker(false);
    } catch {
      Alert.alert(copy.companionSaveError, copy.retryLater);
    } finally {
      companionSavingRef.current = false;
      setCompanionSaving(false);
    }
  };

  const changeQuery = (value) => {
    if (value === query) return;
    setQuery(value);
    setResults([]);
    setSearchError(null);
    setSearching(isStart && hasTmdbToken && value.trim().length >= 2);
  };
  const showDuplicate = (existing) => {
    const category = copy.statuses[existing.status] || copy.listTab;
    Alert.alert(
      copy.duplicateTitle,
      copy.duplicateMessage(existing.title, category, existing.platform),
      [
        { text: copy.cancel, style: "cancel" },
        { text: copy.openEntry, onPress: () => openEditor(existing) }
      ]
    );
  };
  const openNewTitle = (candidate) => {
    const duplicate = findDuplicate(items, candidate);
    if (duplicate) return showDuplicate(duplicate);
    openEditor(candidate);
  };
  const openDiscovery = (item, source = null) => {
    Keyboard.dismiss();
    setDrawError(null);
    setDiscovery([{ item, source }]);
  };
  const openRelatedTitle = (item) => {
    setDiscovery((screens) => {
      const existing = screens.findIndex((screen) => screen.item?.id === item.id);
      return existing < 0 ? [...screens, { item }] : screens.slice(0, existing + 1);
    });
  };
  const editDiscoveredTitle = ({ because, ...item }) => {
    const existing = findDuplicate(itemsRef.current, item);
    openEditor(existing || { ...item, info: item.info || "Dodano z bazy TMDB" });
  };
  const selectTab = (next) => {
    Keyboard.dismiss();
    setDrawError(null);
    setTab(next);
    setPlatformMenu(false);
    setLibraryMenu(false);
    changeQuery("");
  };

  useEffect(() => {
    if (discovery.length) return;
    const listener = BackHandler.addEventListener("hardwareBackPress", () => {
      if (libraryMenu) setLibraryMenu(false);
      else if (platformMenu) setPlatformMenu(false);
      else if (query) changeQuery("");
      else if (!isStart) selectTab("home");
      // The root screen consumes Back so Android keeps the app open.
      return true;
    });
    return () => listener.remove();
  }, [discovery.length, libraryMenu, platformMenu, query, isStart]);
  const addManual = () => {
    const title = query.trim();
    if (!title) return;
    openNewTitle({ id: "manual-" + Date.now(), title, type: "Film / serial", year: "", info: "Dodano ręcznie", createdAt: Date.now() });
  };
  const save = async () => {
    const finalTitle = titleDraft.trim();
    if (!finalTitle) return Alert.alert(copy.missingTitle, copy.enterTitleHelp);
    if (!statusDraft || !platformDraft) return Alert.alert(copy.missingCategory, copy.selectCategoryHelp);
    const currentItems = itemsRef.current;
    const existing = currentItems.find((item) => item.id === editor.id);
    const duplicate = findDuplicate(currentItems, { ...editor, title: finalTitle }, existing ? editor.id : null);
    if (duplicate) return showDuplicate(duplicate);
    const now = Date.now();
    const watchedAt = statusDraft === "watched"
      ? (existing?.status === "watched" ? existing.watchedAt : now)
      : null;
    const createdAt = existing ? existing.createdAt : editor.createdAt || now;
    const statusChangedAt = nextSectionTimestamp(existing, statusDraft, now);
    const saved = { ...editor, title: finalTitle, status: statusDraft, platform: platformDraft, rating: ratingDraft || null, note: noteDraft.trim(), createdAt, updatedAt: now, watchedAt, statusChangedAt, info: editor.info || "Dodano z bazy TMDB" };
    if (!await persist((current) => existing ? current.map((item) => item.id === editor.id ? saved : item) : [saved, ...current])) return;
    if (listStatus !== "all") setListStatus(statusDraft);
    if (platform !== "Wszystkie" && platform !== platformDraft) setPlatform("Wszystkie");
    if (!discovery.length) changeQuery("");
    closeEditor();
    const earnedLevel = cinemaProgress(itemsRef.current).level;
    const previousLevel = cinemaProgress(currentItems).level;
    setSaveNotice({ promotion: earnedLevel > previousLevel ? earnedLevel : null });
  };
  const remove = () => {
    const target = editor;
    if (!target || !items.some((item) => item.id === target.id)) return;
    Alert.alert(copy.removeTitle, copy.removeMessage(target.title), [
      { text: copy.cancel, style: "cancel" },
      { text: copy.deleteAction, style: "destructive", onPress: async () => { if (await persist((current) => current.filter((item) => item.id !== target.id))) { setUndo(target); closeEditor(); } } }
    ]);
  };
  const restore = async () => { if (undo && await persist((current) => current.some((item) => item.id === undo.id) ? current : [undo, ...current])) setUndo(null); };
  const openAvatarSetup = (screen) => {
    setSetupAvatar(companion?.id ?? "cat-3d");
    setSetupScreen(screen);
  };
  const openPlatformSetup = (screen) => {
    Keyboard.dismiss();
    setSetupPlatforms(screen === "welcomePlatforms" ? (platformPreferences ?? []) : preferredPlatforms);
    setSetupScreen(screen);
  };
  const persistSetup = async (action) => {
    if (setupBusyRef.current) return;
    setupBusyRef.current = true;
    setSetupBusy(true);
    Keyboard.dismiss();
    try {
      await action();
    } catch {
      Alert.alert(copy.settingsSaveError, copy.retryLater);
    } finally {
      setupBusyRef.current = false;
      setSetupBusy(false);
    }
  };
  const skipAvatarSetup = () => {
    if (setupScreen === "welcomeAvatar") openPlatformSetup("welcomePlatforms");
    else setSetupScreen(null);
  };
  const saveSetupAvatar = () => persistSetup(async () => {
    await saveCompanion(setupAvatar);
    setCompanionId(setupAvatar);
    skipAvatarSetup();
  });
  const finishPlatformSetup = (selection) => persistSetup(async () => {
    const onboarding = setupScreen === "welcomePlatforms";
    const finishWelcome = onboarding && !canTranslate;
    await savePlatformSetup(selection, { finishWelcome });
    if (selection !== null) {
      setPlatformPreferences(selection);
      setDrawError(null);
      if (!selection.includes(platform) && !items.some((item) => item.platform === platform)) setPlatform(allPlatforms);
    }
    if (finishWelcome) setWelcome(false);
    setSetupScreen(onboarding && canTranslate ? "welcomeTranslation" : null);
  });
  const skipPlatformSetup = () => {
    if (setupScreen === "welcomePlatforms") finishPlatformSetup(null);
    else setSetupScreen(null);
  };
  const finishSetupNotice = (screen) => persistSetup(async () => {
    await saveSetupNoticeSeen();
    if (screen === "editPlatforms") openPlatformSetup(screen);
    else if (screen === "editAvatar") openAvatarSetup(screen);
    else setSetupScreen(null);
  });
  const finishTranslationSetup = (mode) => persistSetup(async () => {
    const finishWelcome = setupScreen === "welcomeTranslation";
    if (!mode && translationMode) await cancelDescriptionPack();
    await saveDescriptionTranslation(mode, { finishWelcome });
    if (mode && mode === translationMode) setPackAttempt((value) => value + 1);
    setTranslationMode(mode);
    if (finishWelcome) setWelcome(false);
    setSetupScreen(null);
  });
  const skipTranslationSetup = () => {
    if (setupScreen === "welcomeTranslation") finishTranslationSetup(null);
    else setSetupScreen(null);
  };
  const closeSetup = () => {
    if (setupBusyRef.current) return;
    if (setupScreen === "notice") finishSetupNotice(null);
    else if (setupScreen === "welcomeTranslation") setSetupScreen("welcomePlatforms");
    else if (setupScreen === "welcomePlatforms") openAvatarSetup("welcomeAvatar");
    else setSetupScreen(null);
  };
  const changeLanguage = async (next) => {
    if (next === language || languageSavingRef.current) return;
    languageSavingRef.current = true;
    setLanguageSaving(true);
    try {
      await saveLanguage(next);
      Keyboard.dismiss();
      setResults([]);
      setLanguage(next);
    } catch {
      Alert.alert(copy.languageSaveError, copy.retryLater);
    } finally {
      languageSavingRef.current = false;
      setLanguageSaving(false);
    }
  };
  const platformButtons = [allPlatforms, ...filterPlatforms].map((name) => {
    const selected = isStart ? (name === allPlatforms ? !drawSelection.length : drawSelection.includes(name)) : platform === name;
    const label = name === allPlatforms ? (isStart ? copy.drawAllPlatforms : copy.all) : platformLabel(name, copy);
    return (
      <Pressable key={name} accessibilityRole={isStart ? "checkbox" : "button"} accessibilityState={isStart ? { checked: selected } : { selected }} onPress={() => {
        if (isStart) {
          setDrawError(null);
          setDrawPlatforms(name === allPlatforms ? [] : selected ? drawSelection.filter((key) => key !== name) : [...drawSelection, name]);
        } else {
          setPlatform(name);
          setPlatformMenu(false);
        }
      }} style={[galleryStyles.platformOption, selected && { borderColor: cinema.warm }]}>
        <Brand name={name} small />
        <Text style={[galleryStyles.platformText, selected && { color: cinema.warm }]}>{label}</Text>
        {isStart && <Ionicons name={selected ? "checkbox-outline" : "square-outline"} size={16} color={selected ? cinema.warm : cinema.muted} />}
      </Pressable>
    );
  });
  const languageOptions = <View style={galleryStyles.languageOptions}>
    {["pl", "en"].map((code) => (
      <Pressable key={code} accessibilityRole="button" accessibilityLabel={code === "pl" ? "Polski" : "English"} accessibilityState={{ selected: language === code, disabled: languageSaving }} disabled={languageSaving} onPress={() => changeLanguage(code)} style={[galleryStyles.languageButton, language === code && galleryStyles.languageActive]}>
        <Text style={[galleryStyles.menuText, language === code && galleryStyles.languageActiveText]}>{code.toUpperCase()}</Text>
      </Pressable>
    ))}
  </View>;
  const openPrivacyPolicy = () => Linking.openURL(privacyPolicyUrl).catch(() => Alert.alert(copy.privacyError, copy.retryLater));
  const openFeedback = () => {
    const { subject, cannotOpen, copyAddress, copied } = copy.feedback;
    const url = `mailto:${feedbackEmail}?subject=${encodeURIComponent(subject)}`;
    return Linking.openURL(url).catch(() => {
      Alert.alert(cannotOpen, feedbackEmail, [
        { text: copy.cancel, style: "cancel" },
        { text: copyAddress, onPress: () => {
          Clipboard.setString(feedbackEmail);
          Alert.alert(copied);
        } }
      ]);
    });
  };
  const closeAbout = () => setAboutOpen(false);
  const aboutModal = <Modal visible={aboutOpen} animationType={reducedMotion ? "none" : "slide"} onRequestClose={closeAbout} statusBarTranslucent>
    <ModalSafeArea style={styles.modal}>
      <StatusBar style={cinema.statusBar} />
      <AboutScreen appName={appConfig.expo.name} copy={copy} onBack={closeAbout} onPrivacy={openPrivacyPolicy}
        onTranslationInfo={supportsDescriptionTranslation ? () => Linking.openURL("https://developers.google.com/ml-kit/language/translation").catch(() => Alert.alert(copy.setup.translation.title, copy.retryLater)) : undefined} />
    </ModalSafeArea>
  </Modal>;
  const notice = setupScreen === "notice";
  const choosingAvatar = setupScreen === "welcomeAvatar" || setupScreen === "editAvatar";
  const choosingTranslation = setupScreen === "welcomeTranslation" || setupScreen === "editTranslation";
  const stepCount = canTranslate ? 3 : 2;
  const setupModal = <Modal visible={setupScreen !== null} transparent animationType={reducedMotion ? "none" : "fade"} onRequestClose={closeSetup} statusBarTranslucent>
    <ModalSafeArea style={notice ? styles.setupOverlay : styles.modal}>
      <StatusBar style={notice ? "light" : cinema.statusBar} />
      {notice ? <SetupNotice copy={copy} busy={setupBusy}
        onPlatforms={() => finishSetupNotice("editPlatforms")} onAvatar={() => finishSetupNotice("editAvatar")} onLater={() => finishSetupNotice(null)} />
        : choosingAvatar ? <AvatarSetup appName={appConfig.expo.name} copy={copy} language={language} editing={setupScreen === "editAvatar"} stepCount={stepCount}
          options={availableCompanions} selected={setupAvatar} busy={setupBusy} onSelect={setSetupAvatar}
          onSave={saveSetupAvatar} onSkip={skipAvatarSetup} renderAvatar={(option, size, frame) => <CompanionAvatar companion={option} size={size} frame={frame} />} />
          : choosingTranslation ? <TranslationSetup appName={appConfig.expo.name} copy={copy} editing={setupScreen === "editTranslation"}
            mode={translationMode} packStatus={packStatus} busy={setupBusy} onEnable={finishTranslationSetup}
            onDisable={() => finishTranslationSetup(null)} onClose={skipTranslationSetup} />
          : <PlatformSetup appName={appConfig.expo.name} copy={copy} editing={setupScreen === "editPlatforms"} stepCount={stepCount} selected={setupPlatforms} busy={setupBusy}
            renderBrand={(name) => <Brand name={name} />}
            onToggle={(name) => setSetupPlatforms((current) => current.includes(name) ? current.filter((key) => key !== name) : [...current, name])}
            onSave={() => finishPlatformSetup(setupPlatforms)} onSkip={skipPlatformSetup} />}
    </ModalSafeArea>
  </Modal>;

  const closeThemePicker = () => finishThemePicker();
  const themeModal = (
    <Modal visible={themePicker !== null && setupScreen === null} animationType={reducedMotion ? "none" : "slide"} onRequestClose={closeThemePicker} statusBarTranslucent>
      <ModalSafeArea style={styles.modal}>
        <StatusBar style={cinema.statusBar} />
        {themePicker && <ThemePicker copy={copy} themeKey={themeKey} isUpdate={themePicker === "update"} busy={themeSaving}
          onApply={finishThemePicker} onClose={closeThemePicker} />}
      </ModalSafeArea>
    </Modal>
  );

  if (!ready) return <CinemaSafeArea style={[styles.welcome, { justifyContent: "center" }]}>
    <StatusBar style={cinema.statusBar} />
    <Text style={styles.welcomeName}>{storageError ? copy.loadErrorTitle : copy.loadingList}</Text>
    <Text style={styles.welcomeSub}>{storageError ? copy[storageError] : copy.loading}</Text>
    {storageError && <Pressable onPress={loadLibrary} style={styles.welcomeButton}><Text style={styles.welcomeButtonText}>{copy.tryAgain}</Text></Pressable>}
  </CinemaSafeArea>;

  if (welcome) return <CinemaSafeArea style={styles.welcomeScreen}>
    <StatusBar style={cinema.statusBar} />
    <WelcomeScreen appName={appConfig.expo.name} copy={copy} languageOptions={languageOptions} onStart={() => openAvatarSetup("welcomeAvatar")} onImport={() => importBackup({ fromWelcome: true })} onAbout={() => setAboutOpen(true)}
      onTheme={() => setThemePicker("settings")} />
    {aboutModal}
    {setupModal}
    {themeModal}
  </CinemaSafeArea>;

  const errorPanel = (key) => key && <MotionView motionKey={key} style={galleryStyles.error}><Text style={galleryStyles.errorText}>{copy[key]}</Text></MotionView>;
  const searchPanels = <>
    {errorPanel(storageError || searchError)}
    {(searching || results.length > 0) && <MotionView motionKey={searching} style={styles.results}>
      {searching ? <Text style={styles.resultsHint}>{copy.searching}</Text> : results.map((item) => (
        <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={copy.catalog.open(item.title)} onPress={() => openDiscovery(item)} style={styles.result}>
          {item.poster ? <Image source={{ uri: item.poster }} style={styles.resultPoster} /> : <View style={styles.resultPosterFallback}><Text style={galleryStyles.resultInitials}>{initials(item.title)}</Text></View>}
          <View style={styles.resultCopy}>
            <Text numberOfLines={1} style={styles.resultTitle}>{item.title}</Text>
            <Text style={styles.resultMeta}>{localizedLabel(copy.mediaTypes, item.type)}{item.year ? " · " + item.year : ""}</Text>
          </View>
          <Ionicons name="chevron-forward" color={cinema.accent} size={22} />
        </Pressable>
      ))}
    </MotionView>}
    {query.trim().length > 0 && <Pressable onPress={addManual} style={styles.manual}>
      <Ionicons name="create-outline" color={cinema.background} size={17} />
      <Text style={styles.manualText}>{copy.addManual}</Text>
    </Pressable>}
  </>;
  const searchField = <View style={styles.search}>
    <Ionicons name="search" size={19} color={cinema.muted} />
    <TextInput testID={isStart ? "catalog-search" : "list-search"} value={query} onChangeText={changeQuery} placeholder={isStart ? copy.searchPlaceholder : copy.listSearchPlaceholder} placeholderTextColor={cinema.muted} style={styles.searchInput} returnKeyType="search" onSubmitEditing={Keyboard.dismiss} />
  </View>;
  const emptyLibrary = <MotionView style={galleryStyles.empty}>
    <Ionicons name="film-outline" size={28} color={cinema.accent} />
    <Text style={galleryStyles.emptyTitle}>{query.trim() ? copy.noSavedMatches : copy.emptyTitle}</Text>
    <Text style={galleryStyles.emptyText}>{query.trim() ? copy.noSavedMatchesHelp : copy.emptyHelp}</Text>
  </MotionView>;
  const filterLabel = isStart
    ? drawSelection.length === 0 ? copy.drawAllPlatforms : drawSelection.length === 1 ? platformLabel(drawSelection[0], copy) : copy.drawPlatformCount(drawSelection.length)
    : platform === allPlatforms ? copy.galleryPlatforms : platformLabel(platform, copy);
  const platformFilter = (
    <Pressable accessibilityRole="button" accessibilityState={{ expanded: platformMenu }} style={galleryStyles.filter} onPress={() => setPlatformMenu(!platformMenu)}>
      <Ionicons name="filter-outline" size={16} color={cinema.accent} />
      <Text style={galleryStyles.menuText}>{filterLabel}</Text>
      <Ionicons name={platformMenu ? "chevron-up" : "chevron-down"} size={15} color={cinema.muted} />
    </Pressable>
  );
  const drawPanel = <>
    <StartRecommendations library={items} copy={copy} onOpen={openDiscovery} style={drawStyles.hero} />
    <LinearGradient colors={cinema.panelGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={drawStyles.hero}>
      <Text accessibilityRole="header" style={drawStyles.sectionTitle}>{copy.drawFromLibrary}</Text>
      <Text style={drawStyles.explanation}>{copy.drawCaption}</Text>
      <View style={drawStyles.platformFilter}>{platformFilter}</View>
      {platformMenu && <MotionView style={galleryStyles.platforms}>{platformButtons}</MotionView>}
      <Pressable accessibilityRole="button" onPress={() => { setPlatformMenu(false); openMovieDraw(); }} style={drawStyles.trigger}>
        <Ionicons name="shuffle" size={20} color={cinema.background} />
        <Text style={drawStyles.triggerText}>{copy.drawMovie}</Text>
      </Pressable>
      {drawError && !drawnMovie && <Text accessibilityLiveRegion="polite" style={drawStyles.heroError}>{copy[drawError]}</Text>}
    </LinearGradient>
  </>;
  const galleryActions = [
    { label: copy.theme, icon: "color-palette-outline", action: () => setThemePicker("settings") },
    { label: copy.setup.myPlatforms, icon: "tv-outline", action: () => openPlatformSetup("editPlatforms") },
    ...(canTranslate ? [{ label: copy.setup.translation.title, icon: "language-outline", action: () => setSetupScreen("editTranslation") }] : []),
    { label: copy.importBackup, icon: "download-outline", action: () => importBackup() },
    { label: copy.exportBackup, icon: "share-outline", action: exportBackup },
    { label: copy.appAbout.title, icon: "information-circle-outline", action: () => setAboutOpen(true) },
    { label: copy.feedback.label, description: copy.feedback.description, icon: "chatbubble-outline", action: openFeedback },
    { label: copy.privacyPolicy, icon: "shield-checkmark-outline", action: openPrivacyPolicy, role: "link" }
  ];

  return <CinemaSafeArea style={styles.safe}>
    <StatusBar style={cinema.statusBar} />
    <KeyboardAvoidingView importantForAccessibility={discovery.length ? "no-hide-descendants" : "auto"} accessibilityElementsHidden={discovery.length > 0} style={styles.app} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <LinearGradient colors={cinema.headerGradient} style={styles.top}>
        <View style={styles.header}>
          <View style={styles.titleArea}>
            <Text accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={isStart ? styles.wordmark : galleryStyles.heading}>{isStart ? appConfig.expo.name : isList ? copy.listTab : copy.cinemaTab}</Text>
          </View>
          <View style={styles.headerActions}>
            <Pressable onPress={() => setLibraryMenu(!libraryMenu)} accessibilityRole="button" accessibilityLabel={copy.more} accessibilityState={{ expanded: libraryMenu }} style={galleryStyles.iconButton}>
              <Ionicons name="ellipsis-horizontal" size={22} color={cinema.muted} />
            </Pressable>
            <Pressable
              onPress={openCompanionPicker}
              accessibilityRole="button"
              accessibilityLabel={`${copy.progress.level(progress.level)}. ${companion ? companion[language].name : copy.chooseCompanion}`}
              testID="companion-picker-button"
              style={companionStyles.levelButton}
            >
              {companion ? <CompanionAvatar companion={companion} size={28} frame={companionFrame} /> : <Ionicons name="happy-outline" size={21} color={cinema.accent} />}
              <Text maxFontSizeMultiplier={1.25} style={companionStyles.levelButtonText}>{copy.progress.shortLevel(progress.level)}</Text>
            </Pressable>
          </View>
        </View>
        {libraryMenu && <MotionView style={galleryStyles.actions}>
          <ScrollView style={{ maxHeight: height * 0.53 }} contentContainerStyle={galleryStyles.actionsContent} keyboardShouldPersistTaps="handled">
          {galleryActions.map(({ label, description, icon, action, role = "button" }) => (
            <Pressable key={icon} accessibilityRole={role} accessibilityLabel={description ? `${label}. ${description}` : label}
              onPress={() => { setLibraryMenu(false); action(); }}
              style={[galleryStyles.action, description && galleryStyles.contactAction]}>
              <Ionicons name={icon} size={19} color={cinema.accent} />
              <View style={galleryStyles.actionText}>
                <Text style={galleryStyles.menuText}>{label}</Text>
                {description && <Text style={galleryStyles.actionDescription}>{description}</Text>}
              </View>
              {description && <Ionicons name="open-outline" size={16} color={cinema.accent} />}
            </Pressable>
          ))}
          <View style={galleryStyles.languageRow}><Text style={galleryStyles.menuText}>{copy.languageLabel}</Text>{languageOptions}</View>
          </ScrollView>
        </MotionView>}
        {isList && searchField}
      </LinearGradient>

      <MotionView motionKey={tab} style={styles.body}>
      {isStart ? <ScrollView style={styles.body} contentContainerStyle={styles.bodyContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {!query.trim() && <View style={styles.startHero}>
          <StartCurtain themeKey={themeKey} />
          <Text accessibilityRole="header" style={styles.startHeadline}>{copy.homeHeading}</Text>
        </View>}
        {searchField}
        {searchPanels}
        {!query.trim() && drawPanel}
      </ScrollView> : isList ? <FlatList
        style={styles.body}
        contentContainerStyle={styles.bodyContent}
        columnWrapperStyle={galleryStyles.columns}
        data={visible}
        keyExtractor={(item) => String(item.id)}
        numColumns={2}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={<>
          {errorPanel(storageError)}
          <View style={[galleryStyles.tabs, statusTabWidth && galleryStyles.wrappedTabs]}>
            {galleryStatuses.map((key) => (
              <Pressable key={key} accessibilityRole="tab" accessibilityState={{ selected: listStatus === key }} onPress={() => { setListStatus(key); setPlatformMenu(false); }} style={[galleryStyles.tab, statusTabWidth && { flexBasis: statusTabWidth }, listStatus === key && { borderColor: cinema.warm }]}>
                <Text textBreakStrategy="simple" style={[galleryStyles.tabText, listStatus === key && { color: cinema.warm }]}>{key === "all" ? copy.all : copy.statuses[key]}</Text>
              </Pressable>
            ))}
          </View>
          <View style={galleryStyles.toolbar}>
            <MotionView motionKey={`${listStatus}:${platform}`} distance={4}>
              <Text style={galleryStyles.galleryCount}>{copy.savedCount(visible.length)}</Text>
            </MotionView>
            {platformFilter}
          </View>
          {platformMenu && <MotionView style={galleryStyles.platforms}>{platformButtons}</MotionView>}
        </>}
        renderItem={({ item }) => (
          <GalleryTile item={item} copy={copy} onOpen={openDiscovery} onEdit={openEditor} showStatus={listStatus === "all"} watchedNumber={watchedNumbers.get(item.id)} rating={item.rating ? ratingText(item.rating, copy.decimalSeparator) : null} />
        )}
        ListEmptyComponent={emptyLibrary}
      /> : <CinemaNow copy={copy} onOpen={openDiscovery} />}
      </MotionView>

      {undo && <MotionView motionKey={undo.id} style={styles.undo}><Text numberOfLines={1} style={styles.undoLabel}>{copy.removed} {undo.title}</Text><Pressable onPress={restore} style={styles.undoButton}><Text style={styles.undoButtonText}>{copy.undo}</Text></Pressable></MotionView>}
      <View style={styles.nav}>
        {mainTabs.map(({ key, icon, label }) => {
          const selected = tab === key;
          const color = selected ? cinema.warm : cinema.muted;
          return <Pressable key={key} testID={`tab-${key}`} accessibilityRole="tab" accessibilityLabel={copy[label]} accessibilityState={{ selected }} onPress={() => selectTab(key)} style={[styles.navItem, stackNavigation && styles.navItemStack, selected && galleryStyles.navActive]}>
            <Ionicons name={icon} size={19} color={color} />
            <Text textBreakStrategy="simple" style={[styles.navText, { color }]}>{copy[label]}</Text>
          </Pressable>;
        })}
      </View>
    </KeyboardAvoidingView>

    {(drawnMovie || invitation) && (
      <Modal visible transparent animationType={reducedMotion ? "none" : "fade"} onRequestClose={invitation ? () => setInvitation(null) : closeMovieDraw} statusBarTranslucent>
        <ModalSafeArea style={drawStyles.overlay}>
          <ScrollView contentContainerStyle={[drawStyles.dialogContent, invitation && drawStyles.bottomContent]} keyboardShouldPersistTaps="handled" bounces={false}>
            {invitation ? <SlidingTicket reduced={reducedMotion} style={[drawStyles.dialog, drawStyles.bottomSheet]}><TicketComposer
                movie={invitation}
                buddy={companion?.[language]}
                avatar={companion && <CompanionAvatar companion={companion} size={37} />}
                stamp={progress.level >= 3 ? copy.progress.ticketStamp : null}
                copy={copy}
                accentColor={cinema.warm}
                onBack={() => setInvitation(null)}
              /></SlidingTicket> : <View style={drawStyles.dialog} accessibilityViewIsModal>
              <Text accessibilityRole="header" style={drawStyles.heading}>{copy.drawResult}</Text>
              {companion && (
                <View style={companionStyles.speech}>
                  <CompanionAvatar companion={companion} size={50} />
                  <View style={companionStyles.caption}>
                    <Text style={companionStyles.name}>{companion[language].name}</Text>
                    <Text style={companionStyles.line}>{companion[language].line}</Text>
                  </View>
                </View>
              )}
              <MotionView motionKey={drawnMovie.id} style={drawStyles.result}>
                <View style={drawStyles.poster}>
                  <Text style={drawStyles.posterInitials}>{initials(drawnMovie.title)}</Text>
                  {drawnMovie.poster && <Image source={{ uri: drawnMovie.poster }} style={StyleSheet.absoluteFillObject} />}
                </View>
                <View style={drawStyles.resultDetails} accessibilityLiveRegion="polite">
                  <Text style={drawStyles.title}>{drawnMovie.title}</Text>
                  {drawnMovie.year ? <Text style={drawStyles.meta}>{drawnMovie.year}</Text> : null}
                  {drawnMovie.platform && drawnMovie.platform !== allPlatforms ? <Text style={drawStyles.meta}>{platformLabel(drawnMovie.platform, copy)}</Text> : null}
                </View>
              </MotionView>
              <Pressable accessibilityRole="button" onPress={() => { closeMovieDraw(); openDiscovery(drawnMovie); }} style={drawStyles.primaryButton}>
                <Text style={drawStyles.primaryText}>{copy.drawAccept}</Text>
              </Pressable>
              {drawCandidates.length > 1 && (
                <Pressable accessibilityRole="button" onPress={() => openMovieDraw(drawnMovie.id)} style={drawStyles.secondaryButton}>
                  <Text style={drawStyles.buttonText}>{copy.drawAgain}</Text>
                </Pressable>
              )}
              <Pressable accessibilityRole="button" onPress={closeMovieDraw} style={drawStyles.secondaryButton}>
                <Text style={drawStyles.buttonText}>{copy.back}</Text>
              </Pressable>
            </View>}
          </ScrollView>
        </ModalSafeArea>
      </Modal>
    )}

    <Modal visible={companionPicker} animationType={reducedMotion ? "none" : "slide"} onRequestClose={backFromCompanionPicker}>
      <ModalSafeArea style={styles.modal}>
        <StatusBar style={cinema.statusBar} />
        <View style={companionStyles.sheet} accessibilityViewIsModal>
          <View style={companionStyles.sheetHeader}>
            <Text accessibilityRole="header" style={[drawStyles.heading, companionStyles.caption]}>{showingCompanionPreview ? copy.chooseCompanion : copy.progress.title}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel={copy.closeCompanionPicker} onPress={closeCompanionPicker} style={companionStyles.close}>
              <Ionicons name="close" size={24} color={cinema.text} />
            </Pressable>
          </View>
          {showingCompanionPreview ? <>
            <ScrollView style={companionStyles.optionsScroll}>
              <MotionView style={companionStyles.preview}>
              {previewCompanion && <CompanionAvatar companion={previewCompanion} size={96} />}
              <Text accessibilityRole="header" style={drawStyles.heading}>{previewCompanion?.[language].name ?? copy.noCompanion}</Text>
              <Text style={companionStyles.bio}>{previewCompanion?.[language].bio ?? copy.noCompanionPreview}</Text>
              </MotionView>
            </ScrollView>
            <Pressable accessibilityRole="button" accessibilityState={{ disabled: companionSaving }} disabled={companionSaving} onPress={chooseCompanion} style={[drawStyles.primaryButton, { opacity: companionSaving ? 0.65 : 1 }]}>
              <Text style={drawStyles.primaryText}>{copy.confirmCompanion}</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={backFromCompanionPicker} style={drawStyles.secondaryButton}>
              <Text style={drawStyles.buttonText}>{copy.backToCompanions}</Text>
            </Pressable>
          </> : (
            <FlatList
              testID="companion-options-scroll"
              style={companionStyles.optionsScroll}
              contentContainerStyle={companionStyles.options}
              columnWrapperStyle={companionStyles.optionRow}
              data={availableCompanions}
              numColumns={2}
              keyExtractor={(option) => option.id}
              ListHeaderComponent={<>
                <CinemaProgress progress={progress} copy={copy}
                  avatar={companion && <CompanionAvatar companion={companion} size={44} frame={companionFrame} />}
                  quote={companion && progress.level > 0 ? companionLevelLines[companion.id][language] : null} />
                <Text accessibilityRole="header" style={companionStyles.chooseHeading}>{copy.chooseCompanion}</Text>
              </>}
              renderItem={({ item: option }) => {
                const selected = option.id === companionId;
                return (
                  <Pressable accessibilityRole="button" accessibilityLabel={option[language].name} accessibilityState={{ selected }} onPress={() => setCompanionPreview(option.id)} style={[companionStyles.option, selected && { borderColor: cinema.warm }]}>
                    <CompanionAvatar companion={option} size={54} />
                    <Text style={companionStyles.optionName}>{option[language].name}</Text>
                    {selected && <Ionicons name="checkmark-circle" size={18} color={cinema.warm} style={companionStyles.selected} />}
                  </Pressable>
                );
              }}
              ListFooterComponent={companion ? <Pressable accessibilityRole="button" onPress={() => setCompanionPreview(null)} style={drawStyles.secondaryButton}>
                <Text style={drawStyles.buttonText}>{copy.noCompanion}</Text>
              </Pressable> : null}
            />
          )}
        </View>
      </ModalSafeArea>
    </Modal>

    {aboutModal}
    {setupModal}
    {themeModal}
    {discovery.length > 0 && <DiscoveryOverlay
      translateDescriptions={canTranslate && Boolean(translationMode) && packStatus === "ready"}
      screens={discovery}
      reduced={reducedMotion}
      library={items}
      copy={copy}
      onBack={() => setDiscovery((screens) => screens.slice(0, -1))}
      onOpen={openRelatedTitle}
      onEdit={editDiscoveredTitle}
      onInvite={setInvitation}
    />}
    {saveNotice && <MotionView motionKey={saveNotice} pointerEvents="none" accessibilityLiveRegion="polite" style={styles.saveNotice}>
      <Ionicons name={saveNotice.promotion ? "ribbon-outline" : "checkmark-circle-outline"} color={cinema.warm} size={19} />
      <View style={companionStyles.caption}>
        <Text style={styles.saveNoticeLabel}>{saveNotice.promotion ? copy.progress.promotion(saveNotice.promotion) : copy.savedNotice}</Text>
        {saveNotice.promotion && companion && <Text style={companionStyles.line}>{companionLevelLines[companion.id][language]}</Text>}
      </View>
    </MotionView>}
    <Modal visible={Boolean(editor)} animationType={reducedMotion ? "none" : "slide"} onRequestClose={closeEditor} statusBarTranslucent>
      <ModalSafeArea style={styles.modal}>
        <StatusBar style={cinema.statusBar} />
        <KeyboardAvoidingView style={styles.modalKeyboard} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <View style={styles.sheet}>
            <LinearGradient pointerEvents="none" colors={cinema.headerGradient} style={styles.editorLight} />
            {editor && <>
            <ScrollView style={styles.sheetScroll} contentContainerStyle={styles.sheetContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              <View style={styles.sheetHeader}><Pressable onPress={closeEditor} style={styles.back}><Ionicons name="arrow-back" size={16} color={cinema.text} /><Text style={styles.backText}>{copy.back}</Text></Pressable><View style={styles.sheetTitleBox}><Text style={styles.sheetEyebrow}>{copy.titleEditor}</Text>{String(editor.id).startsWith("manual-") ? <TextInput value={titleDraft} onChangeText={setTitleDraft} autoFocus placeholder={copy.titlePlaceholder} placeholderTextColor={cinema.muted} style={styles.manualTitle} /> : <Text numberOfLines={2} style={styles.sheetTitle}>{editor.title}</Text>}</View>{editor.poster ? <Image source={{ uri: editor.poster }} style={styles.sheetPoster} /> : <View style={styles.sheetPosterFallback}><Text style={styles.sheetPosterText}>{initials(editor.title)}</Text></View>}</View>
              <Text style={styles.sheetLabel}>{copy.chooseStatus}</Text><View style={styles.editorStatuses}>{statuses.map((item) => <Pressable key={item.key} onPress={() => setStatusDraft(item.key)} style={[styles.editorStatus, statusDraft === item.key && styles.editorStatusOn]}><Ionicons name={item.icon} size={16} color={statusDraft === item.key ? cinema.background : cinema.text} /><Text style={[styles.editorStatusText, statusDraft === item.key && styles.editorStatusTextOn]}>{copy.statuses[item.key]}</Text></Pressable>)}</View>
              <Text style={styles.sheetLabel}>{copy.rateTitle}</Text><Rating value={ratingDraft} onChange={setRatingDraft} copy={copy} />
              <Text style={styles.sheetLabel}>{copy.note}</Text><TextInput value={noteDraft} onChangeText={setNoteDraft} multiline placeholder={copy.notePlaceholder} placeholderTextColor={cinema.muted} style={styles.noteInput} />
              <Text style={styles.sheetLabel}>{copy.platform}</Text>
              <View style={styles.editorPlatforms}>{editorPlatforms.map((name) => {
                const selected = platformDraft === name;
                return <Pressable disabled={!statusDraft} key={name} accessibilityRole="button" accessibilityState={{ selected, disabled: !statusDraft }}
                  onPress={() => setPlatformDraft(name)} style={[styles.editorPlatform, !statusDraft && styles.editorPlatformOff,
                    selected && { backgroundColor: cinema.panel, borderColor: cinema.warm }]}>
                  <Brand name={name} small />
                  <Text style={[styles.editorPlatformText, selected && { color: cinema.warm }]}>{platformLabel(name, copy)}</Text>
                </Pressable>;
              })}</View>
            </ScrollView>
            <View style={styles.sheetActions}><Pressable onPress={save} style={styles.save}><Ionicons name="checkmark" size={21} color={cinema.background} /><Text style={styles.saveText}>{copy.save}</Text></Pressable>{items.some((item) => item.id === editor.id) && <Pressable onPress={remove} style={styles.remove}><Ionicons name="trash-outline" size={17} color={cinema.danger} /><Text style={styles.removeText}>{copy.removeEntry}</Text></Pressable>}</View>
          </>}</View>
        </KeyboardAvoidingView>
      </ModalSafeArea>
    </Modal>
  </CinemaSafeArea>;
}

const getGalleryStyles = cinemaStyles((cinema) => StyleSheet.create({
  heading: { fontFamily: cinema.display, fontSize: 44, color: cinema.text, lineHeight: 49 },
  iconButton: { width: 44, minHeight: 44, alignItems: "center", justifyContent: "center", borderRadius: 13, backgroundColor: cinema.panel },
  actions: { marginTop: 10, borderRadius: 14, backgroundColor: cinema.panel },
  actionsContent: { paddingHorizontal: 10, paddingVertical: 4 },
  action: { minHeight: 44, flexDirection: "row", alignItems: "center", gap: 10 },
  contactAction: { paddingVertical: 8, paddingHorizontal: 8, marginHorizontal: -8, borderRadius: 9, backgroundColor: cinema.highlightGradient[1] },
  actionText: { flex: 1, minWidth: 0 },
  actionDescription: { color: cinema.muted, fontFamily: cinema.body, fontSize: 14 },
  menuText: { color: cinema.text, fontFamily: cinema.strong, fontSize: 15 },
  languageRow: { minHeight: 48, flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderTopWidth: 1, borderColor: cinema.line, paddingTop: 3 },
  languageOptions: { flexDirection: "row", gap: 4, padding: 3, borderRadius: 12, backgroundColor: cinema.panel },
  languageButton: { minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center", borderRadius: 9 },
  languageActive: { backgroundColor: cinema.warm },
  languageActiveText: { color: cinema.background },
  tabs: { flexDirection: "row", gap: 8, borderBottomWidth: 1, borderColor: cinema.line },
  wrappedTabs: { flexWrap: "wrap", rowGap: 2 },
  tab: { flexGrow: 1, flexBasis: 0, minHeight: 45, alignItems: "center", justifyContent: "center", borderBottomWidth: 2, borderColor: "transparent", paddingVertical: 4 },
  tabText: { color: cinema.muted, fontFamily: cinema.strong, fontSize: 15, textAlign: "center" },
  toolbar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginVertical: 7 },
  galleryCount: { color: cinema.muted, fontFamily: cinema.strong, fontSize: 16 },
  filter: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 44, paddingHorizontal: 6 },
  platforms: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 13 },
  platformOption: { flexDirection: "row", alignItems: "center", gap: 5, minHeight: 44, maxWidth: "100%", paddingHorizontal: 8, borderRadius: 10, backgroundColor: cinema.panel, borderWidth: 1, borderColor: cinema.line },
  platformText: { color: cinema.text, fontFamily: cinema.strong, fontSize: 13, flexShrink: 1 },
  columns: { gap: 14 },
  empty: { alignItems: "center", paddingVertical: 28, paddingHorizontal: 20, gap: 7, borderRadius: 14, backgroundColor: cinema.panel },
  emptyTitle: { color: cinema.text, fontFamily: cinema.display, fontSize: 23, textAlign: "center" },
  emptyText: { color: cinema.muted, fontFamily: cinema.body, fontSize: 15, textAlign: "center" },
  navActive: { backgroundColor: cinema.panel },
  error: { backgroundColor: "#FFF1F0", borderColor: "#FDA29B", borderWidth: 1, borderRadius: 12, padding: 11, marginBottom: 8 },
  errorText: { color: "#B42318", fontSize: 12, fontWeight: "700" },
  resultInitials: { color: cinema.accent, fontFamily: cinema.display, fontSize: 17 }
}));

const getCompanionStyles = cinemaStyles((cinema) => StyleSheet.create({
  avatar: { overflow: "hidden", alignItems: "center", justifyContent: "center", backgroundColor: cinema.panel },
  levelButton: { minHeight: 44, paddingHorizontal: 9, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, borderRadius: 15, backgroundColor: cinema.panel },
  levelButtonText: { color: cinema.warm, fontFamily: cinema.strong, fontSize: 14 },
  chooseHeading: { color: cinema.text, fontFamily: cinema.display, fontSize: 22, marginBottom: 8 },
  caption: { flex: 1, minWidth: 0 },
  name: { fontSize: 16, color: cinema.text, fontFamily: cinema.strong },
  speech: { flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 14, padding: 10, marginTop: 12, backgroundColor: cinema.background },
  line: { color: cinema.muted, fontSize: 15, marginTop: 2, fontFamily: cinema.body },
  sheet: { flex: 1, backgroundColor: cinema.background, paddingHorizontal: 16, paddingVertical: 12 },
  sheetHeader: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 8 },
  close: { width: 48, height: 48, alignItems: "center", justifyContent: "center", backgroundColor: cinema.panel, borderRadius: 14 },
  optionsScroll: { flex: 1, minHeight: 0 },
  preview: { alignItems: "center", gap: 10, padding: 16, borderRadius: 18, marginBottom: 12, backgroundColor: cinema.panel },
  bio: { color: cinema.muted, fontSize: 16, lineHeight: 23, textAlign: "center", fontFamily: cinema.body },
  options: { paddingBottom: 8 },
  optionRow: { justifyContent: "space-between", marginBottom: 8 },
  option: { width: "48%", alignItems: "center", justifyContent: "center", gap: 5, paddingHorizontal: 8, paddingVertical: 10, borderRadius: 16, borderWidth: 1, borderColor: cinema.line, backgroundColor: cinema.panel },
  optionName: { color: cinema.text, fontSize: 15, textAlign: "center", fontFamily: cinema.strong },
  selected: { position: "absolute", right: 6, top: 6 }
}));

const getDrawStyles = cinemaStyles((cinema) => StyleSheet.create({
  hero: { marginTop: 12, borderRadius: 17, borderWidth: 1, borderColor: cinema.line, padding: 13, gap: 7, backgroundColor: cinema.panel },
  sectionTitle: { color: cinema.text, fontFamily: cinema.display, fontSize: 26, lineHeight: 28 },
  explanation: { color: cinema.muted, fontFamily: cinema.body, fontSize: 16, lineHeight: 21 },
  platformFilter: { alignSelf: "flex-start", borderColor: cinema.line, borderWidth: 1, borderRadius: 11, paddingHorizontal: 5 },
  trigger: { minHeight: 48, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderRadius: 13, padding: 10, backgroundColor: cinema.warm },
  triggerText: { color: cinema.background, fontSize: 18, textAlign: "center", fontFamily: cinema.strong },
  heroError: { color: cinema.warm, fontSize: 15, marginTop: 9, fontFamily: cinema.body },
  buttonText: { color: cinema.accent, fontSize: 17, textAlign: "center", fontFamily: cinema.strong, flexShrink: 1 },
  overlay: { flex: 1, backgroundColor: "rgba(12,14,20,0.55)" },
  dialogContent: { flexGrow: 1, justifyContent: "center", alignItems: "center", padding: 18 },
  dialog: { width: "100%", maxWidth: 420, padding: 20, borderRadius: 24, backgroundColor: cinema.panel, borderColor: cinema.line, borderWidth: 1 },
  bottomContent: { justifyContent: "flex-end", paddingBottom: 0 },
  bottomSheet: { borderBottomLeftRadius: 0, borderBottomRightRadius: 0, backgroundColor: cinema.background },
  heading: { color: cinema.text, fontSize: 29, fontFamily: cinema.display },
  result: { flexDirection: "row", alignItems: "center", gap: 14, marginVertical: 18 },
  resultDetails: { flex: 1 },
  poster: { width: 74, height: 111, borderRadius: 10, overflow: "hidden", alignItems: "center", justifyContent: "center", backgroundColor: cinema.background },
  posterInitials: { fontSize: 26, color: cinema.accent, fontFamily: cinema.display },
  title: { color: cinema.text, fontSize: 27, fontFamily: cinema.display },
  meta: { color: cinema.muted, fontSize: 16, marginTop: 3, fontFamily: cinema.body },
  primaryButton: { minHeight: 48, borderRadius: 13, alignItems: "center", justifyContent: "center", padding: 10, backgroundColor: cinema.warm },
  secondaryButton: { minHeight: 48, alignItems: "center", justifyContent: "center", padding: 10, marginTop: 4 },
  primaryText: { color: cinema.background, fontSize: 17, fontFamily: cinema.strong, textAlign: "center" }
}));

const getStyles = cinemaStyles((cinema) => StyleSheet.create({
  titleArea: { flex: 1, minWidth: 0, marginRight: 10 },
  headerActions: { flexDirection: "row", gap: 6, alignItems: "center" },
  wordmark: { color: cinema.text, fontFamily: cinema.display, fontSize: 30, letterSpacing: 0.5 },
  startHero: { minHeight: 184, marginTop: -6, marginHorizontal: -18, paddingHorizontal: 18, paddingTop: 55, paddingBottom: 12, justifyContent: "flex-end", overflow: "hidden" },
  startHeadline: { color: cinema.text, fontFamily: cinema.display, fontSize: 47, lineHeight: 47, maxWidth: 300 },
  welcomeScreen: { flex: 1, backgroundColor: cinema.background, overflow: "hidden" },
  setupOverlay: { flex: 1, backgroundColor: "#0A0E1ABF" },
  safe: { flex: 1, backgroundColor: cinema.background },
  app: { flex: 1, backgroundColor: cinema.background },
  top: { paddingHorizontal: 18, paddingTop: 14, paddingBottom: 8, backgroundColor: cinema.background },
  header: {flexDirection:"row",alignItems:"center",justifyContent:"space-between"},
  search: { height: 52, marginTop: 12, backgroundColor: cinema.panel, borderRadius: 14, borderWidth: 1, borderColor: cinema.line, paddingHorizontal: 15, alignItems: "center", flexDirection: "row" },
  searchInput: { flex: 1, marginLeft: 9, color: cinema.text, fontSize: 16, fontFamily: cinema.body },
  body: {flex:1},
  bodyContent: {paddingHorizontal:18,paddingTop:6,paddingBottom:12},
  results: { backgroundColor: cinema.panel, borderRadius: 14, borderWidth: 1, borderColor: cinema.line, overflow: "hidden", marginBottom: 8 },
  resultsHint: { padding: 14, color: cinema.muted, fontSize: 15, fontFamily: cinema.strong },
  result: { minHeight: 68, padding: 8, gap: 10, flexDirection: "row", alignItems: "center", borderBottomWidth: 1, borderColor: cinema.line },
  resultPoster: { width: 34, height: 51, borderRadius: 7, backgroundColor: cinema.line },
  resultPosterFallback: { width: 34, height: 51, borderRadius: 7, backgroundColor: cinema.line, alignItems: "center", justifyContent: "center" },
  resultCopy: {flex:1,minWidth:0},
  resultTitle: { color: cinema.text, fontSize: 16, fontFamily: cinema.strong },
  resultMeta: { color: cinema.muted, fontSize: 14, marginTop: 2, fontFamily: cinema.body },
  manual: { minHeight: 44, backgroundColor: cinema.accent, borderRadius: 13, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 7, marginBottom: 10 },
  manualText: { color: cinema.background, fontSize: 16, fontFamily: cinema.strong },
  brand: {alignItems:"center",justifyContent:"center",overflow:"hidden"},
  brandImage: {width:"100%",height:"100%",resizeMode:"contain"},
  undo: {flexDirection:"row",alignItems:"center",gap:10,backgroundColor:cinema.panel,borderRadius:13,marginHorizontal:18,marginBottom:8,paddingLeft:12,paddingRight:6,paddingVertical:7},
  undoLabel: {flex:1,color:cinema.text,fontSize:12,fontWeight:"700"},
  undoButton: {backgroundColor:"#fff",borderRadius:9,paddingHorizontal:12,paddingVertical:8},
  undoButtonText: {fontSize:12,fontWeight:"900",color:cinema.background},
  saveNotice: { position: "absolute", zIndex: 6, alignSelf: "center", bottom: 90, minHeight: 42, maxWidth: "90%", paddingHorizontal: 15, paddingVertical: 7, flexDirection: "row", alignItems: "center", gap: 7, borderRadius: 16, borderWidth: 1, borderColor: cinema.line, backgroundColor: cinema.panel },
  saveNoticeLabel: { color: cinema.text, fontFamily: cinema.strong, fontSize: 16 },
  nav: { minHeight: 63, paddingHorizontal: 18, paddingTop: 7, paddingBottom: 8, backgroundColor: cinema.background, borderTopWidth: 1, borderColor: cinema.line, flexDirection: "row", gap: 8 },
  navItem: { flex: 1, minHeight: 47, borderRadius: 14, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 5, padding: 4 },
  navItemStack: { flexDirection: "column", gap: 2 },
  navText: { flexShrink: 1, fontSize: 15, textAlign: "center", fontFamily: cinema.strong },
  modal: { flex: 1, backgroundColor: cinema.background },
  modalKeyboard: {flex:1},
  sheet: { flex: 1, backgroundColor: cinema.background, overflow: "hidden" },
  editorLight: { position: "absolute", top: 0, left: 0, right: 0, height: 180 },
  sheetScroll: {flexShrink:1},
  sheetContent: {padding:18,paddingBottom:24},
  sheetActions: { paddingHorizontal: 18, paddingTop: 12, paddingBottom: 14, borderTopWidth: 1, borderColor: cinema.line, backgroundColor: cinema.background },
  sheetHeader: {flexDirection:"row",alignItems:"center",gap:10,marginBottom:18},
  back: { height: 44, paddingHorizontal: 10, borderRadius: 12, backgroundColor: cinema.panel, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 5 },
  backText: { color: cinema.text, fontSize: 15, fontFamily: cinema.strong },
  sheetTitleBox: {flex:1,minWidth:0},
  sheetEyebrow: { fontSize: 12, letterSpacing: 0, color: cinema.muted, marginBottom: 4, fontFamily: cinema.strong },
  sheetTitle: { fontSize: 25, color: cinema.text, fontFamily: cinema.display },
  manualTitle: { minHeight: 38, borderBottomWidth: 1, color: cinema.text, fontSize: 22, borderBottomColor: cinema.line, fontFamily: cinema.display },
  sheetPoster: {width:42,height:42,borderRadius:13},
  sheetPosterFallback: {width:42,height:42,borderRadius:13,backgroundColor:cinema.panel,alignItems:"center",justifyContent:"center"},
  sheetPosterText: {color:cinema.text,fontSize:11,fontWeight:"900"},
  sheetLabel: { fontSize: 15, color: cinema.muted, marginTop: 16, marginBottom: 8, fontFamily: cinema.strong },
  editorStatuses: {flexDirection:"row",gap:7},
  editorStatus: { flex: 1, minHeight: 48, borderRadius: 12, borderWidth: 1, borderColor: cinema.line, backgroundColor: cinema.panel, alignItems: "center", justifyContent: "center", gap: 3 },
  editorStatusOn: { backgroundColor: cinema.warm, borderColor: cinema.warm },
  editorStatusText: { fontSize: 12, color: cinema.text, fontFamily: cinema.strong, textAlign: "center" },
  editorStatusTextOn: { color: cinema.background },
  rating: { borderRadius: 15, backgroundColor: cinema.panel, borderWidth: 1, borderColor: cinema.line, paddingHorizontal: 7, paddingVertical: 10 },
  stars: {flexDirection:"row",justifyContent:"space-between"},
  star: {width:28,height:31,position:"relative",overflow:"hidden",alignItems:"center",justifyContent:"center"},
  starEmpty: {fontSize:25,lineHeight:30,color:cinema.muted},
  starFull: {position:"absolute",fontSize:25,lineHeight:30,color:cinema.warm},
  starHalf: {position:"absolute",left:0,top:0,width:14,height:31,overflow:"hidden"},
  starLeft: {position:"absolute",left:0,top:0,bottom:0,width:"50%"},
  starRight: {position:"absolute",right:0,top:0,bottom:0,width:"50%"},
  ratingFooter: {marginTop:6,paddingHorizontal:3,flexDirection:"row",alignItems:"center",justifyContent:"space-between"},
  ratingValue: {fontSize:12,fontWeight:"900",color:cinema.text},
  ratingClear: {fontSize:11,fontWeight:"900",color:cinema.warm},
  noteInput: { minHeight: 74, borderWidth: 1, borderColor: cinema.line, backgroundColor: cinema.panel, borderRadius: 13, color: cinema.text, padding: 11, textAlignVertical: "top", fontSize: 15, fontFamily: cinema.body },
  editorPlatforms: {flexDirection:"row",flexWrap:"wrap",gap:7},
  editorPlatform: { width: "23.3%", minHeight: 57, borderRadius: 12, borderWidth: 1, borderColor: cinema.line, backgroundColor: cinema.panel, alignItems: "center", justifyContent: "center", paddingVertical: 5, paddingHorizontal: 2 },
  editorPlatformOff: {opacity:0.35},
  editorPlatformText: { marginTop: 3, fontSize: 10, color: cinema.muted, maxWidth: "96%", fontFamily: cinema.strong },
  save: { minHeight: 52, marginTop: 0, borderRadius: 15, backgroundColor: cinema.warm, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 7 },
  saveText: { fontSize: 17, color: cinema.background, fontFamily: cinema.strong },
  remove: {minHeight:48,marginTop:10,borderRadius:14,borderWidth:1,borderColor:cinema.danger,backgroundColor:cinema.dangerPanel,alignItems:"center",justifyContent:"center",flexDirection:"row",gap:7},
  removeText: { fontSize: 15, color: cinema.danger, fontFamily: cinema.strong },
  welcome: { flex: 1, backgroundColor: cinema.background, paddingHorizontal: 26, paddingTop: 76, paddingBottom: 34, justifyContent: "space-between", overflow: "hidden", alignItems: "center", paddingVertical: 35 },
  welcomeName: { fontSize: 47, letterSpacing: -1.2, color: cinema.text, lineHeight: 51, fontFamily: cinema.display },
  welcomeSub: { fontSize: 17, color: cinema.muted, marginTop: 7, textAlign: "center", fontFamily: cinema.body },
  welcomeButton: { minHeight: 55, borderRadius: 14, backgroundColor: cinema.warm, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, alignSelf: "stretch" },
  welcomeButtonText: { fontSize: 18, color: cinema.background, fontFamily: cinema.strong }
}));
