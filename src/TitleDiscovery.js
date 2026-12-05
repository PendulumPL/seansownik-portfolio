import React, { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Animated, Image, Linking, ScrollView, StyleSheet, Text, View } from "react-native";
import { MotionPressable as Pressable, MotionView } from "./uiMotion";
import { openCinemaRepertoire } from "./CinemaNow";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { getSeasonEpisodes, getTitleDetails, getWatchProviders, searchTitles } from "./tmdb";
import { catalogTitle } from "./discovery.mjs";
import { findDuplicate } from "./duplicates.mjs";
import { cinemaStyles, useCinema } from "./cinemaStyle";
import { usePosterColor } from "./posterColors";
import { platformLabel } from "./platformCatalog";
import { supportsCatalogTranslation, translateCatalogDescription, translateDescription } from "./descriptionTranslation";

function useCatalog(load) {
  const [state, setState] = useState({ data: null, error: false });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!load) return;
    const controller = new AbortController();
    setState({ data: null, error: false });
    load(controller.signal).then(
      (data) => { if (!controller.signal.aborted) setState({ data, error: false }); },
      () => { if (!controller.signal.aborted) setState({ data: null, error: true }); }
    );
    return () => controller.abort();
  }, [load, attempt]);
  return { ...state, retry: () => setAttempt((value) => value + 1) };
}

function RequestStatus({ query, copy }) {
  const cinema = useCinema();
  const styles = getStyles(cinema);
  return query.error ? (
    <View style={styles.state}>
      <Text style={styles.muted}>{copy.catalog.loadError}</Text>
      <Pressable accessibilityRole="button" onPress={query.retry} style={styles.link}>
        <Text style={styles.linkText}>{copy.tryAgain}</Text>
      </Pressable>
    </View>
  ) : <ActivityIndicator accessibilityLabel={copy.loading} style={styles.state} color={cinema.accent} />;
}

function TitleArt({ item }) {
  const cinema = useCinema();
  const styles = getStyles(cinema);
  return item.poster
    ? <Image source={{ uri: item.poster }} style={styles.poster} />
    : <View style={[styles.poster, styles.posterFallback]}><Ionicons name="film-outline" size={19} color={cinema.muted} /></View>;
}

function ResultList({ titles, copy, onSelect }) {
  const cinema = useCinema();
  const styles = getStyles(cinema);
  return titles.map((item) => (
    <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={copy.catalog.open(item.title)} onPress={() => onSelect(item)} style={styles.result}>
      <TitleArt item={item} />
      <View style={styles.resultCopy}>
        <Text style={styles.resultTitle}>{item.title}</Text>
        <Text style={styles.muted}>{(copy.mediaTypes[item.type] || item.type) + (item.year ? ` · ${item.year}` : "")}</Text>
      </View>
      <Ionicons name="chevron-forward" size={22} color={cinema.warm} />
    </Pressable>
  ));
}

