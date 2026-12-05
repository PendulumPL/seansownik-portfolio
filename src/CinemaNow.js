import React, { useEffect, useMemo, useState } from "react";
import { AppState, Image, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { datedRepertoireUrl, timeUntilWarsawMidnight, warsawDay } from "./cinemaDates.mjs";
import CinemaProgramme, { openCinemaLink } from "./CinemaProgramme";
import { cinemaStyles, useCinema } from "./cinemaStyle";
import { getCinemaPremieres } from "./tmdb";
import { MotionPressable as Pressable, MotionView } from "./uiMotion";

const firstPageSize = 5;

export function openCinemaRepertoire(copy, date) {
  return openCinemaLink(datedRepertoireUrl(date), copy);
}

export default function CinemaNow({ copy, onOpen, premieresOnly = false }) {
  const cinema = useCinema();
  const styles = getStyles(cinema);
  const labels = copy.cinema;
  const [mode, setMode] = useState("programme");
  const [today, setToday] = useState(warsawDay);

  useEffect(() => {
    let timer;
    const refreshDay = () => {
      clearTimeout(timer);
      const now = new Date();
      setToday(warsawDay(now));
      timer = setTimeout(refreshDay, timeUntilWarsawMidnight(now));
    };
    refreshDay();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") refreshDay();
    });
    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, []);

  if (premieresOnly) return <CinemaPremieres copy={copy} onOpen={onOpen} today={today} />;
  return <View style={styles.screen}>
    <View style={styles.modes}>
      {[["programme", labels.showtimes], ["premieres", labels.premieres]].map(([key, title]) => {
        const selected = key === mode;
        return <Pressable key={key} testID={`cinema-mode-${key}`} accessibilityRole="tab"
          accessibilityState={{ selected }} onPress={() => setMode(key)} style={[styles.mode, selected && styles.activeMode]}>
          <Text style={[styles.filterText, selected && styles.activeModeText]}>{title}</Text>
        </Pressable>;
      })}
    </View>
    <CinemaProgramme active={mode === "programme"} copy={copy} today={today} />
    {mode === "premieres" && <CinemaPremieres copy={copy} onOpen={onOpen} today={today} />}
  </View>;
}

