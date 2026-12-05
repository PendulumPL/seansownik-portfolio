import React, { useEffect, useMemo, useState } from "react";
import { Alert, AppState, FlatList, Image, Linking, Modal, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { getCinemaCities, getCinemaProgramme } from "./cinemaApi";
import { repertoireDays } from "./cinemaDates.mjs";
import { CinemaSafeArea, cinemaStyles, useCinema } from "./cinemaStyle";
import { MotionPressable as Pressable } from "./uiMotion";

const refreshInterval = 15 * 60 * 1000;
const initialCity = "lodz";

export function openCinemaLink(url, copy) {
  if (!url?.startsWith("https://")) return;
  return Linking.openURL(url).catch(() => Alert.alert(copy.cinema.linkError, copy.retryLater));
}

function Filter({ title, value, disabled, onPress, testID }) {
  const theme = useCinema();
  const styles = getStyles(theme);
  return <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={`${title}, ${value}`}
    accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} style={[styles.filter, disabled && styles.disabled]}>
    <View style={styles.filterCopy}>
      <Text style={styles.caption}>{title}</Text>
      <Text style={styles.strong}>{value}</Text>
    </View>
    <Ionicons name="chevron-down" size={16} color={theme.accent} />
  </Pressable>;
}

function FilterPicker({ picker, onClose, copy }) {
  const theme = useCinema();
  const styles = getStyles(theme);
  if (!picker) return null;
  return <Modal visible animationType="fade" onRequestClose={onClose}>
    <CinemaSafeArea style={styles.dialog}>
      <View style={styles.dialogHeader}>
        <Text accessibilityRole="header" style={[styles.filmTitle, styles.filterCopy]}>{picker.title}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={copy.back} onPress={onClose} style={styles.iconButton}>
          <Ionicons name="close" size={25} color={theme.text} />
        </Pressable>
      </View>
      <FlatList
        initialNumToRender={12}
        data={picker.options}
        keyExtractor={({ id }) => id}
        contentContainerStyle={styles.dialogOptions}
        renderItem={({ item }) => {
          const selected = picker.value === item.id;
          return <Pressable accessibilityRole="radio" accessibilityState={{ checked: selected }}
            onPress={() => { picker.select(item.id); onClose(); }} style={[styles.option, selected && styles.selectedOption]}>
            <Text style={[styles.strong, styles.filterCopy]}>{item.name}</Text>
            {selected && <Ionicons name="checkmark" size={20} color={theme.warm} />}
          </Pressable>;
        }}
      />
    </CinemaSafeArea>
  </Modal>;
}

function ProgrammeCard({ film, cinemas, selectedVenue, copy }) {
  const theme = useCinema();
  const styles = getStyles(theme);
  return <View style={styles.film}>
    <Pressable accessibilityRole="link" accessibilityLabel={copy.catalog.open(film.title)} style={styles.filmHeading}
      onPress={() => openCinemaLink(film.link, copy)}>
      <View style={styles.poster}>
        {film.poster ? <Image source={{ uri: film.poster }} style={styles.posterImage} />
          : <Ionicons name="film-outline" size={23} color={theme.accent} />}
      </View>
      <Text style={[styles.filmTitle, styles.filterCopy]}>{film.title}</Text>
    </Pressable>
    {film.screenings.filter((show) => !selectedVenue || show.cinema === selectedVenue).map(({ cinema, version, times }) => {
      const place = cinemas.get(cinema);
      if (!place) return null;
      return <View key={JSON.stringify([cinema, version])} style={styles.screening}>
        <View style={styles.screeningTitle}>
          <Pressable accessibilityRole="link" onPress={() => openCinemaLink(place.link, copy)}>
            <Text style={styles.strong}>{place.name}</Text>
          </Pressable>
          {version ? <Text style={styles.caption}>{version}</Text> : null}
        </View>
        <View style={styles.times}>
          {times.map(({ start, ticket }) => ticket?.startsWith("https://")
            ? <Pressable key={start} accessibilityRole="link" accessibilityLabel={`${start} · ${place.name} · ${film.title}`}
                onPress={() => openCinemaLink(ticket, copy)} style={[styles.time, styles.ticket]}>
                <Text style={styles.timeText}>{start}</Text><Ionicons name="open-outline" size={13} color={theme.warm} />
              </Pressable>
            : <View key={start} style={styles.time}><Text style={styles.timeText}>{start}</Text></View>)}
        </View>
      </View>;
    })}
  </View>;
}