function Description({ overview, english, copy, translateDescriptions, catalogPath }) {
  const cinema = useCinema();
  const styles = getStyles(cinema);
  const [shownTranslation, setShownTranslation] = useState(null);
  const [showOriginal, setShowOriginal] = useState(false);
  const [remoteTranslation, setRemoteTranslation] = useState(null);
  const [remoteStatus, setRemoteStatus] = useState(null);
  const remoteRequest = useRef(null);
  useEffect(() => () => {
    remoteRequest.current?.abort();
    remoteRequest.current = null;
  }, []);

  const translateRemotely = async () => {
    if (remoteRequest.current) return;
    const request = new AbortController();
    remoteRequest.current = request;
    setRemoteStatus("loading");
    const timeout = setTimeout(() => request.abort(), 12000);
    try {
      const translation = await translateCatalogDescription(catalogPath, request.signal);
      if (!request.signal.aborted) {
        setRemoteTranslation(translation);
        setShowOriginal(false);
        setRemoteStatus(null);
      }
    } catch {
      if (remoteRequest.current === request) setRemoteStatus("error");
    } finally {
      clearTimeout(timeout);
      if (remoteRequest.current === request) remoteRequest.current = null;
    }
  };
  useEffect(() => {
    if (!translateDescriptions || !english || !overview) return;
    let active = true;
    setShowOriginal(false);
    translateDescription(overview).then((text) => {
      if (active && text) setShownTranslation({ overview, text });
    }).catch(() => {});
    return () => { active = false; };
  }, [translateDescriptions, english, overview]);
  const remoteAvailable = supportsCatalogTranslation && english && overview && catalogPath && copy.locale === "pl-PL";
  const localTranslation = translateDescriptions && english && shownTranslation?.overview === overview ? shownTranslation?.text : null;
  const translation = remoteTranslation?.text ?? localTranslation;
  return <>
    {translation && !showOriginal
      ? remoteTranslation ? remoteTranslation.source === "deepl" && <Text style={styles.muted}>{copy.catalog.deeplCredit}</Text>
        : <Image source={require("../assets/google-translate-attribution.png")} resizeMode="contain" accessible accessibilityLabel="Powered by Google Translate" style={styles.translationCredit} />
      : english && <Text style={styles.muted}>{copy.catalog.english}</Text>}
    <Text style={styles.description}>{(showOriginal ? overview : translation || overview) || copy.catalog.noOverview}</Text>
    {translation && <Pressable accessibilityRole="button" onPress={() => setShowOriginal((current) => !current)} style={styles.link}>
      <Text style={styles.linkText}>{showOriginal ? copy.catalog.showTranslation : copy.catalog.showOriginal}</Text>
    </Pressable>}
    {remoteAvailable && !remoteTranslation && <Pressable accessibilityRole="button" disabled={remoteStatus === "loading"} onPress={translateRemotely} style={styles.link}>
      <Text style={styles.linkText}>{remoteStatus === "loading" ? copy.loading : copy.catalog.deeplTranslate}</Text>
    </Pressable>}
    {remoteStatus === "error" && <Text accessibilityLiveRegion="polite" style={styles.muted}>{copy.catalog.deeplUnavailable}</Text>}
  </>;
}

function EpisodeList({ id, season, copy, translateDescriptions }) {
  const cinema = useCinema();
  const styles = getStyles(cinema);
  const fetchEpisodes = useCallback((signal) => getSeasonEpisodes(id, season, { language: copy.locale, signal }), [id, season, copy.locale]);
  const query = useCatalog(fetchEpisodes);
  if (!query.data) return <RequestStatus query={query} copy={copy} />;
  if (!query.data.length) return <Text style={styles.muted}>{copy.catalog.noEpisodes}</Text>;
  return <MotionView>{query.data.map((episode) => (
    <View key={episode.number} style={styles.episode}>
      <Text accessibilityRole="header" style={styles.resultTitle}>{copy.catalog.episode(episode.number, episode.name)}</Text>
      <Description key={copy.locale} overview={episode.overview} english={episode.english} copy={copy} translateDescriptions={translateDescriptions}
        catalogPath={`tv/${id}/${season}/${episode.number}`} />
    </View>
  ))}</MotionView>;
}

function Seasons({ id, numbers, copy, translateDescriptions }) {
  const cinema = useCinema();
  const styles = getStyles(cinema);
  const [season, chooseSeason] = useState(null);
  return <>
    <Text accessibilityRole="header" style={styles.sectionTitle}>{copy.catalog.episodes}</Text>
    {!numbers.length ? <Text style={styles.muted}>{copy.catalog.noEpisodes}</Text> : <>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.seasons}>
        {numbers.map((number) => (
          <Pressable key={number} accessibilityRole="button" accessibilityState={{ selected: season === number }} onPress={() => chooseSeason(number)} style={[styles.season, season === number && styles.seasonSelected]}>
            <Text style={[styles.seasonText, season === number && styles.seasonTextSelected]}>{copy.catalog.season(number)}</Text>
          </Pressable>
        ))}
      </ScrollView>
      {season !== null && <EpisodeList key={season} id={id} season={season} copy={copy} translateDescriptions={translateDescriptions} />}
    </>}
  </>;
}

