import React, { useEffect, useRef, useState } from "react";
import { Image, Keyboard, StyleSheet, Text, TextInput, View } from "react-native";
import { MotionPressable as Pressable } from "./uiMotion";
import { Ionicons } from "@expo/vector-icons";
import * as Sharing from "expo-sharing";
import { captureRef, releaseCapture } from "react-native-view-shot";
import { formatTicketTime, isTicketTimeValid } from "./ticketTime.mjs";
import { cinemaStyles, useCinema } from "./cinemaStyle";

export default function TicketComposer({ movie, buddy, avatar, stamp, copy, accentColor, onBack }) {
  const cinema = useCinema();
  const styles = getStyles(cinema);
  const ticket = copy.ticket;
  const card = useRef(null);
  const sharing = useRef(false);
  const mounted = useRef(true);
  const [time, setTime] = useState("");
  const [posterState, setPosterState] = useState(movie.poster ? "loading" : "fallback");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const validTime = isTicketTimeValid(time);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  useEffect(() => {
    if (posterState !== "loading") return;
    const timer = setTimeout(() => setPosterState("fallback"), 4500);
    return () => clearTimeout(timer);
  }, [posterState]);

  const share = async () => {
    if (sharing.current || posterState === "loading" || !validTime) return;
    sharing.current = true;
    setBusy(true);
    setError(null);
    Keyboard.dismiss();
    let image;
    try {
      if (!await Sharing.isAvailableAsync()) throw new Error("Sharing unavailable");
      if (!mounted.current) return;
      image = await captureRef(card, { format: "png", result: "tmpfile" });
      if (!mounted.current) { releaseCapture(image); return; }
      await Sharing.shareAsync(image, { mimeType: "image/png", dialogTitle: ticket.share, UTI: "public.png" });
    } catch {
      if (image) releaseCapture(image);
      if (mounted.current) setError(ticket.shareError);
    } finally {
      sharing.current = false;
      if (mounted.current) setBusy(false);
    }
  };

  return <>
    <View style={styles.header}>
      <Pressable accessibilityRole="button" accessibilityLabel={copy.back} onPress={onBack} style={styles.back}>
        <Ionicons name="arrow-back" size={22} color={cinema.text} />
      </Pressable>
      <Text accessibilityRole="header" style={styles.heading}>{ticket.title}</Text>
    </View>
    <View ref={card} collapsable={false} style={styles.canvas}>
      <View style={styles.ticket}>
        <View style={styles.masthead}>
          <Ionicons name="ticket-outline" size={18} color={cinema.warm} />
          <Text style={styles.brand}>CO NA SEANS</Text>
          {stamp && <Text style={styles.stamp}>{stamp}</Text>}
        </View>
        <View style={styles.feature}>
          <View style={styles.poster}>
            <Ionicons name="film-outline" size={28} color={cinema.accent} />
            {movie.poster && posterState !== "fallback" && (
              <Image source={{ uri: movie.poster }} resizeMode="cover" fadeDuration={0} onLoad={() => setPosterState("ready")} onError={() => setPosterState("fallback")} style={StyleSheet.absoluteFillObject} />
            )}
          </View>
          <View style={styles.featureText}>
            <Text style={styles.invite}>{ticket.invitation}</Text>
            <Text style={styles.movie}>{movie.title}</Text>
            {movie.year ? <Text style={styles.muted}>{movie.year}</Text> : null}
          </View>
        </View>
        <View style={styles.stub}>
          <View style={[styles.notch, styles.notchLeft]} /><View style={[styles.notch, styles.notchRight]} />
          <View style={styles.perforation}>{Array.from({ length: 14 }, (_, index) => <View key={index} style={styles.dash} />)}</View>
          {time && validTime ? <Text style={styles.showtime}>{ticket.timeOnTicket(time)}</Text> : null}
          {buddy ? <View style={styles.buddyRow}>
            {avatar}
            <View style={styles.featureText}>
              <Text style={styles.buddy}>{buddy.name}</Text>
              <Text style={styles.muted}>{buddy.line}</Text>
            </View>
          </View> : !time || !validTime ? <Text style={styles.muted}>{ticket.pickTogether}</Text> : null}
        </View>
      </View>
    </View>
    <Text style={styles.label}>{ticket.timeLabel}</Text>
    <TextInput accessibilityLabel={ticket.timeLabel} value={time} placeholder="20:00" placeholderTextColor={cinema.muted} keyboardType="number-pad" onChangeText={(value) => setTime(formatTicketTime(value))} maxLength={5} editable={!busy} style={styles.input} />
    {!validTime && <Text style={styles.error}>{ticket.invalidTime}</Text>}
    {error && <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text>}
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: busy || !validTime || posterState === "loading" }} onPress={share} disabled={busy || !validTime || posterState === "loading"} style={[styles.share, { backgroundColor: accentColor }, (busy || !validTime || posterState === "loading") && styles.disabled]}>
      <Ionicons name="share-outline" size={20} color={cinema.background} />
      <Text style={styles.shareText}>{busy || posterState === "loading" ? copy.loading : ticket.share}</Text>
    </Pressable>
  </>;
}

