import React, { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { cinemaStyles, useCinema } from "./cinemaStyle";
import { MotionPressable as Pressable } from "./uiMotion";
import { platformCatalog } from "./platformCatalog";

function Action({ label, onPress, disabled, icon, variant = "primary" }) {
  const cinema = useCinema();
  const styles = getStyles(cinema);
  const primary = variant === "primary";
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress}
    style={[styles.action, styles[variant], disabled && styles.disabled]}>
    {icon && <Ionicons name={icon} size={19} color={primary ? cinema.background : cinema.text} />}
    <Text style={[styles.actionText, primary && styles.primaryText]}>{label}</Text>
  </Pressable>;
}

function SetupPage({ appName, title, caption, step, children, actions }) {
  const cinema = useCinema();
  const styles = getStyles(cinema);
  return <KeyboardAvoidingView style={styles.page} behavior={Platform.OS === "ios" ? "padding" : undefined}>
    <LinearGradient colors={cinema.headerGradient} style={styles.header}>
      <Text style={styles.wordmark}>{appName}</Text>
      {step && <Text style={styles.step}>{step}</Text>}
    </LinearGradient>
    <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text accessibilityRole="header" style={styles.heading}>{title}</Text>
      <Text style={styles.caption}>{caption}</Text>
      {children}
    </ScrollView>
    <View style={styles.footer}>{actions}</View>
  </KeyboardAvoidingView>;
}

export function AvatarSetup({ appName, copy, language, editing, stepCount, options, selected, onSelect, onSave, onSkip, busy, renderAvatar }) {
  const cinema = useCinema();
  const styles = getStyles(cinema);
  const active = options.find((option) => option.id === selected);
  return <SetupPage appName={appName} title={copy.setup.avatarTitle} caption={copy.setup.avatarCaption}
    step={editing ? null : `1 / ${stepCount}`}
    actions={<>
      <Action label={editing ? copy.setup.saveAvatar : copy.setup.avatarNext} onPress={onSave} disabled={busy || !active} icon="arrow-forward" />
      <Action label={editing ? copy.cancel : copy.setup.skip} onPress={onSkip} disabled={busy} variant="plain" />
    </>}>
    {active && <LinearGradient colors={cinema.highlightGradient} style={styles.avatarHero}>
      {renderAvatar(active, 112, cinema.warm)}
      <Text style={styles.avatarName}>{active[language].name}</Text>
      <Text accessibilityLiveRegion="polite" style={styles.avatarBio}>{active[language].bio}</Text>
    </LinearGradient>}
    <View style={styles.avatarGrid}>
      {options.map((option) => {
        const checked = option.id === selected;
        return <Pressable key={option.id} accessibilityRole="radio" accessibilityLabel={option[language].name}
          accessibilityState={{ checked }} onPress={() => onSelect(option.id)}
          style={[styles.avatarOption, checked && styles.selected]}>
          {renderAvatar(option, 43)}
          {checked && <Ionicons name="checkmark-circle" size={16} color={cinema.warm} style={styles.check} />}
        </Pressable>;
      })}
    </View>
  </SetupPage>;
}