function TitleOverview({ item, copy, posterRef, reduced, runtime }) {
  const cinema = useCinema();
  const styles = getStyles(cinema);
  const light = usePosterColor(item.poster);
  const opacity = useRef(new Animated.Value(reduced ? 1 : 0)).current;
  useEffect(() => {
    if (reduced) { opacity.setValue(1); return; }
    const animation = Animated.timing(opacity, { toValue: 1, duration: 440, useNativeDriver: true, isInteraction: false });
    animation.start();
    return () => animation.stop();
  }, [opacity, reduced]);
  const platform = platformLabel(item.platform, copy);
  const meta = [copy.mediaTypes[item.type] || item.type, item.year, runtime ? copy.drawMinutes(runtime) : null, platform === "Wszystkie" ? null : platform].filter(Boolean).join(" · ");
  return <View style={[styles.titleCard, !item.poster && styles.titleWithoutPoster]}>
    <View ref={posterRef} collapsable={false} style={StyleSheet.absoluteFillObject}>
      {item.poster ? <Image source={{ uri: item.poster }} fadeDuration={0} style={styles.heroArt} /> : null}
    </View>
    <LinearGradient colors={[`${cinema.background}13`, `${cinema.background}54`, `${cinema.background}BB`, cinema.background]} locations={[0, 0.42, 0.72, 1]} style={StyleSheet.absoluteFillObject} />
    <Animated.View pointerEvents="none" style={[styles.light, { opacity }]}>
      <LinearGradient colors={[`${light}00`, `${light}B0`, cinema.background]} locations={[0, 0.51, 1]} style={StyleSheet.absoluteFillObject} />
    </Animated.View>
    <View style={styles.titleText}>
      {copy.statuses[item.status] && <Text style={styles.heroStatus}>{copy.statuses[item.status]}</Text>}
      <Text accessibilityRole="header" style={styles.title}>{item.title}</Text>
      {meta ? <Text style={styles.heroMeta}>{meta}</Text> : null}
      {item.because ? <Text style={styles.reason}>{copy.catalog.because(item.because)}</Text> : null}
    </View>
  </View>;
}

function StreamingAvailability({ id, type, copy }) {
  const cinema = useCinema();
  const styles = getStyles(cinema);
  const labels = copy.streaming;
  const load = useCallback((signal) => getWatchProviders({ id, type }, signal), [type, id]);
  const query = useCatalog(load);
  const categories = ["subscription", "free", "rent", "buy"].filter((key) => query.data?.[key].length);
  return <View style={styles.streaming}>
    <Text accessibilityRole="header" style={styles.streamingHeading} testID="watch-providers-heading">{labels.title}</Text>
    {!categories.length
      ? <Text style={styles.muted} accessibilityLiveRegion="polite">
          {query.error ? labels.error : query.data ? labels.empty : labels.loading}
        </Text>
      : <>
        {categories.map((key) => <View key={key} style={styles.streamingGroup}>
          <Text style={styles.muted}>{labels[key]}</Text>
          <View style={styles.streamingChips}>
            {query.data[key].map((provider) => <View key={provider.id} style={styles.streamingChip}>
              {provider.logo && <Image source={{ uri: provider.logo }} style={styles.providerLogo} />}
              <Text style={styles.providerName}>{provider.name}</Text>
            </View>)}
          </View>
        </View>)}
        <Text style={styles.muted}>{labels.credit}</Text>
        {query.data.link && <Pressable accessibilityRole="link" style={styles.streamingLink}
          onPress={() => Linking.openURL(query.data.link).catch(() => {})}>
          <Text style={styles.linkText}>{labels.offers}</Text>
          <Ionicons name="open-outline" size={16} color={cinema.accent} />
        </Pressable>}
      </>}
    {query.error && <Pressable accessibilityRole="button" onPress={query.retry} style={styles.streamingLink}>
      <Text style={styles.linkText}>{copy.tryAgain}</Text>
    </Pressable>}
  </View>;
}

function CatalogDetails({ item, reference, copy, actions, onOpen, posterRef, reduced, translateDescriptions }) {
  const cinema = useCinema();
  const styles = getStyles(cinema);
  const { id, type } = reference;
  const fetchDetails = useCallback((signal) => getTitleDetails({ id, type }, { signal, language: copy.locale, untitled: copy.untitled }), [id, type, copy]);
  const query = useCatalog(fetchDetails);
  const overview = query.data?.overview || item.overview;
  return <>
    <TitleOverview item={item} copy={copy} posterRef={posterRef} reduced={reduced} runtime={query.data?.runtime} />
    {actions}
    {(overview || query.data) && <>
      <Text accessibilityRole="header" style={styles.sectionTitle}>{copy.catalog.overview}</Text>
      <Description key={`${copy.locale}/${type}/${id}`} overview={overview} english={query.data?.english} copy={copy} translateDescriptions={translateDescriptions}
        catalogPath={`${type}/${id}`} />
    </>}
    {item.note ? <><Text accessibilityRole="header" style={styles.sectionTitle}>{copy.note}</Text><Text style={styles.description}>{item.note}</Text></> : null}
    <StreamingAvailability key={`${type}/${id}`} id={id} type={type} copy={copy} />
    {query.data ? <>
      {type === "tv" && <Seasons id={id} numbers={query.data.seasons} copy={copy} translateDescriptions={translateDescriptions} />}
      <Text accessibilityRole="header" style={styles.sectionTitle}>{copy.catalog.similar}</Text>
      {query.data.similar.length ? <ResultList titles={query.data.similar} copy={copy} onSelect={onOpen} /> : <Text style={styles.muted}>{copy.catalog.noSimilar}</Text>}
    </> : <RequestStatus query={query} copy={copy} />}
  </>;
}

