/**
 * Theme tokens derived directly from amorcillo.vercel.app (Personal-Resume/src/app/globals.css):
 * - Dark mode: deep matte #0b0b0c charcoal with electric cobalt (#5b9bff) and pale ice (#dceaff)
 * - Light mode: "a photocopy: black ink and one blue on grey-white paper" (#e8e6e0 / #2450c8)
 */

export const THEMES = {
  dark: {
    name: "dark",
    bg: "#0b0b0c",
    panel: "#111113",
    elevated: "#16161a",
    surface: "#1b1b20",
    line: "#27272b",
    lineStrong: "#383842",
    text: "#ededee",
    dim: "#94949b",
    muted: "#63636d",
    pale: "#dceaff",
    blue: "#5b9bff",
    blueDim: "#1c3566",
    blueMid: "#2d5cb5",
    ink: "#09090b",
    amber: "#f5b855",
    amberSoft: "#d98a2b",
    scanOpacity: 0.13,
    heatmap: ["#1b1b1f", "#1c3566", "#2d5cb5", "#5b9bff", "#dceaff"],
    room: {
      wall: "#0f1014",
      wallPanel: "#14151b",
      wallAccent: "#1c1e26",
      baseboard: "#232530",
      floor: "#121318",
      floorPlank: "#181a22",
      woodDark: "#1c1917",
      woodMid: "#2a2523",
      woodTop: "#36302d",
      deskTop: "#25262e",
      deskBody: "#17181e",
      deskEdge: "#353744",
      bezel: "#1d1f28",
      bezelLight: "#2e3240",
      screenBg: "#080a10",
      rugOuter: "#172540",
      rugInner: "#1d3566",
      rugTrim: "#5b9bff",
      plantDark: "#215c3e",
      plantLight: "#3ca370",
      pot: "#7d4b3a",
      dogFur: "#181b24",
      dogHighlight: "#3a4359",
      dogCollar: "#5b9bff",
      dogSpike: "#dceaff",
      lampShade: "#2a2d38",
      lampGlow: "#f5b855",
      mug: "#dceaff",
      mugShadow: "#94a9c9",
      steam: "#94a9c9",
    },
  },
  light: {
    name: "light",
    bg: "#e8e6e0",
    panel: "#dedcd5",
    elevated: "#e3e1da",
    surface: "#d2d0c8",
    line: "#b4b1a8",
    lineStrong: "#8e8b82",
    text: "#101014",
    dim: "#54545c",
    muted: "#727068",
    pale: "#101014",
    blue: "#2450c8",
    blueDim: "#9fb6ea",
    blueMid: "#5f85dd",
    ink: "#efede8",
    amber: "#c97b1e",
    amberSoft: "#a66114",
    scanOpacity: 0.055,
    heatmap: ["#d2d0c8", "#9fb6ea", "#5f85dd", "#2450c8", "#101014"],
    room: {
      wall: "#e2e0d9",
      wallPanel: "#d8d5cd",
      wallAccent: "#ccc9c0",
      baseboard: "#bab6ac",
      floor: "#d4d1c8",
      floorPlank: "#c9c5bb",
      woodDark: "#a8a397",
      woodMid: "#948e82",
      woodTop: "#7d786d",
      deskTop: "#b8b4aa",
      deskBody: "#9d998f",
      deskEdge: "#7a766d",
      bezel: "#262830",
      bezelLight: "#444856",
      screenBg: "#11131a",
      rugOuter: "#b7c4e0",
      rugInner: "#8ea8de",
      rugTrim: "#2450c8",
      plantDark: "#2e6b4a",
      plantLight: "#488f68",
      pot: "#966452",
      dogFur: "#15161c",
      dogHighlight: "#3a3e4d",
      dogCollar: "#2450c8",
      dogSpike: "#efede8",
      lampShade: "#373a46",
      lampGlow: "#d9912b",
      mug: "#2450c8",
      mugShadow: "#18378f",
      steam: "#6f6d66",
    },
  },
};

export const LANGUAGE_COLORS = {
  TypeScript: "#3178c6",
  Svelte: "#ff3e00",
  "C#": "#8b5cf6",
  Rust: "#dea584",
  JavaScript: "#f1e05a",
  CSS: "#5b9bff",
  Python: "#3572a5",
  SQL: "#38bdf8",
  HTML: "#e34c26",
  Shell: "#89e051",
  Java: "#b07219",
  "C++": "#f34b7d",
  PHP: "#4f5d95",
};

export function getLanguageColor(language, fallback = "#5b9bff") {
  return LANGUAGE_COLORS[language] || fallback;
}

export function getSkyPalette(timeOfDay, condition) {
  const overcast = condition === "cloudy" || condition === "rain" || condition === "storm";

  if (timeOfDay === "night") {
    return {
      top: "#050914",
      mid: overcast ? "#10182b" : "#0b1530",
      bottom: overcast ? "#18243e" : "#152854",
      cloudLight: overcast ? "#263659" : "#1f325c",
      cloudDark: "#0e172c",
      celestial: "#dceaff",
      stars: !overcast,
    };
  }

  if (timeOfDay === "dawn" || timeOfDay === "dusk") {
    return {
      top: "#0e1b3d",
      mid: "#234287",
      bottom: overcast ? "#48587a" : "#9c6444",
      cloudLight: overcast ? "#5a7099" : "#7fa4e6",
      cloudDark: "#1c2d54",
      celestial: "#f5b855",
      stars: false,
    };
  }

  // Day — cybergrunge cobalt sky echoing amorcillo.vercel.app's hero banner
  return {
    top: overcast ? "#1c335e" : "#123073",
    mid: overcast ? "#35558a" : "#2e64cc",
    bottom: overcast ? "#6683b3" : "#7eb0ff",
    cloudLight: overcast ? "#b6c7e3" : "#dceaff",
    cloudDark: overcast ? "#456396" : "#4b7ee0",
    celestial: "#fff5d6",
    stars: false,
  };
}
