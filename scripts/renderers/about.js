import { formatCompactNumber } from "../lib/github.js";
import { renderPixelText } from "../lib/pixel-font.js";
import {
  escapeXml,
  FONT_MONO,
  FONT_SANS,
  renderCornerTicks,
  renderScanlinesPattern,
} from "../lib/svg-utils.js";

export function renderAboutSvg(data, config, theme, avatarDataUri) {
  const w = 840;
  const h = 252;
  const gh = data.github;

  const stats = [
    {
      value: formatCompactNumber(gh.totalContributions),
      label: "CONTRIBUTIONS",
      sub: "LAST 12 MONTHS",
    },
    {
      value: String(gh.activeDays),
      label: "ACTIVE DAYS",
      sub: "DAYS SHIPPED",
    },
    {
      value: `${gh.bestStreak}D`,
      label: "BEST STREAK",
      sub: "CONSECUTIVE DAYS",
    },
    {
      value: String(gh.peakDayCount || gh.publicRepos),
      label: gh.peakDayCount ? "PEAK DAY" : "PUBLIC REPOS",
      sub: gh.peakDayCount ? "MAX IN 24 HOURS" : "OPEN SOURCE",
    },
  ];

  const colW = (w - 48) / 4;
  const statsXml = stats
    .map((stat, idx) => {
      const cx = 24 + idx * colW;
      const divider =
        idx > 0
          ? `<line x1="${cx}" y1="184" x2="${cx}" y2="234" stroke="${theme.line}" stroke-width="1"/>`
          : "";
      const textX = cx + 18;
      return `${divider}
      ${renderPixelText(stat.value, {
        x: textX,
        y: 185,
        scale: 3,
        letterSpacing: 1,
        fill: idx === 0 ? theme.blue : theme.pale,
      })}
      <text x="${textX}" y="220" font-family="${FONT_MONO}" font-size="9.5" font-weight="600" letter-spacing="0.8" fill="${theme.text}">${escapeXml(stat.label)}</text>
      <text x="${textX}" y="233" font-family="${FONT_MONO}" font-size="8.5" fill="${theme.dim}">${escapeXml(stat.sub)}</text>`;
    })
    .join("\n    ");

  const metaItems = [
    `Member · ${gh.memberSince}`,
    config.location.region,
    `${config.certificates.length} Certiport Certs`,
    config.links.portfolioDisplay,
  ].join("   ·   ");

  const avatarX = 716;
  const avatarY = 54;
  const avatarSize = 96;

  const avatarBg = theme.name === "dark" ? "#dceaff" : "#d8deec";
  const avatarXml = avatarDataUri
    ? `<rect x="${avatarX}" y="${avatarY}" width="${avatarSize}" height="${avatarSize}" rx="3" fill="${avatarBg}"/>
       <image x="${avatarX}" y="${avatarY}" width="${avatarSize}" height="${avatarSize}" href="${avatarDataUri}" preserveAspectRatio="xMidYMid slice" clip-path="url(#avatar-clip-${theme.name})"/>`
    : `<rect x="${avatarX}" y="${avatarY}" width="${avatarSize}" height="${avatarSize}" fill="${theme.elevated}"/>
       ${renderPixelText("NR", { x: avatarX + 48, y: avatarY + 38, scale: 3, fill: theme.blue, align: "center" })}`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="About ${escapeXml(config.displayName)} (@${escapeXml(config.username)})">
  <defs>
    ${renderScanlinesPattern(`about-scan-${theme.name}`, theme.scanOpacity * 0.55)}
    <clipPath id="avatar-clip-${theme.name}">
      <rect x="${avatarX}" y="${avatarY}" width="${avatarSize}" height="${avatarSize}" rx="3"/>
    </clipPath>
  </defs>

  <style>
    .status-dot {
      animation: statusPulse 2.4s ease-in-out infinite;
    }
    @keyframes statusPulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.35; }
    }
    @media (prefers-reduced-motion: reduce) {
      .status-dot { animation: none !important; }
    }
  </style>

  <!-- Card Background -->
  <rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="6" fill="${theme.bg}" stroke="${theme.line}" stroke-width="1"/>
  <!-- Header Strip -->
  <path d="M1,6 Q1,1 6,1 H${w - 6} Q${w - 1},1 ${w - 1},6 V38 H1 Z" fill="${theme.panel}"/>
  <line x1="1" y1="38" x2="${w - 1}" y2="38" stroke="${theme.line}" stroke-width="1"/>

  <!-- Header Left: > ABOUT -->
  ${renderPixelText(">", { x: 22, y: 13, scale: 2, fill: theme.blue })}
  ${renderPixelText("ABOUT", { x: 38, y: 13, scale: 2, letterSpacing: 1, fill: theme.text })}

  <!-- Header Right: Status & Education Pills -->
  <rect x="572" y="10" width="118" height="19" rx="2" fill="${theme.bg}" stroke="${theme.lineStrong}" stroke-width="1"/>
  <rect x="581" y="16.5" width="6" height="6" fill="${theme.blue}" class="status-dot" shape-rendering="crispEdges"/>
  <text x="593" y="23" font-family="${FONT_MONO}" font-size="9.5" font-weight="600" letter-spacing="0.4" fill="${theme.text}">${escapeXml(config.status)}</text>

  <rect x="698" y="10" width="118" height="19" rx="2" fill="${theme.bg}" stroke="${theme.line}" stroke-width="1"/>
  <text x="757" y="23" text-anchor="middle" font-family="${FONT_MONO}" font-size="9.5" fill="${theme.dim}">${escapeXml(config.educationShort)}</text>

  <!-- Main Bio Content -->
  <text x="26" y="76" font-family="${FONT_SANS}" font-size="22" font-weight="700" letter-spacing="-0.3" fill="${theme.text}">${escapeXml(config.displayName)}</text>
  <text x="226" y="76" font-family="${FONT_MONO}" font-size="12" fill="${theme.blue}">${escapeXml(config.alias)}</text>
  <text x="292" y="76" font-family="${FONT_MONO}" font-size="12" fill="${theme.dim}">·  @${escapeXml(config.username)}</text>

  <text x="26" y="104" font-family="${FONT_SANS}" font-size="13" fill="${theme.dim}">${escapeXml(config.bioLines[0])}</text>
  <text x="26" y="123" font-family="${FONT_SANS}" font-size="13" fill="${theme.dim}">${escapeXml(config.bioLines[1])}</text>

  <!-- Metadata Strip -->
  <rect x="26" y="138" width="4" height="11" fill="${theme.blue}" shape-rendering="crispEdges"/>
  <text x="38" y="147.5" font-family="${FONT_MONO}" font-size="10.5" fill="${theme.dim}">${escapeXml(metaItems)}</text>

  <!-- Framed Doberman Avatar (from amorcillo.vercel.app) -->
  <g>
    <rect x="${avatarX - 3}" y="${avatarY - 3}" width="${avatarSize + 6}" height="${avatarSize + 6}" rx="4" fill="${theme.panel}" stroke="${theme.lineStrong}" stroke-width="1"/>
    ${avatarXml}
    <rect x="${avatarX}" y="${avatarY}" width="${avatarSize}" height="${avatarSize}" fill="url(#about-scan-${theme.name})" clip-path="url(#avatar-clip-${theme.name})"/>
    <!-- Cobalt corner frame ticks -->
    <path d="M${avatarX - 3},${avatarY + 9} V${avatarY - 3} H${avatarX + 9} M${avatarX + avatarSize - 9},${avatarY + avatarSize + 3} H${avatarX + avatarSize + 3} V${avatarY + avatarSize - 9}" fill="none" stroke="${theme.blue}" stroke-width="1.5" shape-rendering="crispEdges"/>
    <!-- Portfolio "11" micro badge -->
    <rect x="${avatarX + avatarSize - 20}" y="${avatarY + 4}" width="16" height="13" rx="1" fill="${theme.blue}"/>
    <text x="${avatarX + avatarSize - 12}" y="${avatarY + 13.5}" text-anchor="middle" font-family="${FONT_MONO}" font-size="8.5" font-weight="700" fill="${theme.ink}">${escapeXml(config.avatar.badge)}</text>
  </g>

  <!-- Divider before 4-Column Stat Strip -->
  <line x1="22" y1="169" x2="${w - 22}" y2="169" stroke="${theme.line}" stroke-width="1"/>

  <!-- 4-Column Live Stat Counters -->
  ${statsXml}

  ${renderCornerTicks(w, h, theme.lineStrong, 7)}
</svg>
`;
}