function ManualDetails({ item, copy, actions, onOpen, posterRef, reduced }) {
  const cinema = useCinema();
  const styles = getStyles(cinema);
  const [search, setSearch] = useState(false);
  const fetchMatches = useCallback((signal) => searchTitles(item.title, { signal, language: copy.locale, untitled: copy.untitled }), [item.title, copy]);
  const query = useCatalog(search ? fetchMatches : null);
  return <>
    <TitleOverview item={item} copy={copy} posterRef={posterRef} reduced={reduced} />
    {actions}
    <Description overview={item.overview} copy={copy} />
    {item.note ? <><Text accessibilityRole="header" style={styles.sectionTitle}>{copy.note}</Text><Text style={styles.description}>{item.note}</Text></> : null}
    {search ? (query.data ? <>
      <Text accessibilityRole="header" style={styles.sectionTitle}>{copy.catalog.chooseMatch}</Text>
      {query.data.length ? <ResultList titles={query.data} copy={copy} onSelect={onOpen} /> : <Text style={styles.muted}>{copy.catalog.noMatches}</Text>}
    </> : <RequestStatus query={query} copy={copy} />) : (
      <Pressable accessibilityRole="button" onPress={() => setSearch(true)} style={styles.link}>
        <Text style={styles.linkText}>{copy.catalog.find}</Text>
      </Pressable>
    )}
  </>;
}

export default function TitleDiscovery({ item, library, copy, onBack, onOpen, onEdit, onInvite, posterRef, reduced, translateDescriptions }) {
  const cinema = useCinema();
  const styles = getStyles(cinema);
  const saved = findDuplicate(library, item);
  const shown = saved ? { ...item, ...saved, poster: saved.poster || item.poster } : item;
  const reference = catalogTitle(item) || catalogTitle(shown);
  const actions = <View style={styles.actions}>
    <Pressable accessibilityRole="button" onPress={() => onEdit(item)} style={[styles.action, styles.primary]}>
      <Ionicons name={saved ? "create-outline" : "bookmark-outline"} size={19} color={cinema.background} />
      <Text style={styles.primaryLabel}>{saved ? copy.catalog.editSaved : copy.catalog.addToList}</Text>
    </Pressable>
    <Pressable accessibilityRole="button" onPress={() => onInvite(shown)} style={[styles.action, styles.secondary]}>
      <Ionicons name="ticket-outline" size={19} color={cinema.accent} />
      <Text style={styles.linkText}>{copy.catalog.invite}</Text>
    </Pressable>
    {String(item.id).startsWith("cinema-") && <Pressable accessibilityRole="link" onPress={() => openCinemaRepertoire(copy)} style={[styles.action, styles.secondary]}>
      <Ionicons name="open-outline" size={19} color={cinema.accent} />
      <Text style={styles.linkText}>{copy.cinema.repertoire}</Text>
    </Pressable>}
  </View>;
  return (
      <View style={styles.screen}>
        <LinearGradient colors={cinema.headerGradient} style={styles.header}>
          <Pressable accessibilityRole="button" accessibilityLabel={copy.back} onPress={onBack} style={styles.back}>
            <Ionicons name="arrow-back" size={23} color={cinema.text} />
          </Pressable>
          <Text accessibilityRole="header" style={styles.heading}>{reference?.type === "tv" ? copy.catalog.seriesDetails : copy.catalog.details}</Text>
        </LinearGradient>
        <ScrollView contentContainerStyle={styles.content}>
          {reference
            ? <CatalogDetails item={shown} reference={reference} copy={copy} actions={actions} onOpen={onOpen} posterRef={posterRef} reduced={reduced}
              translateDescriptions={translateDescriptions} />
            : <ManualDetails item={shown} copy={copy} actions={actions} onOpen={onOpen} posterRef={posterRef} reduced={reduced} />}
        </ScrollView>
      </View>
  );
}