export function PlatformSetup({ appName, copy, editing, stepCount, selected, onToggle, onSave, onSkip, renderBrand, busy }) {
  const cinema = useCinema();
  const styles = getStyles(cinema);
  const [query, setQuery] = useState("");
  const term = query.trim().toLocaleLowerCase(copy.locale);
  const matching = platformCatalog.filter(({ key, label }) => (label ?? key).toLocaleLowerCase(copy.locale).includes(term));
  return <SetupPage appName={appName} title={copy.setup.platformTitle} caption={copy.setup.platformCaption}
    step={editing ? null : `2 / ${stepCount}`}
    actions={<>
      <Action label={editing ? copy.setup.savePlatforms : stepCount === 3 ? copy.setup.platformContinue : copy.setup.platformNext}
        onPress={onSave} disabled={busy} icon="arrow-forward" />
      <Action label={editing ? copy.cancel : copy.setup.skip} onPress={onSkip} disabled={busy} variant="plain" />
    </>}>
    <View style={styles.search}>
      <Ionicons name="search" size={18} color={cinema.muted} />
      <TextInput testID="setup-platform-search" accessibilityLabel={copy.setup.search} placeholder={copy.setup.search} value={query} onChangeText={setQuery}
        placeholderTextColor={cinema.muted} autoCorrect={false} returnKeyType="done" style={styles.input} />
    </View>
    <Text accessibilityLiveRegion="polite" style={styles.count}>{copy.setup.count(selected.length, platformCatalog.length)}</Text>
    <View style={styles.platformGrid}>
      {matching.map(({ key, label }) => {
        const checked = selected.includes(key);
        return <Pressable key={key} accessibilityRole="checkbox" accessibilityLabel={label ?? key} accessibilityState={{ checked }}
          onPress={() => onToggle(key)} style={[styles.platformOption, checked && styles.selected]}>
          {renderBrand(key)}
          <Text style={styles.platformName}>{label ?? key}</Text>
          {checked && <Ionicons name="checkmark-circle" size={16} color={cinema.warm} style={styles.check} />}
        </Pressable>;
      })}
    </View>
    {!matching.length && <Text style={styles.caption}>{copy.setup.noMatches}</Text>}
    <Text style={styles.credit}>{copy.setup.credit}</Text>
  </SetupPage>;
}

export function TranslationSetup({ appName, copy, editing, mode, packStatus, onEnable, onDisable, onClose, busy }) {
  const cinema = useCinema();
  const styles = getStyles(cinema);
  const labels = copy.setup.translation;
  const status = mode && packStatus === "downloading" && mode === "mobile" ? labels.downloadingMobile : labels[packStatus];
  const canChooseNetwork = !mode || packStatus !== "ready";
  return <SetupPage appName={appName} title={labels.title} caption={labels.caption} step={editing ? null : "3 / 3"}
    actions={<>
      {canChooseNetwork && (mode !== "wifi" || packStatus === "retry") &&
        <Action label={labels.download} onPress={() => onEnable("wifi")} disabled={busy} icon="download-outline" />}
      {canChooseNetwork && (mode !== "mobile" || packStatus === "retry") &&
        <Action label={labels.downloadMobile} onPress={() => onEnable("mobile")} disabled={busy} variant="secondary" />}
      {editing && mode && <Action label={labels.disable} onPress={onDisable} disabled={busy} variant="secondary" />}
      <Action label={editing ? copy.back : copy.setup.skip} onPress={onClose} disabled={busy} variant="plain" />
    </>}>
    <LinearGradient colors={cinema.panelGradient} style={styles.notice}>
      <View style={styles.noticeIcon}><Ionicons name="language-outline" size={23} color={cinema.warm} /></View>
      <Text style={styles.caption}>{labels.pack}</Text>
      {editing && mode && status && <Text accessibilityLiveRegion="polite" style={styles.count}>{status}</Text>}
    </LinearGradient>
  </SetupPage>;
}

export function SetupNotice({ copy, onPlatforms, onAvatar, onLater, busy }) {
  const cinema = useCinema();
  const styles = getStyles(cinema);
  return <View style={styles.noticeBackground}>
    <ScrollView contentContainerStyle={styles.noticeScroll} keyboardShouldPersistTaps="handled">
      <LinearGradient colors={cinema.panelGradient} accessibilityViewIsModal style={styles.notice}>
        <View style={styles.noticeIcon}><Ionicons name="checkmark" size={22} color={cinema.warm} /></View>
        <Text accessibilityRole="header" style={styles.heading}>{copy.setup.updateTitle}</Text>
        <Text style={styles.caption}>{copy.setup.updateCaption}</Text>
        <Action label={copy.setup.changePlatforms} onPress={onPlatforms} disabled={busy} icon="tv-outline" />
        <Action label={copy.setup.changeAvatar} onPress={onAvatar} disabled={busy} icon="happy-outline" variant="secondary" />
        <Action label={copy.setup.later} onPress={onLater} disabled={busy} variant="plain" />
      </LinearGradient>
    </ScrollView>
  </View>;
}

