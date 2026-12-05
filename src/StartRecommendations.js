import React, { useEffect, useRef, useState } from "react";
import { AppState, Image, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { cinemaStyles, useCinema } from "./cinemaStyle";
import { warsawDay } from "./cinemaDates.mjs";
import { getStartMoviePicks, hasTmdbToken } from "./tmdb";
import { MotionPressable as Pressable } from "./uiMotion";
import { drawMovie } from "./watchlistDraw.mjs";

export default function StartRecommendations({ library, copy, onOpen, style }) {
  const cinema = useCinema();
  const styles = getStyles(cinema);
  const [day, setDay] = useState(warsawDay);
  const [attempt, setAttempt] = useState(0);
  const [request, setRequest] = useState(null);
  const previous = useRef(null);
  const { locale, untitled } = copy;
  const labels = copy.catalog;

  useEffect(() => {
    const refreshDay = () => setDay(warsawDay());
    const timer = setInterval(refreshDay, 60000);
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") refreshDay();
    });
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    if (!hasTmdbToken) return;
    const controller = new AbortController();
    const key = { library, day, locale, attempt };
    const fail = () => setRequest({ ...key, error: true });
    const timeout = setTimeout(() => {
      controller.abort();
      fail();
    }, 12000);
    getStartMoviePicks(library, day, { language: locale, untitled, signal: controller.signal })
      .then((picks) => {
        if (!controller.signal.aborted) setRequest({ ...key, picks });
      })
      .catch(() => {
        if (!controller.signal.aborted) fail();
      })
      .finally(() => clearTimeout(timeout));
    return () => {
      controller.abort();
      clearTimeout(timeout);
    };
  }, [library, day, locale, untitled, attempt]);

  if (!hasTmdbToken) return null;
  const current = request?.library === library && request.day === day &&
    request.locale === locale && request.attempt === attempt ? request : null;
  const picks = current?.picks;
  const titles = picks?.titles ?? [];
  const open = (title) => {
    previous.current = title.id;
    onOpen(title);
  };

  return <LinearGradient colors={cinema.highlightGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={style}>
    <Text accessibilityRole="header" style={styles.heading}>{picks?.personal ? labels.recommendations : labels.todayPicks}</Text>
    <Text style={styles.caption}>{picks?.personal ? labels.recommendationsCaption : labels.todayPicksCaption}</Text>
    {!current && <Text accessibilityLiveRegion="polite" style={styles.caption}>{labels.recommendationsLoading}</Text>}
    {current?.error && <>
      <Text accessibilityLiveRegion="polite" style={styles.caption}>{labels.loadError}</Text>
      <Pressable accessibilityRole="button" onPress={() => setAttempt((value) => value + 1)} style={styles.action}>
        <Text style={styles.actionText}>{copy.tryAgain}</Text>
      </Pressable>
    </>}
    {picks && !titles.length && <Text style={styles.caption}>{labels.noRecommendations}</Text>}
    {titles.length > 0 && <>
      <View style={styles.row}>
        {titles.slice(0, 3).map((title) => <Pressable key={title.id} testID={`start-pick-${title.id}`}
          accessibilityRole="button" accessibilityLabel={copy.catalog.open(title.title)} onPress={() => open(title)} style={styles.tile}>
          <View style={styles.poster}>
            <Text numberOfLines={3} style={styles.fallbackTitle}>{title.title}</Text>
            {title.poster && <Image source={{ uri: title.poster }} style={styles.art} fadeDuration={0} />}
          </View>
          <Text numberOfLines={2} style={styles.title}>{title.title}</Text>
        </Pressable>)}
      </View>
      <Pressable accessibilityRole="button" onPress={() => open(drawMovie(titles, previous.current) || titles[0])} style={styles.action}>
        <Ionicons name="sparkles-outline" size={20} color={cinema.accent} />
        <Text style={styles.actionText}>{labels.drawRecommendation}</Text>
      </Pressable>
    </>}
  </LinearGradient>;
}

const getStyles = cinemaStyles((cinema) => StyleSheet.create({
  heading: { color: cinema.text, fontFamily: cinema.display, fontSize: 26, lineHeight: 28 },
  caption: { color: cinema.muted, fontFamily: cinema.body, fontSize: 16, lineHeight: 21 },
  row: { flexDirection: "row", gap: 8, marginVertical: 3 },
  tile: { flex: 1, minWidth: 0, maxWidth: "33.33%", gap: 5 },
  poster: { aspectRatio: 2 / 3, borderRadius: 10, overflow: "hidden", backgroundColor: cinema.panel, alignItems: "center", justifyContent: "center" },
  art: { ...StyleSheet.absoluteFillObject, width: "100%", height: "100%" },
  fallbackTitle: { color: cinema.accent, textAlign: "center", fontSize: 15, fontFamily: cinema.strong, paddingHorizontal: 5 },
  title: { color: cinema.text, fontFamily: cinema.strong, fontSize: 14, lineHeight: 17 },
  action: { minHeight: 48, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderRadius: 13, borderColor: cinema.line, borderWidth: 1, padding: 9 },
  actionText: { color: cinema.accent, fontSize: 17, textAlign: "center", fontFamily: cinema.strong, flexShrink: 1 }
}));
