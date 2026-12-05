import React, { useState } from "react";
import { Image, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import StartCurtain, { curtainImages } from "./StartCurtain";
import { CinemaThemeContext, cinemaStyles, useCinema } from "./cinemaStyle";
import { MotionPressable as Pressable } from "./uiMotion";

const { themes } = require("./themes");

export default function ThemePicker({ copy, themeKey, isUpdate, busy, onApply, onClose }) {
  const cinema = useCinema();
  const styles = getStyles(cinema);
  const [selected, setSelected] = useState(themeKey);
  const preview = themes[selected];

  return (
    <View accessibilityViewIsModal style={styles.page}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text accessibilityRole="header" style={styles.heading}>{isUpdate ? copy.themeUpdateTitle : copy.chooseTheme}</Text>
        {isUpdate && <Text style={styles.caption}>{copy.themeUpdateCaption}</Text>}
        <View style={[styles.preview, { backgroundColor: preview.background }]}>
          <CinemaThemeContext.Provider value={preview}>
            <StartCurtain themeKey={selected} />
          </CinemaThemeContext.Provider>
          <Text style={[styles.previewTitle, { color: preview.text }]}>{copy.homeHeading}</Text>
        </View>
        <View accessibilityRole="radiogroup" accessibilityLabel={copy.chooseTheme} style={styles.choices}>
          {Object.keys(themes).map((key) => {
            const checked = key === selected;
            return (
              <Pressable key={key} testID={`theme-option-${key}`} accessibilityRole="radio"
                accessibilityLabel={`${copy.themeNames[key]}, ${copy.themeFabrics[key]}`}
                accessibilityState={{ checked, disabled: busy }} disabled={busy}
                onPress={() => setSelected(key)} style={[styles.option, checked && styles.selected]}>
                <Image source={curtainImages[key]} accessible={false} style={styles.swatch} />
                <View style={styles.optionCopy}>
                  <Text style={styles.optionTitle}>{copy.themeNames[key]}</Text>
                  <Text style={styles.caption}>{copy.themeFabrics[key]}</Text>
                </View>
                <Ionicons name={checked ? "checkmark-circle" : "ellipse-outline"} size={20} color={checked ? cinema.warm : cinema.muted} />
              </Pressable>
            );
          })}
        </View>
        <Pressable testID="apply-theme" accessibilityRole="button" disabled={busy} onPress={() => onApply(selected)} style={[styles.action, styles.apply, busy && styles.busy]}>
          <Text style={styles.applyText}>{copy.applyTheme}</Text>
        </Pressable>
        <Pressable testID="close-theme-picker" accessibilityRole="button" disabled={busy} onPress={onClose} style={[styles.action, busy && styles.busy]}>
          <Text style={styles.optionTitle}>{isUpdate ? copy.setup.later : copy.cancel}</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const getStyles = cinemaStyles((cinema) => StyleSheet.create({
  page: { flex: 1, backgroundColor: cinema.background },
  content: { width: "100%", maxWidth: 540, alignSelf: "center", gap: 10, paddingHorizontal: 18, paddingVertical: 12 },
  heading: { color: cinema.text, fontSize: 36, fontFamily: cinema.display },
  caption: { color: cinema.muted, fontSize: 15, fontFamily: cinema.body },
  preview: { minHeight: 128, overflow: "hidden", justifyContent: "flex-end", borderRadius: 16, paddingHorizontal: 13, paddingBottom: 8 },
  previewTitle: { fontSize: 31, fontFamily: cinema.display },
  choices: { gap: 6 },
  option: { minHeight: 54, flexDirection: "row", alignItems: "center", gap: 9, padding: 8, borderRadius: 12, borderWidth: 1, borderColor: cinema.line, backgroundColor: cinema.panel },
  selected: { borderColor: cinema.warm },
  swatch: { width: 52, height: 34, borderRadius: 6 },
  optionCopy: { flex: 1, minWidth: 0 },
  optionTitle: { color: cinema.text, fontSize: 17, fontFamily: cinema.strong },
  action: { minHeight: 48, borderRadius: 12, alignItems: "center", justifyContent: "center", padding: 8 },
  apply: { backgroundColor: cinema.warm },
  applyText: { color: cinema.background, fontSize: 17, fontFamily: cinema.strong, textAlign: "center" },
  busy: { opacity: 0.6 }
}));