const getStyles = cinemaStyles((cinema) => StyleSheet.create({
  page: { flex: 1, backgroundColor: cinema.background },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 12, paddingHorizontal: 20, paddingVertical: 12 },
  wordmark: { color: cinema.text, fontFamily: cinema.display, fontSize: 24, flexShrink: 1 },
  step: { color: cinema.warm, backgroundColor: cinema.panel, borderRadius: 16, paddingHorizontal: 11, paddingVertical: 4, fontFamily: cinema.strong, fontSize: 14 },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 6, paddingBottom: 18, gap: 10 },
  heading: { color: cinema.text, fontFamily: cinema.display, fontSize: 36 },
  caption: { color: cinema.muted, fontFamily: cinema.body, fontSize: 17 },
  footer: { paddingHorizontal: 20, paddingTop: 9, paddingBottom: 6, backgroundColor: cinema.background },
  action: { flexDirection: "row", alignItems: "center", justifyContent: "center", minHeight: 46, paddingVertical: 9, paddingHorizontal: 12, gap: 8, borderRadius: 12 },
  actionText: { color: cinema.text, fontSize: 17, fontFamily: cinema.strong, textAlign: "center", flexShrink: 1 },
  primaryText: { color: cinema.background },
  primary: { backgroundColor: cinema.warm },
  secondary: { backgroundColor: cinema.panel, borderWidth: 1, borderColor: cinema.line },
  plain: {},
  disabled: { opacity: 0.6 },
  avatarHero: { alignItems: "center", gap: 7, borderRadius: 18, borderWidth: 1, borderColor: cinema.line, padding: 18 },
  avatarName: { color: cinema.text, fontSize: 28, fontFamily: cinema.display, textAlign: "center" },
  avatarBio: { color: cinema.muted, fontSize: 16, fontFamily: cinema.body, textAlign: "center" },
  avatarGrid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 6 },
  avatarOption: { width: "18%", minWidth: 48, minHeight: 53, alignItems: "center", justifyContent: "center", borderRadius: 12, borderWidth: 1, borderColor: cinema.line, backgroundColor: cinema.panel },
  selected: { borderColor: cinema.warm, backgroundColor: cinema.highlightGradient[1] },
  check: { position: "absolute", right: 2, top: 2 },
  search: { flexDirection: "row", alignItems: "center", gap: 9, paddingHorizontal: 12, minHeight: 46, borderRadius: 12, borderWidth: 1, borderColor: cinema.line, backgroundColor: cinema.panel },
  input: { flex: 1, paddingVertical: 8, color: cinema.text, fontFamily: cinema.body, fontSize: 17 },
  count: { color: cinema.warm, fontFamily: cinema.strong, fontSize: 15 },
  platformGrid: { flexDirection: "row", flexWrap: "wrap", columnGap: "2%", rowGap: 7 },
  platformOption: { width: "49%", minHeight: 54, flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 7, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: cinema.line, backgroundColor: cinema.panel },
  platformName: { flex: 1, color: cinema.text, fontFamily: cinema.strong, fontSize: 15 },
  credit: { color: cinema.muted, fontFamily: cinema.body, fontSize: 13 },
  noticeBackground: { flex: 1 },
  noticeScroll: { flexGrow: 1, justifyContent: "center", padding: 20 },
  notice: { gap: 10, width: "100%", maxWidth: 460, alignSelf: "center", padding: 17, borderRadius: 20, borderWidth: 1, borderColor: cinema.line },
  noticeIcon: { width: 40, height: 40, alignItems: "center", justifyContent: "center", backgroundColor: cinema.highlightGradient[0], borderRadius: 20 }
}));
