import React, { useState } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { cinemaStyles, useCinema } from "./cinemaStyle";
import { levelThresholds } from "./cinemaProgress.mjs";
import { MotionPressable as Pressable, useReducedMotion } from "./uiMotion";

export default function CinemaProgress({ progress, copy, avatar, quote }) {
  const cinema = useCinema();
  const styles = getStyles(cinema);
  const { points, level, next } = progress;
  const labels = copy.progress;
  const format = (number) => number.toLocaleString(copy.locale);
  const reduced = useReducedMotion();
  const [scale] = useState(() => new Animated.Value(1));
  const floor = levelThresholds[level];
  const filled = next === null ? 1 : (points - floor) / (next - floor);
  const animate = () => {
    scale.stopAnimation();
    scale.setValue(1);
    Animated.sequence([
      Animated.timing(scale, { toValue: 1.24, duration: 150, useNativeDriver: true }),
      Animated.spring(scale, { toValue: 1, friction: 3, useNativeDriver: true })
    ]).start();
  };

  return <View style={styles.card}>
    <View style={styles.row}>
      <Animated.View style={[styles.medal, { transform: [{ scale }] }]}>
        {avatar ?? <Ionicons name="ribbon-outline" size={24} color={cinema.warm} />}
      </Animated.View>
      <View style={styles.summary}>
        <Text style={styles.caption}>{labels.level(level)}</Text>
        <Text style={styles.rank}>{labels.ranks[level]}</Text>
      </View>
      <Text style={styles.score}>{labels.score(format(points), next === null ? null : format(next))}</Text>
    </View>
    <View accessibilityRole="progressbar" accessibilityLabel={labels.title}
      accessibilityValue={{ text: labels.score(format(points), next === null ? null : format(next)) }} style={styles.track}>
      <View style={[styles.fill, { width: `${filled * 100}%` }]} />
    </View>
    <Text style={styles.caption}>{next === null ? labels.maxLevel : labels.untilNext(format(next - points))}</Text>
    {quote && <Text style={styles.quote}>„{quote}”</Text>}
    {level > 0 && <Text style={styles.caption}>{labels.unlocked} · {labels.rewards.slice(1, level + 1).join(" · ")}</Text>}
    {next !== null && <Text style={styles.reward}>{labels.nextReward} · {labels.rewards[level + 1]}</Text>}
    <Text style={styles.caption}>{labels.rules}</Text>
    {avatar && level >= 4 && !reduced && <Pressable accessibilityRole="button" onPress={animate} style={styles.replay}>
      <Ionicons name="play-outline" size={16} color={cinema.accent} />
      <Text style={styles.replayText}>{labels.replay}</Text>
    </Pressable>}
  </View>;
}

const getStyles = cinemaStyles((cinema) => StyleSheet.create({
  card: { gap: 8, borderWidth: 1, borderColor: cinema.line, borderRadius: 18, padding: 13, marginBottom: 16, backgroundColor: cinema.panel },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 9, alignItems: "center" },
  medal: { width: 50, height: 50, borderRadius: 25, alignItems: "center", justifyContent: "center", backgroundColor: cinema.background },
  summary: { flexGrow: 1, flexShrink: 1 },
  caption: { color: cinema.muted, fontFamily: cinema.body, fontSize: 14 },
  rank: { color: cinema.text, fontFamily: cinema.display, fontSize: 23 },
  score: { color: cinema.warm, fontFamily: cinema.strong, fontSize: 16 },
  track: { height: 6, borderRadius: 3, backgroundColor: cinema.line, overflow: "hidden" },
  fill: { height: 6, backgroundColor: cinema.warm },
  quote: { color: cinema.text, fontFamily: cinema.body, fontSize: 16 },
  reward: { color: cinema.warm, fontFamily: cinema.strong, fontSize: 15 },
  replay: { minHeight: 44, flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start" },
  replayText: { color: cinema.accent, fontFamily: cinema.strong, fontSize: 15 }
}));
