import { formatCompactNumber, formatShortDate } from "../lib/github.js";
import { measurePixelText, renderPixelText } from "../lib/pixel-font.js";
import {
  escapeXml,
  FONT_MONO,
  renderCornerTicks,
  truncate,
} from "../lib/svg-utils.js";

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/**
 * Organizes flat sorted daily contribution entries into 52 Sunday-aligned weekly columns.
 */
function buildHeatmapColumns(days) {
  if (!days || days.length === 0) return [];
  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));

  const weeks = [];
  let currentWeek = new Array(7).fill(null);

  for (const day of sorted) {
    const dt = new Date(`${day.date}T00:00:00Z`);
    const dow = dt.getUTCDay(); // 0 = Sunday .. 6 = Saturday
    if (dow === 0 && currentWeek.some(Boolean)) {
      weeks.push(currentWeek);
      currentWeek = new Array(7).fill(null);
    }
    currentWeek[dow] = day;
  }
  if (currentWeek.some(Boolean)) {
    weeks.push(currentWeek);
  }

  return weeks.slice(-52);
}

export function renderActivitySvg(data, config, theme) {
  const w = 840;
  const h = 216;
  const gh = data.github;

  const weeks = buildHeatmapColumns(gh.days);
  const cellSize = 9;
  const gap = 2;
  const pitch = cellSize + gap; // 11px -> 52 * 11 = 572px
  const gridX = 48;
  const gridY = 74;

  // Month headers above exact column where each month first starts
  const monthLabels = [];
  let lastMonth = -1;
  let lastLabelX = -100;
  weeks.forEach((week, colIdx) => {
    const firstDay = week.find(Boolean);
    if (!firstDay) return;
    const month = Number.parseInt(firstDay.date.slice(5, 7), 10) - 1;
    const lx = gridX + colIdx * pitch;
    if (month !== lastMonth && lx - lastLabelX >= 32) {
      monthLabels.push(
        `<text x="${lx}" y="${gridY - 9}" font-family="${FONT_MONO}" font-size="9" fill="${theme.dim}">${MONTH_NAMES[month]}</text>`
      );
      lastMonth = month;
      lastLabelX = lx;
    }
  });

  // Compile heatmap cells grouped by intensity level for ultra-compact SVG paths
  const levelPaths = [[], [], [], [], []];
  weeks.forEach((week, colIdx) => {
    for (let row = 0; row < 7; row += 1) {
      const cell = week[row];
      if (!cell) continue;
      const lvl = Math.min(4, Math.max(0, cell.level ?? 0));
      const rx = gridX + colIdx * pitch;
      const ry = gridY + row * pitch;
      levelPaths[lvl].push(`M${rx},${ry}h${cellSize}v${cellSize}h-${cellSize}z`);
    }
  });

  const gridPathsXml = levelPaths
    .map((segs, lvl) => {
      if (segs.length === 0) return "";
      return `<path d="${segs.join("")}" fill="${theme.heatmap[lvl]}" shape-rendering="crispEdges"/>`;
    })
    .filter(Boolean)
    .join("\n    ");

  // Legend swatches in header
  const legendSwatches = theme.heatmap
    .map(
      (col, i) =>
        `<rect x="${734 + i * 11}" y="15" width="8" height="8" fill="${col}" shape-rendering="crispEdges"/>`
    )
    .join("");

  const currentRangeStr = gh.currentRange
    ? `${formatShortDate(gh.currentRange.start)} – ${formatShortDate(gh.currentRange.end)}`
    : "ready for next commit";
  const bestRangeStr = gh.bestRange
    ? `${formatShortDate(gh.bestRange.start)} – ${formatShortDate(gh.bestRange.end)}`
    : "past 12 months";

  const lastPushText = gh.lastPush
    ? `${gh.lastPush.age} · ${truncate(gh.lastPush.repo, 15)}`
    : "active on GitHub";

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="GitHub Activity Heatmap for @${escapeXml(config.username)}">
  <!-- Outer Card -->
  <rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="6" fill="${theme.bg}" stroke="${theme.line}" stroke-width="1"/>

  <!-- Top Header Strip -->
  <path d="M1,6 Q1,1 6,1 H${w - 6} Q${w - 1},1 ${w - 1},6 V38 H1 Z" fill="${theme.panel}"/>
  <line x1="1" y1="38" x2="${w - 1}" y2="38" stroke="${theme.line}" stroke-width="1"/>

  ${renderPixelText(">", { x: 22, y: 13, scale: 2, fill: theme.blue })}
  ${renderPixelText("ACTIVITY", { x: 38, y: 13, scale: 2, letterSpacing: 1, fill: theme.text })}
  <text x="150" y="23" font-family="${FONT_MONO}" font-size="10" fill="${theme.dim}">@${escapeXml(config.username)}  ·  LAST 12 MONTHS</text>

  <!-- Heatmap Intensity Legend -->
  <text x="726" y="22.5" text-anchor="end" font-family="${FONT_MONO}" font-size="8.5" fill="${theme.dim}">Less</text>
  ${legendSwatches}
  <text x="795" y="22.5" font-family="${FONT_MONO}" font-size="8.5" fill="${theme.dim}">More</text>

  <!-- Left: 52-Week Pixel Heatmap -->
  ${monthLabels.join("\n  ")}
  <text x="20" y="${gridY + 1 * pitch + 7.5}" font-family="${FONT_MONO}" font-size="8.5" fill="${theme.dim}">Mon</text>
  <text x="20" y="${gridY + 3 * pitch + 7.5}" font-family="${FONT_MONO}" font-size="8.5" fill="${theme.dim}">Wed</text>
  <text x="20" y="${gridY + 5 * pitch + 7.5}" font-family="${FONT_MONO}" font-size="8.5" fill="${theme.dim}">Fri</text>
  <g>
    ${gridPathsXml}
  </g>

  <!-- Footer Note under Heatmap -->
  <text x="${gridX}" y="175" font-family="${FONT_MONO}" font-size="9.5" fill="${theme.dim}">Last push: <tspan fill="${theme.text}">${escapeXml(lastPushText)}</tspan></text>
  <text x="618" y="175" text-anchor="end" font-family="${FONT_MONO}" font-size="9.5" fill="${theme.dim}">${gh.activeDays} active days</text>

  <!-- Vertical Divider -->
  <line x1="636" y1="50" x2="636" y2="${h - 18}" stroke="${theme.line}" stroke-width="1"/>

  <!-- Right Sidebar: Streak & Yearly Summary -->
  <g transform="translate(656, 54)">
    <text x="0" y="10" font-family="${FONT_MONO}" font-size="8.5" font-weight="600" letter-spacing="0.8" fill="${theme.dim}">CURRENT STREAK</text>
    ${renderPixelText(`${gh.currentStreak} DAYS`, {
      x: 0,
      y: 17,
      scale: 2,
      letterSpacing: 1,
      fill: gh.currentStreak > 0 ? theme.blue : theme.text,
    })}
    <text x="0" y="42" font-family="${FONT_MONO}" font-size="8.5" fill="${theme.dim}">${escapeXml(currentRangeStr)}</text>

    <line x1="0" y1="52" x2="162" y2="52" stroke="${theme.line}" stroke-width="1"/>

    <text x="0" y="66" font-family="${FONT_MONO}" font-size="8.5" font-weight="600" letter-spacing="0.8" fill="${theme.dim}">BEST STREAK</text>
    ${renderPixelText(`${gh.bestStreak} DAYS`, {
      x: 0,
      y: 73,
      scale: 2,
      letterSpacing: 1,
      fill: theme.pale,
    })}
    <text x="0" y="98" font-family="${FONT_MONO}" font-size="8.5" fill="${theme.dim}">${escapeXml(bestRangeStr)}</text>

    <line x1="0" y1="108" x2="162" y2="108" stroke="${theme.line}" stroke-width="1"/>

    <text x="0" y="122" font-family="${FONT_MONO}" font-size="8.5" font-weight="600" letter-spacing="0.8" fill="${theme.dim}">THIS YEAR</text>
    ${renderPixelText(formatCompactNumber(gh.totalContributions), {
      x: 0,
      y: 129,
      scale: 2,
      letterSpacing: 1,
      fill: theme.blue,
    })}
    <text x="${measurePixelText(formatCompactNumber(gh.totalContributions), 2, 1) + 10}" y="142" font-family="${FONT_MONO}" font-size="9" fill="${theme.dim}">contributions</text>
  </g>

  ${renderCornerTicks(w, h, theme.lineStrong, 7)}
</svg>
`;
}
