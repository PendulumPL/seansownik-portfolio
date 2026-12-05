// Platform names stored in backups stay stable. Labels may follow a provider's brand.
export const platformCatalog = [
  { key: "Netflix", logo: require("../assets/platforms/8.png") },
  { key: "Max", label: "HBO Max", logo: require("../assets/platforms/1899.png") },
  { key: "Prime Video", logo: require("../assets/platforms/119.png") },
  { key: "Disney+", logo: require("../assets/platforms/337.png") },
  { key: "Apple TV", logo: require("../assets/platforms/350.png") },
  { key: "SkyShowtime", logo: require("../assets/platforms/1773.png") },
  { key: "Player", logo: require("../assets/platforms/505.png") },
  { key: "Canal+", label: "CANAL+", logo: require("../assets/platforms/2101.png") },
  { key: "Polsat Box Go", logo: require("../assets/platforms/2363.png") },
  { key: "TVP VOD", logo: require("../assets/platforms/2658.png") },
  { key: "CDA", label: "CDA Premium", logo: require("../assets/platforms/2214.png") },
  { key: "MEGOGO", logo: require("../assets/platforms/megogo.png") },
  { key: "Rakuten TV", logo: require("../assets/platforms/35.png") },
  { key: "YouTube", logo: require("../assets/platforms/192.png") },
  { key: "CHILI", logo: require("../assets/platforms/40.png") },
  { key: "Pilot WP", logo: require("../assets/platforms/2669.png") },
  { key: "Filmbox+", logo: require("../assets/platforms/701.png") },
  { key: "Crunchyroll", logo: require("../assets/platforms/283.png") },
  { key: "MUBI", logo: require("../assets/platforms/11.png") },
  { key: "Curiosity Stream", logo: require("../assets/platforms/190.png") },
  { key: "ARTE", logo: require("../assets/platforms/234.png") },
  { key: "Plex", logo: require("../assets/platforms/538.png") },
  { key: "Filmzie", logo: require("../assets/platforms/559.png") },
  { key: "WOW Presents Plus", logo: require("../assets/platforms/546.png") },
  { key: "Hayu", logo: require("../assets/platforms/223.png") },
  { key: "Shadowz", logo: require("../assets/platforms/1736.png") },
  { key: "MGM Amazon Channel", logo: require("../assets/platforms/588.png") },
  { key: "Cinobo", logo: require("../assets/platforms/2557.png") }
];

export const defaultPlatforms = [
  "Netflix", "Max", "Player", "Prime Video", "Disney+", "SkyShowtime", "Canal+", "Polsat Box Go", "TVP VOD", "CDA"
];

export const allPlatforms = "Wszystkie";
export const otherPlatform = "Inna platforma";
export const platformLogos = new Map(platformCatalog.map((entry) => [entry.key, entry.logo]));
export const platformNames = new Set(platformCatalog.map((entry) => entry.key));
const platformLabels = new Map(platformCatalog.map(({ key, label }) => [key, label ?? key]));

export function platformLabel(key, copy) {
  if (key === "Kino") return copy.cinemaTab;
  if (key === otherPlatform) return copy.setup.other;
  return platformLabels.get(key) ?? key;
}
