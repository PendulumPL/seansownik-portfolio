const THEME_KEY = "seansownik-theme-v1";
const DEFAULT_THEME = "navy";
const fonts = {
  display: "BarlowCondensed_700Bold",
  body: "SourceSans3_400Regular",
  strong: "SourceSans3_600SemiBold"
};
const themes = {
  navy: {
    ...fonts, statusBar: "light",
    background: "#101522", panel: "#192338", line: "#364665", text: "#FFF8EF",
    muted: "#C0CBE2", warm: "#FFDBAD", accent: "#CDD2FF",
    danger: "#FFB5BD", dangerPanel: "#2C2025",
    headerGradient: ["#263450", "#1B263B", "#101522"],
    highlightGradient: ["#364367", "#263450", "#192338"],
    panelGradient: ["#263450", "#192338"]
  },
  plum: {
    ...fonts, statusBar: "light",
    background: "#1C1125", panel: "#301D39", line: "#684576", text: "#FFF4FF",
    muted: "#DEC6E5", warm: "#F1BEF6", accent: "#E8CEFA",
    danger: "#FFB5BD", dangerPanel: "#421D30",
    headerGradient: ["#472752", "#321D3B", "#1C1125"],
    highlightGradient: ["#5B3468", "#472752", "#301D39"],
    panelGradient: ["#472752", "#301D39"]
  },
  green: {
    ...fonts, statusBar: "light",
    background: "#0B201E", panel: "#163630", line: "#3A6458", text: "#F4FFF8",
    muted: "#BDD9CF", warm: "#BBEBCE", accent: "#D2E5B5",
    danger: "#FFB5BD", dangerPanel: "#3E2428",
    headerGradient: ["#224B41", "#183B34", "#0B201E"],
    highlightGradient: ["#31574D", "#224B41", "#163630"],
    panelGradient: ["#224B41", "#163630"]
  },
  red: {
    ...fonts, statusBar: "light",
    background: "#26151A", panel: "#3D222A", line: "#764955", text: "#FFF5EE",
    muted: "#E7C7C9", warm: "#FFCFB5", accent: "#FFDAB0",
    danger: "#FFBBC3", dangerPanel: "#4F212E",
    headerGradient: ["#5B2B35", "#45242D", "#26151A"],
    highlightGradient: ["#733744", "#5B2B35", "#3D222A"],
    panelGradient: ["#5B2B35", "#3D222A"]
  },
  sand: {
    ...fonts, statusBar: "dark",
    background: "#FBF5EB", panel: "#F2E7D7", line: "#AD9279", text: "#30201A",
    muted: "#60483B", warm: "#793B26", accent: "#684965",
    danger: "#8A2434", dangerPanel: "#F7DDE0",
    headerGradient: ["#EAD7BD", "#F2E7D7", "#FBF5EB"],
    highlightGradient: ["#DDC3A6", "#EAD7BD", "#F2E7D7"],
    panelGradient: ["#EAD7BD", "#F2E7D7"]
  }
};
const legacyThemes = { mist: "navy", mint: "green", lavender: "plum", rose: "red", blue: "navy" };

function isThemeKey(key) {
  return typeof key === "string" && Object.prototype.hasOwnProperty.call(themes, key);
}

function createThemeStorage(storage) {
  let queue = Promise.resolve();
  return {
    async load() {
      const key = await storage.getItem(THEME_KEY);
      if (isThemeKey(key)) return key;
      return Object.prototype.hasOwnProperty.call(legacyThemes, key) ? legacyThemes[key] : DEFAULT_THEME;
    },
    save(key) {
      if (!isThemeKey(key)) return Promise.reject(new Error("Unknown theme"));
      const write = queue.catch(() => {}).then(async () => {
        await storage.setItem(THEME_KEY, key);
        return key;
      });
      queue = write;
      return write;
    }
  };
}

module.exports = { THEME_KEY, DEFAULT_THEME, themes, isThemeKey, createThemeStorage };
