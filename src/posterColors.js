import { useEffect, useState } from "react";
import { getColors } from "react-native-image-colors";

const fallback = "#6B477A";
const palette = new Map();

export function usePosterColor(url) {
  const [result, setResult] = useState(null);
  useEffect(() => {
    // The catalog uses TMDB HTTPS images. A backup can also contain other URLs.
    if (typeof url !== "string" || !/^https:\/\/image\.tmdb\.org\/t\/p\/[^/]+\/[\w.-]+$/i.test(url)) return;
    let active = true;
    const thumbnail = url.replace(/\/t\/p\/[^/]+\//, "/t/p/w92/");
    if (!palette.has(thumbnail)) {
      if (palette.size >= 48) palette.delete(palette.keys().next().value);
      const colors = getColors(thumbnail, { fallback, quality: "low" }).then((values) => {
        if (values.platform === "android" || values.platform === "web") return values.darkVibrant === fallback ? values.vibrant : values.darkVibrant;
        return values.primary;
      }).catch(() => { palette.delete(thumbnail); return fallback; });
      palette.set(thumbnail, colors);
    }
    palette.get(thumbnail).then((color) => {
      if (active) setResult({ url, color: /^#[0-9a-f]{6}$/i.test(color) ? color : fallback });
    });
    return () => { active = false; };
  }, [url]);
  return result && result.url === url ? result.color : fallback;
}