function CinemaPremieres({ copy, onOpen, today }) {
  const cinema = useCinema();
  const styles = getStyles(cinema);
  const labels = copy.cinema;
  const [expanded, setExpanded] = useState(false);
  const [loaded, setLoaded] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const releaseFormat = useMemo(() => new Intl.DateTimeFormat(copy.locale, {
    timeZone: "UTC", day: "numeric", month: "long", year: "numeric"
  }), [copy.locale]);
  const current = loaded?.day === today && loaded.language === copy.locale;
  const movies = loaded?.language === copy.locale ? loaded.movies : [];
  const visibleMovies = expanded ? movies : movies.slice(0, firstPageSize);

  useEffect(() => {
    const controller = new AbortController();
    setFailed(false);
    const timeout = setTimeout(() => {
      setFailed(true);
      controller.abort();
    }, 15000);
    getCinemaPremieres(today, { language: copy.locale, untitled: copy.untitled, signal: controller.signal })
      .then((movies) => {
        if (!controller.signal.aborted) setLoaded({ day: today, language: copy.locale, movies });
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      })
      .finally(() => clearTimeout(timeout));
    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [today, copy.locale, copy.untitled, attempt]);

  return (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.premiereHeader}>
        <Text accessibilityRole="header" style={styles.premiereHeading}>{labels.premieres}</Text>
        <Text style={styles.caption}>{labels.period}</Text>
      </View>
      {!current && <Text accessibilityLiveRegion="polite" style={styles.caption}>
        {failed ? (movies.length ? labels.stale : labels.unavailable) : copy.loading}
      </Text>}
      {failed && <Pressable accessibilityRole="button" onPress={() => setAttempt((previous) => previous + 1)} style={styles.more}>
        <Text style={styles.filterText}>{labels.retry}</Text>
      </Pressable>}
      {current && movies.length === 0 && <Text style={styles.caption}>{labels.empty}</Text>}
      <MotionView motionKey={loaded?.day} style={styles.films}>
        {visibleMovies.map(({ item, day, rating }) => {
          const ratingText = rating && labels.audienceRating(
            rating.average.toFixed(1).replace(".", copy.decimalSeparator),
            rating.count.toLocaleString(copy.locale)
          );
          const openLabel = copy.catalog.open(item.title);
          const dateText = labels.premiereDate(releaseFormat.format(new Date(day + "T00:00:00Z")));
          return <Pressable key={item.id} testID={item.id} accessibilityRole="button" accessibilityLabel={[openLabel, dateText, ratingText].filter(Boolean).join(". ")} onPress={() => onOpen({
            ...item, platform: "Kino", info: labels.addedFromCinema
          })} style={styles.film}>
            <LinearGradient colors={cinema.panelGradient} style={styles.poster}>
              <Text maxFontSizeMultiplier={1.4} style={styles.initials}>{item.title.trim().slice(0, 1)}</Text>
              {item.poster && <Image source={{ uri: item.poster }} style={styles.posterImage} />}
            </LinearGradient>
            <View style={styles.filmCopy}>
              <Text style={styles.filmTitle}>{item.title}</Text>
              <Text style={styles.caption}>{dateText}</Text>
              {ratingText && <Text style={styles.audience}>★ {ratingText}</Text>}
            </View>
            <Ionicons name="chevron-forward" size={18} color={cinema.accent} />
          </Pressable>;
        })}
      </MotionView>
      {movies.length > firstPageSize && <Pressable testID="cinema-more" accessibilityRole="button" accessibilityState={{ expanded }} style={styles.more} onPress={() => setExpanded(!expanded)}>
        <Text style={styles.filterText}>{expanded ? labels.less : labels.more}</Text>
      </Pressable>}
    </ScrollView>
  );
}

const getStyles = cinemaStyles((cinema) => StyleSheet.create({
  screen: { flex: 1 },
  modes: { paddingHorizontal: 18, paddingBottom: 9, flexDirection: "row", flexWrap: "wrap", gap: 7 },
  mode: { minHeight: 44, paddingHorizontal: 12, paddingVertical: 6, justifyContent: "center", borderRadius: 10, borderWidth: 1, borderColor: cinema.line, backgroundColor: cinema.background },
  activeMode: { borderColor: cinema.warm, backgroundColor: cinema.warm },
  activeModeText: { color: cinema.background },
  content: { paddingHorizontal: 18, paddingBottom: 18, gap: 11 },
  premiereHeader: { marginTop: 12, gap: 2 },
  premiereHeading: { fontSize: 29, color: cinema.text, fontFamily: cinema.display },
  filterText: { fontSize: 16, textAlign: "center", fontFamily: cinema.strong, color: cinema.muted },
  caption: { fontSize: 14, color: cinema.muted, fontFamily: cinema.body },
  audience: { fontSize: 14, color: cinema.warm, fontFamily: cinema.strong, marginTop: 3 },
  films: { gap: 8 },
  film: { minHeight: 66, flexDirection: "row", alignItems: "center", gap: 9, padding: 8, borderRadius: 13, borderWidth: 1, borderColor: cinema.line, backgroundColor: cinema.panel },
  poster: { width: 54, height: 81, justifyContent: "center", alignItems: "center", borderRadius: 7, overflow: "hidden" },
  posterImage: { position: "absolute", width: "100%", height: "100%" },
  initials: { color: cinema.text, fontSize: 16, fontFamily: cinema.display },
  filmCopy: { flex: 1, minWidth: 0 },
  filmTitle: { fontSize: 22, color: cinema.text, fontFamily: cinema.display },
  more: { minHeight: 46, alignItems: "center", justifyContent: "center", padding: 8, borderWidth: 1, borderColor: cinema.line, borderRadius: 13 }
}));
