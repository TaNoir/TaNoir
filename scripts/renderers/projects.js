import { renderPixelSprite, renderPixelText } from "../lib/pixel-font.js";
import { getLanguageColor } from "../lib/themes.js";
import { escapeXml, FONT_MONO, FONT_SANS } from "../lib/svg-utils.js";

const PROJECT_ICONS = {
  // Kadr: vintage viewfinder camera with cobalt lens glint
  camera: [
    "................",
    ".....111111.....",
    "....12222221....",
    ".11111111111111.",
    "1222222222222221",
    "12B2221111222221",
    "1222213333122221",
    "122213BBBB312221",
    "122213BPPB312221",
    "122213BBBB312221",
    "1222213333122221",
    "1222221111222221",
    "1222222222222221",
    ".11111111111111.",
    "................",
    "................",
  ],
  // MobileOps Connect: ERP server rack + live SignalR pulse
  server: [
    "................",
    "..111111111111..",
    ".12222222222221.",
    ".12B22333333221.",
    ".12222222222221.",
    "..111111111111..",
    ".12222222222221.",
    ".12P22BBBB33221.",
    ".12222222222221.",
    "..111111111111..",
    ".12222222222221.",
    ".12B22333333221.",
    ".12222222222221.",
    "..111111111111..",
    "......1111......",
    "....11BBBB11....",
  ],
  // Lantaw: 24-month cashflow horizon & rising peso bars
  horizon: [
    "................",
    "..........PP....",
    ".........PBBP...",
    "..........PP....",
    "................",
    "............BB..",
    ".........BB.BB..",
    ".........BB.BB..",
    "......BB.BB.BB..",
    "...33.BB.BB.BB..",
    "...33.BB.BB.BB..",
    ".11111111111111.",
    ".22222222222222.",
    "..333333333333..",
    "................",
    "................",
  ],
  // amorcillo.vercel.app: cybergrunge CRT screen with 4-point star
  crt: [
    "................",
    ".11111111111111.",
    "1222222222222221",
    "12BBBBB1BBBBB221",
    "12BBBB111BBBB221",
    "12BBB11111BBB221",
    "12BB1111111BB221",
    "12B111111111B221",
    "12BB1111111BB221",
    "12BBB11111BBB221",
    "12BBBB111BBBB221",
    "1222222222222221",
    ".11111111111111.",
    "......1111......",
    "....11222211....",
    "................",
  ],
};

export function renderProjectsHeaderSvg(config, theme) {
  const w = 840;
  const h = 38;
  const count = String(config.projects.length).padStart(2, "0");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="Featured Projects">
  <rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="6" fill="${theme.panel}" stroke="${theme.line}" stroke-width="1"/>
  ${renderPixelText(">", { x: 22, y: 12, scale: 2, fill: theme.blue })}
  ${renderPixelText("PROJECTS", { x: 38, y: 12, scale: 2, letterSpacing: 1, fill: theme.text })}
  <text x="150" y="23" font-family="${FONT_MONO}" font-size="10.5" fill="${theme.dim}">/ ${count}</text>
  <text x="818" y="23" text-anchor="end" font-family="${FONT_MONO}" font-size="9.5" fill="${theme.dim}">CLICK ANY CARD TO OPEN LIVE APP OR REPO</text>
</svg>
`;
}

export function renderProjectCardSvg(project, githubData, theme) {
  const w = 414;
  const h = 140;

  const repoInfo = project.repo
    ? githubData.repoMap?.get(project.repo.toLowerCase()) || null
    : null;
  const stars = repoInfo?.stargazers_count || 0;
  const langColor = getLanguageColor(project.primaryLanguage, theme.blue);

  const iconMatrix = PROJECT_ICONS[project.icon] || PROJECT_ICONS.crt;
  const iconPalette = {
    "1": theme.name === "dark" ? "#09090b" : "#101014",
    "2": theme.name === "dark" ? "#272a36" : "#b8b5ac",
    "3": theme.name === "dark" ? "#4e566e" : "#737067",
    B: theme.blue,
    P: theme.name === "dark" ? "#dceaff" : "#efede8",
  };

  // Secondary stack tag pills
  let tagCursor = 0;
  const tagsXml = (project.tags || []).slice(0, 3).map((tag) => {
    const pillW = tag.length * 5.8 + 12;
    const x = tagCursor;
    tagCursor += pillW + 6;
    return `<rect x="${x}" y="0" width="${pillW}" height="17" rx="2" fill="${theme.panel}" stroke="${theme.line}" stroke-width="1"/>
      <text x="${x + pillW / 2}" y="11.5" text-anchor="middle" font-family="${FONT_MONO}" font-size="8.5" fill="${theme.dim}">${escapeXml(tag)}</text>`;
  });

  const badgeText = `${project.badge || "LIVE"} ↗`;
  const badgeW = badgeText.length * 6 + 14;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${escapeXml(project.name)} — ${escapeXml(project.description.join(" "))}">
  <!-- Card Surface -->
  <rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="6" fill="${theme.bg}" stroke="${theme.line}" stroke-width="1"/>
  <!-- Top Accent Corner Bar -->
  <rect x="1" y="1" width="44" height="2" fill="${theme.blue}" shape-rendering="crispEdges"/>

  <!-- Left Pixel-Art Icon Box -->
  <rect x="16" y="18" width="56" height="56" rx="4" fill="${theme.panel}" stroke="${theme.lineStrong}" stroke-width="1"/>
  ${renderPixelSprite(iconMatrix, iconPalette, { x: 20, y: 22, pixelSize: 3 })}

  <!-- Title + Year + Live/Repo Pill -->
  <text x="86" y="34" font-family="${FONT_SANS}" font-size="15.5" font-weight="700" fill="${theme.text}">${escapeXml(project.name)}</text>
  <text x="86" y="49" font-family="${FONT_MONO}" font-size="9.5" fill="${theme.dim}">${escapeXml(project.year || "2026")}</text>

  <rect x="${w - 16 - badgeW}" y="18" width="${badgeW}" height="20" rx="2" fill="${theme.panel}" stroke="${theme.lineStrong}" stroke-width="1"/>
  <text x="${w - 16 - badgeW / 2}" y="31.5" text-anchor="middle" font-family="${FONT_MONO}" font-size="9" font-weight="600" fill="${theme.blue}">${escapeXml(badgeText)}</text>

  <!-- 2-Line Description -->
  <text x="86" y="70" font-family="${FONT_SANS}" font-size="11.5" fill="${theme.dim}">${escapeXml(project.description[0] || "")}</text>
  <text x="86" y="86" font-family="${FONT_SANS}" font-size="11.5" fill="${theme.dim}">${escapeXml(project.description[1] || "")}</text>

  <!-- Bottom Divider -->
  <line x1="16" y1="103" x2="${w - 16}" y2="103" stroke="${theme.line}" stroke-width="1"/>

  <!-- Primary Language Dot + Name -->
  <rect x="16" y="116" width="8" height="8" fill="${langColor}" stroke="${theme.line}" stroke-width="0.7" shape-rendering="crispEdges"/>
  <text x="30" y="123.5" font-family="${FONT_MONO}" font-size="10" font-weight="600" fill="${theme.text}">${escapeXml(project.primaryLanguage)}</text>

  <!-- Secondary Stack Pills -->
  <g transform="translate(122, 111.5)">
    ${tagsXml.join("\n    ")}
  </g>

  ${
    stars > 0
      ? `<text x="${w - 16}" y="123.5" text-anchor="end" font-family="${FONT_MONO}" font-size="10" fill="${theme.blue}">★ ${stars}</text>`
      : ""
  }
</svg>
`;
}