const getStyles = cinemaStyles((cinema) => StyleSheet.create({
  streaming: { borderWidth: 1, borderColor: cinema.line, borderRadius: 13, backgroundColor: cinema.panel, padding: 11, marginTop: 16, gap: 8 },
  streamingHeading: { color: cinema.text, fontSize: 24, fontFamily: cinema.display },
  streamingGroup: { gap: 4 },
  streamingChips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  streamingChip: { maxWidth: "100%", flexDirection: "row", alignItems: "center", gap: 5, paddingVertical: 4, paddingHorizontal: 6, borderWidth: 1, borderColor: cinema.line, borderRadius: 8 },
  providerLogo: { width: 23, height: 23, borderRadius: 4 },
  providerName: { flexShrink: 1, color: cinema.text, fontSize: 14, fontFamily: cinema.strong },
  streamingLink: { flexDirection: "row", alignItems: "center", alignSelf: "flex-start", gap: 7, minHeight: 44 },
  translationCredit: { width: 140, height: 23, alignSelf: "flex-start", backgroundColor: "#FFFFFF", borderRadius: 4, marginBottom: 6 },
  screen: { flex: 1, backgroundColor: cinema.background },
  header: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 8 },
  back: { width: 46, height: 46, borderRadius: 23, backgroundColor: cinema.panel, alignItems: "center", justifyContent: "center" },
  heading: { flex: 1, color: cinema.text, fontSize: 23, fontFamily: cinema.display },
  content: { padding: 16, paddingBottom: 28 },
  titleCard: { minHeight: 315, overflow: "hidden", justifyContent: "flex-end", backgroundColor: cinema.panel, marginTop: -16, marginHorizontal: -16 },
  titleWithoutPoster: { minHeight: 176 },
  heroArt: { width: "100%", height: "100%" },
  light: { position: "absolute", left: 0, right: 0, bottom: 0, height: "65%" },
  titleText: { paddingHorizontal: 16, paddingBottom: 14, paddingTop: 8 },
  heroStatus: { color: cinema.warm, fontFamily: cinema.strong, fontSize: 13, marginBottom: 4 },
  heroMeta: { color: cinema.muted, fontFamily: cinema.body, fontSize: 15, marginTop: 4 },
  title: { fontSize: 40, lineHeight: 43, fontFamily: cinema.display, color: cinema.text, textShadowColor: cinema.background, textShadowRadius: 6, textShadowOffset: { width: 0, height: 2 } },
  poster: { width: 38, height: 57, borderRadius: 7, backgroundColor: cinema.line },
  posterFallback: { alignItems: "center", justifyContent: "center" },
  description: { fontSize: 16, lineHeight: 23, color: cinema.muted, fontFamily: cinema.body },
  muted: { color: cinema.muted, fontSize: 13, marginTop: 3, fontFamily: cinema.body },
  sectionTitle: { color: cinema.text, fontSize: 23, fontFamily: cinema.display, marginTop: 16, marginBottom: 8 },
  result: { flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 14, backgroundColor: cinema.panel, padding: 8, marginBottom: 8 },
  resultCopy: { flex: 1, minWidth: 0 },
  resultTitle: { color: cinema.text, fontSize: 16, fontFamily: cinema.strong },
  reason: { color: cinema.accent, fontSize: 13, marginTop: 4, fontFamily: cinema.body },
  seasons: { gap: 8, paddingBottom: 8 },
  season: { minHeight: 44, justifyContent: "center", borderBottomWidth: 2, borderBottomColor: cinema.line, paddingHorizontal: 13 },
  seasonSelected: { borderBottomColor: cinema.warm },
  seasonText: { fontFamily: cinema.strong, color: cinema.muted },
  seasonTextSelected: { color: cinema.warm },
  episode: { backgroundColor: cinema.panel, borderRadius: 14, padding: 12, gap: 4, marginBottom: 8 },
  state: { paddingVertical: 14 },
  link: { alignSelf: "flex-start", minHeight: 44, justifyContent: "center", paddingVertical: 8 },
  linkText: { color: cinema.accent, fontFamily: cinema.strong, fontSize: 15 },
  actions: { gap: 8, marginTop: 6 },
  action: { minHeight: 48, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingHorizontal: 9, paddingVertical: 8, borderRadius: 13 },
  primary: { backgroundColor: cinema.warm },
  primaryLabel: { color: cinema.background, fontFamily: cinema.strong, fontSize: 17, flexShrink: 1 },
  secondary: { borderWidth: 1, borderColor: cinema.line }
}));
