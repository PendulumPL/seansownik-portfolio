import React from "react";
import { Image, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { cinemaStyles, useCinema } from "./cinemaStyle";
import { MotionPressable as Pressable, MotionView } from "./uiMotion";

export function WelcomeScreen({ appName, copy, languageOptions, onStart, onImport, onAbout, onTheme }) {
  const cinema = useCinema();
  const styles = getStyles(cinema);
  return (
    <View style={styles.welcome}>
      <Image source={require("../assets/welcome-night-tram.jpg")} style={styles.art} />
      <LinearGradient colors={[`${cinema.background}16`, `${cinema.background}4A`, `${cinema.background}EA`, cinema.background]} locations={[0, 0.35, 0.68, 0.93]} style={StyleSheet.absoluteFillObject} />
      <ScrollView contentContainerStyle={styles.welcomeContent} showsVerticalScrollIndicator={false}>
        <View style={styles.language}>{languageOptions}</View>
        <MotionView style={styles.welcomeCopy}>
          <Text accessibilityRole="header" style={styles.welcomeTitle}>{appName}</Text>
          <Text style={styles.subtitle}>{copy.welcomeNewIntro}</Text>
        </MotionView>
        <Pressable accessibilityRole="button" onPress={onStart} style={[styles.action, styles.primary]}>
          <Text style={styles.primaryLabel}>{copy.welcomeStart}</Text>
          <Ionicons name="arrow-forward" size={20} color={cinema.background} />
        </Pressable>
        <Pressable accessibilityRole="button" onPress={onImport} style={[styles.action, styles.secondary]}>
          <Ionicons name="download-outline" size={19} color={cinema.accent} />
          <Text style={styles.secondaryLabel}>{copy.importBackup}</Text>
        </Pressable>
        <Pressable testID="welcome-theme" accessibilityRole="button" onPress={onTheme} style={[styles.action, styles.secondary]}>
          <Ionicons name="color-palette-outline" size={19} color={cinema.accent} />
          <Text style={styles.secondaryLabel}>{copy.chooseTheme}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={onAbout} style={styles.aboutLink}>
          <Text style={styles.aboutLinkText}>{copy.appAbout.title}</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

export function AboutScreen({ appName, copy, onBack, onPrivacy, onTranslationInfo }) {
  const cinema = useCinema();
  const styles = getStyles(cinema);
  const about = copy.appAbout;
  return (
    <View style={styles.about}>
      <LinearGradient colors={cinema.headerGradient} style={styles.bar}>
        <Pressable accessibilityRole="button" accessibilityLabel={copy.back} onPress={onBack} style={styles.back}>
          <Ionicons name="arrow-back" size={23} color={cinema.text} />
        </Pressable>
        <Text accessibilityRole="header" style={styles.barTitle}>{about.title}</Text>
      </LinearGradient>
      <ScrollView contentContainerStyle={styles.aboutContent}>
        <MotionView style={styles.intro}>
          <View style={styles.appMark}><Ionicons name="play-outline" color={cinema.warm} size={23} /></View>
          <Text style={styles.appName}>{appName}</Text>
          <Text style={styles.aboutBody}>{about.intro}</Text>
        </MotionView>
        <View style={styles.section}>
          <Text accessibilityRole="header" style={styles.sectionTitle}>{about.dataTitle}</Text>
          <Text style={styles.aboutBody}>{about.data}</Text>
        </View>
        <View style={styles.section}>
          <Text accessibilityRole="header" style={styles.sectionTitle}>{about.authorTitle}</Text>
          <Text style={styles.aboutBody}>Paweł Karolak</Text>
        </View>
        <View style={styles.section}>
          <Text accessibilityRole="header" style={styles.sectionTitle}>{about.sourceTitle}</Text>
          <Text style={styles.aboutBody}>{about.source}</Text>
          <Text style={styles.attribution}>This product uses the TMDB API but is not endorsed or certified by TMDB.</Text>
        </View>
        {onTranslationInfo && <View style={styles.section}>
          <Text style={styles.aboutBody}>{copy.setup.translation.about}</Text>
          <Pressable accessibilityRole="link" onPress={onTranslationInfo} style={styles.privacy}>
            <Text style={styles.secondaryLabel}>{copy.setup.translation.attributionLink}</Text>
            <Ionicons name="open-outline" size={18} color={cinema.accent} />
          </Pressable>
        </View>}
        <Pressable accessibilityRole="link" onPress={onPrivacy} style={styles.privacy}>
          <Text style={styles.secondaryLabel}>{copy.privacyPolicy}</Text>
          <Ionicons name="open-outline" size={18} color={cinema.accent} />
        </Pressable>
      </ScrollView>
    </View>
  );
}

const getStyles = cinemaStyles((cinema) => StyleSheet.create({
  welcome: { flex: 1, overflow: "hidden", backgroundColor: cinema.background },
  art: { ...StyleSheet.absoluteFillObject, width: "100%", height: "100%" },
  welcomeContent: { flexGrow: 1, padding: 22, justifyContent: "flex-end", gap: 9 },
  language: { alignSelf: "flex-end", marginBottom: "auto" },
  welcomeCopy: { paddingTop: 190, paddingBottom: 15, gap: 9 },
  welcomeTitle: { color: cinema.text, fontFamily: cinema.display, fontSize: 58, lineHeight: 61 },
  subtitle: { color: cinema.muted, fontFamily: cinema.body, fontSize: 20, lineHeight: 25, maxWidth: 340 },
  action: { flexDirection: "row", justifyContent: "center", alignItems: "center", minHeight: 52, gap: 8, padding: 10, borderRadius: 14 },
  primary: { backgroundColor: cinema.warm },
  primaryLabel: { color: cinema.background, fontFamily: cinema.strong, fontSize: 18, flexShrink: 1 },
  secondary: { backgroundColor: cinema.background, borderWidth: 1, borderColor: cinema.line },
  secondaryLabel: { color: cinema.accent, fontFamily: cinema.strong, fontSize: 16, flexShrink: 1 },
  aboutLink: { minHeight: 44, justifyContent: "center", alignItems: "center" },
  aboutLinkText: { color: cinema.muted, fontFamily: cinema.strong, fontSize: 16 },
  about: { flex: 1, backgroundColor: cinema.background },
  bar: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 17, paddingTop: 10 },
  back: { width: 44, height: 44, borderRadius: 13, alignItems: "center", justifyContent: "center", backgroundColor: cinema.panel },
  barTitle: { color: cinema.text, fontFamily: cinema.display, fontSize: 28, flex: 1 },
  aboutContent: { padding: 18, gap: 18 },
  intro: { borderRadius: 15, padding: 15, gap: 5, backgroundColor: cinema.panel, borderWidth: 1, borderColor: cinema.line },
  appMark: { width: 39, height: 39, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: cinema.background },
  appName: { color: cinema.text, fontFamily: cinema.display, fontSize: 36 },
  aboutBody: { color: cinema.muted, fontFamily: cinema.body, fontSize: 17, lineHeight: 23 },
  section: { borderTopWidth: 1, borderColor: cinema.line, paddingTop: 12, gap: 3 },
  sectionTitle: { color: cinema.text, fontFamily: cinema.display, fontSize: 23 },
  attribution: { color: cinema.muted, fontFamily: cinema.body, fontSize: 12 },
  privacy: { minHeight: 44, flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 10, gap: 7, borderRadius: 12, borderColor: cinema.line, borderWidth: 1 }
}));