export default function CinemaProgramme({ copy, today, active }) {
  const theme = useCinema();
  const styles = getStyles(theme);
  const labels = copy.cinema;
  const [cities, setCities] = useState([]);
  const [city, setCity] = useState(initialCity);
  const [pickedDay, setPickedDay] = useState("");
  const [venue, setVenue] = useState("");
  const [filter, setFilter] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [revision, setRevision] = useState(0);
  const ready = cities.length > 0;
  const days = repertoireDays(today);
  const date = days.includes(pickedDay) ? pickedDay : today;
  const programme = result?.city === city && result?.date === date ? result : null;
  const venues = programme?.cinemas ?? [];
  const cinemas = useMemo(() => new Map((programme?.cinemas ?? []).map((place) => [place.id, place])), [programme]);
  const selectedVenue = cinemas.has(venue) ? venue : "";
  const films = selectedVenue ? programme.films.filter((film) => film.screenings.some((show) => show.cinema === selectedVenue)) : (programme?.films ?? []);
  const calendar = new Intl.DateTimeFormat(copy.locale, { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" });
  const cityInfo = cities.find(({ id }) => id === city);
  const source = programme?.source ?? (cityInfo && `${cityInfo.origin}/cinema_program/by_movie?date=${date}`);
  const refresh = () => setRevision((value) => value + 1);

  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => {
      if (AppState.currentState === "active") setRevision((value) => value + 1);
    }, refreshInterval);
    return () => clearInterval(timer);
  }, [active]);

  useEffect(() => {
    if (!active) return;
    const controller = new AbortController();
    setError(false);
    setLoading(true);
    const timeout = setTimeout(() => {
      controller.abort();
      setLoading(false);
      setError(true);
    }, 20000);
    async function load() {
      try {
        if (!ready) {
          const directory = await getCinemaCities(controller.signal);
          if (controller.signal.aborted) return;
          const selected = directory.find(({ id }) => id === city) ?? directory[0];
          if (!selected) throw new Error("Missing cinema cities");
          setCity(selected.id);
          setCities(directory);
          return;
        }
        const next = await getCinemaProgramme(city, date, controller.signal);
        if (!controller.signal.aborted) setResult(next);
      } catch {
        if (!controller.signal.aborted) setError(true);
      } finally {
        clearTimeout(timeout);
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    load();
    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [active, ready, city, date, revision]);

  const dateOptions = days.map((day, index) => ({
    id: day, name: index === 0 ? labels.today : index === 1 ? labels.tomorrow : calendar.format(new Date(day + "T00:00:00Z"))
  }));
  const filters = {
    city: { title: labels.city, value: city, options: cities, select: (id) => { setCity(id); setVenue(""); } },
    day: { title: labels.day, value: date, options: dateOptions, select: (id) => { setPickedDay(id === today ? "" : id); setVenue(""); } },
    venue: { title: labels.venue, value: selectedVenue, options: [{ id: "", name: labels.allVenues }, ...venues], select: setVenue }
  };
  const updated = programme && new Date(programme.updatedAt).toLocaleTimeString(copy.locale, { timeZone: "Europe/Warsaw", hour: "2-digit", minute: "2-digit" });
  const header = <View style={styles.header}>
    <LinearGradient colors={theme.panelGradient} style={styles.controls}>
      <View style={styles.filters}>
        <Filter title={labels.city} value={cityInfo?.name || "Łódź"} disabled={!ready} testID="cinema-city" onPress={() => setFilter("city")} />
        <Filter title={labels.day} value={dateOptions.find(({ id }) => id === date).name} testID="cinema-date" onPress={() => setFilter("day")} />
        <Filter title={labels.venue} value={cinemas.get(selectedVenue)?.name || labels.allVenues}
          disabled={!venues.length} testID="cinema-venue" onPress={() => setFilter("venue")} />
      </View>
      <View style={styles.controlsFooter}>
        {source && <Pressable accessibilityRole="link" onPress={() => openCinemaLink(source, copy)} style={styles.link}>
          <Text style={styles.linkText}>{labels.repertoire}</Text>
          <Ionicons name="open-outline" size={15} color={theme.warm} />
        </Pressable>}
        <Pressable accessibilityRole="button" accessibilityLabel={labels.refresh} accessibilityState={{ disabled: loading }}
          disabled={loading} onPress={refresh} style={[styles.link, loading && styles.disabled]}>
          <Ionicons name="refresh-outline" size={17} color={theme.warm} />
          <Text style={styles.linkText}>{labels.refresh}</Text>
        </Pressable>
      </View>
    </LinearGradient>
    <View style={styles.summary} accessibilityLiveRegion="polite">
      <Text style={[styles.caption, styles.filterCopy]}>
        {loading ? labels.loadingShowtimes : error ? labels.programmeError : films.length ? copy.savedCount(films.length) : labels.programmeEmpty}
      </Text>
      {updated && <Text style={styles.caption}>{labels.refreshedAt(updated)}</Text>}
    </View>
  </View>;

  return <View style={[styles.screen, !active && styles.hidden]}>
    <FlatList data={films} keyExtractor={({ link }) => link} initialNumToRender={6}
      contentContainerStyle={styles.content} ListHeaderComponent={header}
      renderItem={({ item }) => <ProgrammeCard film={item} cinemas={cinemas} selectedVenue={selectedVenue} copy={copy} />}
    />
    <FilterPicker picker={active && filters[filter]} copy={copy} onClose={() => setFilter(null)} />
  </View>;
}

const getStyles = cinemaStyles((theme) => StyleSheet.create({
  screen: { flex: 1 },
  hidden: { display: "none" },
  content: { paddingHorizontal: 18, paddingBottom: 18, gap: 9 },
  header: { gap: 9 },
  controls: { gap: 8, padding: 10, borderRadius: 15, borderWidth: 1, borderColor: theme.line },
  filters: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
  filter: { flexGrow: 1, flexBasis: 132, minHeight: 48, padding: 8, borderRadius: 10, borderWidth: 1, borderColor: theme.line, backgroundColor: theme.background, flexDirection: "row", alignItems: "center", gap: 6 },
  filterCopy: { flex: 1, minWidth: 0 },
  disabled: { opacity: 0.6 },
  strong: { color: theme.text, fontSize: 16, fontFamily: theme.strong },
  caption: { color: theme.muted, fontSize: 14, fontFamily: theme.body },
  controlsFooter: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: 6 },
  link: { minHeight: 44, flexShrink: 1, flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 3 },
  linkText: { flexShrink: 1, color: theme.warm, fontSize: 15, fontFamily: theme.strong },
  summary: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  film: { padding: 10, borderRadius: 14, borderWidth: 1, borderColor: theme.line, backgroundColor: theme.panel },
  filmHeading: { flexDirection: "row", alignItems: "center", gap: 10 },
  filmTitle: { fontSize: 24, color: theme.text, fontFamily: theme.display },
  poster: { width: 58, height: 87, borderRadius: 8, overflow: "hidden", backgroundColor: theme.background, alignItems: "center", justifyContent: "center" },
  posterImage: { width: "100%", height: "100%" },
  screening: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.line, marginTop: 9, paddingTop: 8, gap: 6 },
  screeningTitle: { flexDirection: "row", flexWrap: "wrap", alignItems: "baseline", gap: 5 },
  times: { flexDirection: "row", flexWrap: "wrap", gap: 5 },
  time: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 7, backgroundColor: theme.background },
  timeText: { color: theme.warm, fontFamily: theme.strong, fontSize: 15, fontVariant: ["tabular-nums"] },
  ticket: { minHeight: 44, flexDirection: "row", alignItems: "center", gap: 4 },
  dialog: { flex: 1, backgroundColor: theme.background },
  dialogHeader: { flexDirection: "row", alignItems: "center", paddingHorizontal: 18, paddingVertical: 8, gap: 8 },
  iconButton: { width: 46, height: 46, borderRadius: 13, backgroundColor: theme.panel, alignItems: "center", justifyContent: "center" },
  dialogOptions: { paddingHorizontal: 18, paddingBottom: 18, gap: 7 },
  option: { minHeight: 48, flexDirection: "row", alignItems: "center", padding: 10, gap: 8, borderRadius: 10, borderWidth: 1, borderColor: theme.line, backgroundColor: theme.panel },
  selectedOption: { borderColor: theme.warm }
}));
