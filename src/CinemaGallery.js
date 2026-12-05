import React, { useRef } from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { cinemaStyles, useCinema } from "./cinemaStyle";
import { MotionPressable as Pressable } from "./uiMotion";
import { galleryDate } from "./sectionDate.mjs";
import { platformLabel } from "./platformCatalog";

const dateFormats = {
  "pl-PL": new Intl.DateTimeFormat("pl-PL", { day: "numeric", month: "short", year: "numeric" }),
  "en-US": new Intl.DateTimeFormat("en-US", { day: "numeric", month: "short", year: "numeric" })
};

export function GalleryTile({ item, copy, onOpen, onEdit, showStatus, rating, watchedNumber }) {
  const cinema = useCinema();
  const styles = getStyles(cinema);
  const poster = useRef(null);
  const initials = item.title.trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join("").toUpperCase();
  const platform = platformLabel(item.platform, copy);
  const date = galleryDate(item);
  return (
    <View style={styles.tile}>
      <Pressable accessibilityRole="button" accessibilityLabel={copy.catalog.open(item.title)} onPress={() => onOpen(item, poster)}>
        <View ref={poster} collapsable={false} style={styles.poster}>
          <Text style={styles.initials}>{initials}</Text>
          {item.poster ? <Image source={{ uri: item.poster }} fadeDuration={0} style={styles.art} /> : null}
          {item.status === "watched" && watchedNumber ? <Text style={[styles.badge, styles.number]}>{watchedNumber}</Text> : null}
          {rating ? <Text style={[styles.badge, styles.rating]}>★ {rating}</Text> : null}
        </View>
        <Text numberOfLines={2} style={styles.title}>{item.title}</Text>
      </Pressable>
      <View style={styles.row}>
        <View style={styles.metaGroup}>
          <Text numberOfLines={1} style={styles.meta}>{[item.year, platform === "Wszystkie" ? null : platform].filter(Boolean).join(" · ")}</Text>
          {showStatus ? <Text numberOfLines={1} style={styles.status}>{copy.statuses[item.status]}</Text> : null}
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={`${copy.edit} ${item.title}`} onPress={() => onEdit(item)} style={styles.edit}>
          <Ionicons name="ellipsis-horizontal" size={23} color={cinema.muted} />
        </Pressable>
      </View>
      {date && <Text style={styles.meta}>{copy[date.label]} {dateFormats[copy.locale].format(date.timestamp)}</Text>}
    </View>
  );
}

const getStyles = cinemaStyles((cinema) => StyleSheet.create({
  tile: { flex: 0.5, minWidth: 0, paddingBottom: 13 },
  poster: { aspectRatio: 2 / 3, borderRadius: 14, backgroundColor: cinema.panel, overflow: "hidden", alignItems: "center", justifyContent: "center" },
  art: { ...StyleSheet.absoluteFillObject, width: "100%", height: "100%" },
  badge: { position: "absolute", top: 7, borderRadius: 7, paddingHorizontal: 6, paddingVertical: 2, backgroundColor: cinema.background, color: cinema.warm, fontFamily: cinema.strong },
  number: { left: 7 },
  rating: { right: 7 },
  initials: { color: cinema.accent, fontSize: 36, fontFamily: cinema.display },
  title: { color: cinema.text, fontSize: 22, lineHeight: 24, letterSpacing: 0.35, fontFamily: cinema.display, marginTop: 7 },
  row: { flexDirection: "row", alignItems: "center", gap: 4 },
  metaGroup: { flex: 1, minWidth: 0 },
  meta: { color: cinema.muted, fontFamily: cinema.body, fontSize: 13 },
  status: { color: cinema.accent, fontFamily: cinema.body, fontSize: 13 },
  edit: { width: 44, minHeight: 44, alignItems: "center", justifyContent: "center" }
}));