const getStyles = cinemaStyles((cinema) => StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 13 },
  back: { width: 44, height: 44, alignItems: "center", justifyContent: "center", backgroundColor: cinema.panel, borderRadius: 13 },
  heading: { flex: 1, fontSize: 29, color: cinema.text, fontFamily: cinema.display },
  canvas: { backgroundColor: cinema.background },
  ticket: { borderRadius: 20, overflow: "hidden", backgroundColor: cinema.panel },
  masthead: { flexDirection: "row", flexWrap: "wrap", gap: 7, alignItems: "center", paddingTop: 15, paddingHorizontal: 15 },
  brand: { color: cinema.warm, letterSpacing: 2, fontSize: 12, fontFamily: cinema.strong },
  stamp: { marginLeft: "auto", paddingHorizontal: 8, paddingVertical: 3, borderWidth: 1, borderColor: cinema.warm, borderRadius: 7, color: cinema.warm, fontSize: 13, fontFamily: cinema.strong },
  feature: { flexDirection: "row", alignItems: "center", gap: 12, padding: 15 },
  poster: { width: 78, height: 117, borderRadius: 9, overflow: "hidden", alignItems: "center", justifyContent: "center", backgroundColor: cinema.line },
  featureText: { flex: 1, minWidth: 0 },
  invite: { color: cinema.accent, fontSize: 14, marginBottom: 4, fontFamily: cinema.strong },
  movie: { color: cinema.text, fontSize: 29, lineHeight: 30, fontFamily: cinema.display },
  muted: { color: cinema.muted, fontSize: 14, lineHeight: 18, marginTop: 3, fontFamily: cinema.body },
  stub: { backgroundColor: cinema.highlightGradient[1], paddingHorizontal: 15, paddingBottom: 14 },
  notch: { position: "absolute", top: -8, width: 16, height: 16, borderRadius: 8, backgroundColor: cinema.background },
  notchLeft: { left: -8 },
  notchRight: { right: -8 },
  perforation: { flexDirection: "row", justifyContent: "space-between", height: 1, marginBottom: 12 },
  dash: { width: "4%", height: 1, backgroundColor: cinema.line },
  showtime: { color: cinema.warm, fontSize: 17, fontFamily: cinema.strong },
  buddyRow: { flexDirection: "row", gap: 8, alignItems: "center", marginTop: 4 },
  buddy: { color: cinema.text, fontSize: 16, fontFamily: cinema.strong },
  label: { color: cinema.muted, fontSize: 15, marginTop: 15, marginBottom: 6, fontFamily: cinema.strong },
  input: { color: cinema.text, fontSize: 16, fontVariant: ["tabular-nums"], minHeight: 46, borderRadius: 12, backgroundColor: cinema.panel, paddingHorizontal: 13, borderColor: cinema.line, borderWidth: 1, fontFamily: cinema.strong },
  error: { color: cinema.danger, fontSize: 13, marginTop: 6, fontFamily: cinema.body },
  share: { minHeight: 48, borderRadius: 13, marginTop: 12, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 8, paddingHorizontal: 10 },
  shareText: { color: cinema.background, fontSize: 17, fontFamily: cinema.strong },
  disabled: { opacity: 0.55 }
}));
