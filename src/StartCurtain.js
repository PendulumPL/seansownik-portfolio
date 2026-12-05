import React from "react";
import { Image, StyleSheet, View } from "react-native";
import { useCinema } from "./cinemaStyle";

export const curtainImages = {
  navy: require("../assets/curtains/navy.webp"),
  plum: require("../assets/curtains/plum.webp"),
  green: require("../assets/curtains/green.webp"),
  red: require("../assets/curtains/red.webp"),
  sand: require("../assets/curtains/sand.webp")
};

export default function StartCurtain({ themeKey }) {
  const cinema = useCinema();
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFillObject, { backgroundColor: cinema.background }]}>
      <Image accessible={false} source={curtainImages[themeKey]} resizeMode="stretch" fadeDuration={0} style={StyleSheet.absoluteFillObject} />
    </View>
  );
}
