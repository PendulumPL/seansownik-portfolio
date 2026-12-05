import React, { createContext, useContext } from "react";
import { Platform, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

const { DEFAULT_THEME, themes } = require("./themes");

export const CinemaThemeContext = createContext(themes[DEFAULT_THEME]);

export function useCinema() {
  return useContext(CinemaThemeContext);
}

export function CinemaSafeArea({ children, ...props }) {
  const { bottom } = useSafeAreaInsets();
  return (
    <SafeAreaView {...props}>
      {children}
      {Platform.OS === "android" && bottom > 0 && (
        <View pointerEvents="none" style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: bottom, backgroundColor: "#0D1221" }} />
      )}
    </SafeAreaView>
  );
}

export function cinemaStyles(createStyles) {
  const cache = new WeakMap();
  return (cinema) => {
    if (!cache.has(cinema)) cache.set(cinema, createStyles(cinema));
    return cache.get(cinema);
  };
}
