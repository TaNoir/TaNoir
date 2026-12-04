import { renderPixelSprite, renderPixelText } from "../lib/pixel-font.js";
import { getLanguageColor, getSkyPalette } from "../lib/themes.js";
import {
  escapeXml,
  FONT_MONO,
  renderCornerTicks,
  renderScanlinesPattern,
  truncate,
} from "../lib/svg-utils.js";

const CLOUD_SPRITE_A = [
  "....111111......",
  "..1111111111....",
  ".1111111111111..",
  "111111111111111.",
  "2221111222111222",
  ".22222222222222.",
];

const CLOUD_SPRITE_B = [
  "...11111....",
  ".111111111..",
  "11111111111.",
  "22211122222.",
];

const STAR_POSTER_SPRITE = [
  ".......1.......",
  ".......1.......",
  "......111......",
  "......111......",
  ".....11111.....",
  "....1111111....",
  "..11111111111..",
  "111111111111111",
  "..11111111111..",
  "....1111111....",
  ".....11111.....",
  "......111......",
  "......111......",
  ".......1.......",
  ".......1.......",
];

const DOBERMAN_SPRITE = [
  "....1..1........",
  "....11.11.......",
  "....111111......",
  "....12111111....",
  "....111111111...",
  "....1111111.....",
  "....SCSCS.......",
  "...111111.......",
  "..11211111......",
  "..11211111......",
  ".1111111111.....",
  ".1111111111.....",
  ".111.11..11.....",
  "111..11..11.....",
  "11...11..11.....",
  ".....11..11.....",
];

const PLANT_SPRITE = [
  "...2..2...",
  "..212212..",
  ".21121112.",
  "..112111..",
  "...1111...",
  "..333333..",
  "..333333..",
  "...3333...",
];

const SILL_SUCCULENT_SPRITE = [
  "..2..2..",
  ".212212.",
  "..1111..",
  ".333333.",
  "..3333..",
];

function renderWindowScene(weather, theme) {
  const sky = getSkyPalette(weather.timeOfDay, weather.condition);
  const wx = 44;
  const wy = 84;
  const ww = 204;
  const wh = 118;

  const layers = [];

  // Sky bands (crisp retro stepped gradient + subtle Bayer-like dither row)
  layers.push(
    `<rect x="${wx}" y="${wy}" width="${ww}" height="${wh}" fill="url(#sky-grad-${theme.name})"/>`
  );

  // Subtle dither dots echoing amorcillo.vercel.app's hero sky
  const ditherPts = [];
  for (let dy = 0; dy < 54; dy += 6) {
    const offset = (dy / 6) % 2 === 0 ? 0 : 4;
    for (let dx = offset; dx < ww; dx += 8) {
      ditherPts.push(`M${wx + dx},${wy + dy}h2v2h-2z`);
    }
  }
  layers.push(
    `<path d="${ditherPts.join("")}" fill="${sky.cloudLight}" opacity="0.16" shape-rendering="crispEdges"/>`
  );

  // Celestial objects: stars + moon at night, sun during clear/partly-cloudy day or dawn/dusk
  if (sky.stars) {
    const starCoords = [
      [58, 94, 0], [84, 106, 0.7], [118, 92, 1.4], [148, 102, 0.3],
      [182, 96, 1.1], [212, 108, 1.8], [72, 124, 0.9], [164, 118, 0.5],
      [230, 94, 1.5], [102, 116, 1.9],
    ];
    for (const [sx, sy, delay] of starCoords) {
      layers.push(
        `<rect x="${sx}" y="${sy}" width="2" height="2" fill="${sky.celestial}" class="star-twinkle" style="animation-delay:${delay}s" shape-rendering="crispEdges"/>`
      );
    }
    // Crescent pixel moon
    const moonSprite = [
      "..111..",
      ".111...",
      "111....",
      "111....",
      ".111...",
      "..111..",
    ];
    layers.push(
      renderPixelSprite(moonSprite, { "1": sky.celestial }, { x: 210, y: 94, pixelSize: 3 })
    );
  } else if (weather.condition === "clear" || weather.condition === "partly-cloudy") {
    const sunY = weather.timeOfDay === "day" ? 96 : 138;
    layers.push(
      `<rect x="206" y="${sunY}" width="18" height="18" fill="${sky.celestial}" opacity="0.22" shape-rendering="crispEdges"/>`,
      `<rect x="209" y="${sunY + 3}" width="12" height="12" fill="${sky.celestial}" shape-rendering="crispEdges"/>`
    );
  }

  // Drifting pixel clouds
  const cloudPalette = { "1": sky.cloudLight, "2": sky.cloudDark };
  const cloudOpacity = weather.condition === "clear" ? 0.35 : 0.9;
  layers.push(
    `<g class="cloud-drift-a" opacity="${cloudOpacity}">
      ${renderPixelSprite(CLOUD_SPRITE_A, cloudPalette, { x: 54, y: 98, pixelSize: 3 })}
      ${renderPixelSprite(CLOUD_SPRITE_B, cloudPalette, { x: 162, y: 112, pixelSize: 3 })}
    </g>`
  );
  if (weather.condition === "cloudy" || weather.condition === "rain" || weather.condition === "drizzle" || weather.condition === "storm") {
    layers.push(
      `<g class="cloud-drift-b" opacity="0.88">
        ${renderPixelSprite(CLOUD_SPRITE_A, cloudPalette, { x: 116, y: 92, pixelSize: 3 })}
        ${renderPixelSprite(CLOUD_SPRITE_B, cloudPalette, { x: 64, y: 120, pixelSize: 3 })}
      </g>`
    );
  }

  // Lightning flash for thunderstorms
  if (weather.condition === "storm") {
    layers.push(
      `<rect x="${wx}" y="${wy}" width="${ww}" height="${wh}" fill="#dceaff" class="storm-flash"/>`
    );
  }

  // Distant Mt. Apo silhouette + Davao City pixel skyline
  const ridgeColor = weather.timeOfDay === "night" ? "#0b1120" : "#152547";
  const bldgColor = weather.timeOfDay === "night" ? "#070a12" : "#0e172c";
  const litWin = weather.timeOfDay === "night" || weather.timeOfDay === "dusk" ? "#f5b855" : "#8fbaff";

  layers.push(
    `<path d="M44,186 L72,168 L98,176 L132,158 L164,174 L196,166 L248,182 V202 H44 Z" fill="${ridgeColor}" shape-rendering="crispEdges"/>`,
    `<path d="M44,202 V182 H58 V174 H72 V186 H84 V170 H102 V184 H116 V178 H134 V188 H152 V172 H170 V184 H188 V168 H206 V182 H224 V176 H248 V202 Z" fill="${bldgColor}" shape-rendering="crispEdges"/>`
  );

  // Tiny skyline windows
  const cityLights = [
    [62, 178], [66, 178], [88, 174], [94, 174], [88, 180],
    [156, 176], [162, 176], [192, 172], [198, 172], [192, 178], [228, 180],
  ];
  const lightPath = cityLights.map(([lx, ly]) => `M${lx},${ly}h2v2h-2z`).join("");
  layers.push(`<path d="${lightPath}" fill="${litWin}" opacity="0.82" shape-rendering="crispEdges"/>`);

  // Weather precipitation: drizzle / rain / storm
  if (weather.condition === "drizzle" || weather.condition === "rain" || weather.condition === "storm") {
    const dense = weather.condition !== "drizzle";
    const dropColor = weather.timeOfDay === "night" ? "#7fb2ff" : "#dceaff";
    const dropsA = [
      [56, 90], [78, 118], [98, 96], [122, 128], [146, 88], [172, 114],
      [196, 94], [224, 122], [68, 148], [112, 156], [160, 146], [210, 152],
    ];
    const dropsB = [
      [64, 104], [88, 134], [110, 108], [136, 140], [160, 102], [184, 130],
      [208, 106], [234, 138], [82, 166], [142, 170], [190, 164], [226, 168],
    ];
    const len = dense ? 9 : 6;
    const makeDrops = (pts) =>
      pts
        .map(([dx, dy]) => `M${dx},${dy} L${dx - 2},${dy + len}`)
        .join(" ");

    layers.push(
      `<path d="${makeDrops(dropsA)}" stroke="${dropColor}" stroke-width="1.3" opacity="${dense ? 0.65 : 0.48}" class="rain-a" shape-rendering="crispEdges"/>`
    );
    if (dense) {
      layers.push(
        `<path d="${makeDrops(dropsB)}" stroke="${dropColor}" stroke-width="1.3" opacity="0.55" class="rain-b" shape-rendering="crispEdges"/>`
      );
    }
  }

  // Translucent window weather HUD pill (direct match to amorcillo.vercel.app)
  const hudText = `${weather.shortCity} / ${weather.temperatureC}°C / ${weather.label}`;
  layers.push(
    `<rect x="${wx + 6}" y="${wy + wh - 20}" width="${Math.min(192, hudText.length * 6.1 + 14)}" height="15" rx="2" fill="#09090b" fill-opacity="0.82"/>`,
    `<text x="${wx + 12}" y="${wy + wh - 9.5}" font-family="${FONT_MONO}" font-size="9" fill="#dceaff">${escapeXml(hudText)}</text>`
  );

  return `<g clip-path="url(#win-clip-${theme.name})">
    ${layers.join("\n    ")}
  </g>`;
}

function renderBookshelf(languages, theme) {
  const r = theme.room;
  const sx = 676;
  const sy = 68;
  const sw = 132;
  const sh = 152;

  const topLanguages = (languages && languages.length > 0
    ? languages
    : [
        { name: "TypeScript", bytes: 420000 },
        { name: "Svelte", bytes: 300000 },
        { name: "C#", bytes: 140000 },
        { name: "Rust", bytes: 81000 },
        { name: "SQL", bytes: 75000 },
        { name: "CSS", bytes: 48000 },
        { name: "JavaScript", bytes: 12000 },
      ]
  ).slice(0, 8);

  const midBooks = topLanguages.slice(0, 4);
  const botBooks = topLanguages.slice(4, 8);

  const buildBookRow = (items, baseY, startX, heights) => {
    let cx = startX;
    const elems = [];
    items.forEach((lang, idx) => {
      const bw = idx === 0 ? 22 : idx === 1 ? 20 : 18;
      const bh = heights[idx % heights.length];
      const by = baseY - bh;
      const color = getLanguageColor(lang.name, theme.blue);
      elems.push(
        `<rect x="${cx}" y="${by}" width="${bw}" height="${bh}" fill="${color}" shape-rendering="crispEdges"/>`,
        `<rect x="${cx}" y="${by}" width="3" height="${bh}" fill="#ffffff" fill-opacity="0.22" shape-rendering="crispEdges"/>`,
        `<rect x="${cx + bw - 2}" y="${by}" width="2" height="${bh}" fill="#000000" fill-opacity="0.28" shape-rendering="crispEdges"/>`,
        `<rect x="${cx + 4}" y="${by + 6}" width="${bw - 8}" height="2" fill="#09090b" fill-opacity="0.45" shape-rendering="crispEdges"/>`,
        `<rect x="${cx + 4}" y="${by + bh - 8}" width="${bw - 8}" height="2" fill="#09090b" fill-opacity="0.35" shape-rendering="crispEdges"/>`
      );
      cx += bw + 3;
    });
    // Add a tiny leaning accent book on the right
    if (cx < sx + sw - 22) {
      elems.push(
        `<polygon points="${cx + 4},${baseY} ${cx + 13},${baseY} ${cx + 21},${baseY - 26} ${cx + 12},${baseY - 26}" fill="${theme.blueMid}" shape-rendering="crispEdges"/>`
      );
    }
    return elems.join("\n      ");
  };

  // Micro 2x2 language legend below the bookshelf
  const legendItems = topLanguages.slice(0, 4);
  const legendXml = legendItems
    .map((lang, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const lx = sx + col * 67;
      const ly = 240 + row * 18;
      const color = getLanguageColor(lang.name, theme.blue);
      return `<rect x="${lx}" y="${ly}" width="6" height="6" fill="${color}" shape-rendering="crispEdges"/>
      <text x="${lx + 10}" y="${ly + 6}" font-family="${FONT_MONO}" font-size="9" fill="${theme.dim}">${escapeXml(truncate(lang.name, 10))}</text>`;
    })
    .join("\n      ");

  return `<g>
    <!-- Bookshelf frame -->
    <rect x="${sx}" y="${sy}" width="${sw}" height="${sh}" fill="${r.woodDark}" stroke="${theme.line}" stroke-width="1" shape-rendering="crispEdges"/>
    <rect x="${sx + 6}" y="${sy + 6}" width="${sw - 12}" height="42" fill="${r.wall}" shape-rendering="crispEdges"/>
    <rect x="${sx + 6}" y="${sy + 54}" width="${sw - 12}" height="44" fill="${r.wall}" shape-rendering="crispEdges"/>
    <rect x="${sx + 6}" y="${sy + 104}" width="${sw - 12}" height="42" fill="${r.wall}" shape-rendering="crispEdges"/>
    <!-- Shelf ledges -->
    <rect x="${sx + 4}" y="${sy + 48}" width="${sw - 8}" height="6" fill="${r.woodTop}" shape-rendering="crispEdges"/>
    <rect x="${sx + 4}" y="${sy + 98}" width="${sw - 8}" height="6" fill="${r.woodTop}" shape-rendering="crispEdges"/>
    <rect x="${sx + 4}" y="${sy + 146}" width="${sw - 8}" height="6" fill="${r.woodTop}" shape-rendering="crispEdges"/>

    <!-- Top shelf: plant, Certiport plaque, mini synth -->
    ${renderPixelSprite(
      PLANT_SPRITE,
      { "1": r.plantDark, "2": r.plantLight, "3": r.pot },
      { x: sx + 10, y: sy + 24, pixelSize: 3 }
    )}
    <!-- Cert plaque -->
    <rect x="${sx + 48}" y="${sy + 18}" width="40" height="30" fill="${theme.panel}" stroke="${theme.lineStrong}" stroke-width="1" shape-rendering="crispEdges"/>
    <rect x="${sx + 53}" y="${sy + 23}" width="6" height="6" fill="${theme.blue}" shape-rendering="crispEdges"/>
    <rect x="${sx + 63}" y="${sy + 24}" width="18" height="2" fill="${theme.text}" opacity="0.7" shape-rendering="crispEdges"/>
    <rect x="${sx + 63}" y="${sy + 29}" width="12" height="2" fill="${theme.dim}" opacity="0.7" shape-rendering="crispEdges"/>
    <rect x="${sx + 53}" y="${sy + 36}" width="28" height="2" fill="${theme.lineStrong}" shape-rendering="crispEdges"/>
    <rect x="${sx + 53}" y="${sy + 41}" width="20" height="2" fill="${theme.blue}" opacity="0.7" shape-rendering="crispEdges"/>
    <!-- Retro cassette / audio block -->
    <rect x="${sx + 96}" y="${sy + 28}" width="24" height="20" fill="${r.bezel}" stroke="${theme.lineStrong}" stroke-width="1" shape-rendering="crispEdges"/>
    <rect x="${sx + 100}" y="${sy + 32}" width="16" height="6" fill="${theme.blue}" opacity="0.85" shape-rendering="crispEdges"/>
    <rect x="${sx + 101}" y="${sy + 41}" width="4" height="4" fill="${theme.dim}" shape-rendering="crispEdges"/>
    <rect x="${sx + 111}" y="${sy + 41}" width="4" height="4" fill="${theme.dim}" shape-rendering="crispEdges"/>

    <!-- Middle & Bottom shelf language books -->
    ${buildBookRow(midBooks, sy + 98, sx + 12, [38, 34, 36, 30])}
    ${buildBookRow(botBooks, sy + 146, sx + 12, [34, 30, 36, 28])}

    <!-- Bookshelf language legend -->
    ${legendXml}
  </g>`;
}

function renderMonitorScreen(commits, theme) {
  const sx = 386;
  const sy = 94;
  const sw = 178;
  const sh = 92;

  const feed = (commits && commits.length > 0
    ? commits
    : [
        { sha: "8f4e21a", repo: "Personal-Resume", message: "Write a proper README with screenshots", age: "13d" },
        { sha: "2c91b04", repo: "lantaw", message: "feat(web): Horizon restyle across screens", age: "19d" },
        { sha: "9a3d7f1", repo: "Personal-Resume", message: "Turn 404 into wandering dogs and cats", age: "13d" },
        { sha: "e712c9b", repo: "lantaw", message: "build: harden the Vercel build", age: "20d" },
      ]
  ).slice(0, 6);

  // Duplicate list for seamless vertical marquee
  const doubled = [...feed, ...feed];
  const rowH = 22;
  const singleHeight = feed.length * rowH;

  const commitRows = doubled
    .map((c, idx) => {
      const cy = idx * rowH;
      const repoLabel = truncate(c.repo, 13);
      const msgLabel = truncate(c.message, 25);
      return `<g transform="translate(0, ${cy})">
        <text x="6" y="9" font-family="${FONT_MONO}" font-size="8" fill="${theme.blue}">${escapeXml(c.sha)}</text>
        <text x="48" y="9" font-family="${FONT_MONO}" font-size="8" fill="#94949b">${escapeXml(repoLabel)}</text>
        <text x="6" y="18" font-family="${FONT_MONO}" font-size="8" fill="#dceaff">${escapeXml(msgLabel)}</text>
      </g>`;
    })
    .join("\n        ");

  return `<g>
    <!-- Screen backdrop -->
    <rect x="${sx}" y="${sy}" width="${sw}" height="${sh}" fill="${theme.room.screenBg}" shape-rendering="crispEdges"/>
    <!-- Terminal titlebar -->
    <rect x="${sx}" y="${sy}" width="${sw}" height="13" fill="#141824" shape-rendering="crispEdges"/>
    <rect x="${sx + 5}" y="${sy + 5}" width="3" height="3" fill="${theme.blue}" shape-rendering="crispEdges"/>
    <rect x="${sx + 11}" y="${sy + 5}" width="3" height="3" fill="#4a5568" shape-rendering="crispEdges"/>
    <rect x="${sx + 17}" y="${sy + 5}" width="3" height="3" fill="#4a5568" shape-rendering="crispEdges"/>
    <text x="${sx + 26}" y="${sy + 9.5}" font-family="${FONT_MONO}" font-size="7.5" fill="#94949b">TaNoir@davao ~/git</text>

    <!-- Clipped scrolling commit log -->
    <g clip-path="url(#screen-log-clip-${theme.name})">
      <g transform="translate(${sx}, ${sy + 17})">
        <g class="commit-scroll" style="--scroll-dist:-${singleHeight}px">
          ${commitRows}
        </g>
      </g>
    </g>

    <!-- Bottom prompt bar -->
    <rect x="${sx}" y="${sy + sh - 13}" width="${sw}" height="13" fill="#0d111a" shape-rendering="crispEdges"/>
    <line x1="${sx}" y1="${sy + sh - 13}" x2="${sx + sw}" y2="${sy + sh - 13}" stroke="#1f293d" stroke-width="1"/>
    <text x="${sx + 6}" y="${sy + sh - 4}" font-family="${FONT_MONO}" font-size="8" fill="#94949b">$ git log --oneline</text>
    <rect x="${sx + 104}" y="${sy + sh - 10}" width="5" height="7" fill="${theme.blue}" class="cursor-blink" shape-rendering="crispEdges"/>
  </g>`;
}

export function renderStudioSvg(data, config, theme) {
  const w = 840;
  const h = 316;
  const r = theme.room;
  const sky = getSkyPalette(data.weather.timeOfDay, data.weather.condition);
  const feedCount = Math.max(4, Math.min(6, (data.github.commits || []).length || 4));
  const scrollDist = feedCount * 22;

  const statusLeft = `${config.status}  ·  ${config.location.region.toUpperCase()}  ·  ${data.weather.timeStr} ${data.weather.tzLabel}`;
  const statusRight = `${config.links.portfolioDisplay}  ·  @${config.username}`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${escapeXml(config.displayName)} Pixel Studio — live ${escapeXml(data.weather.city)} weather and commits">
  <defs>
    ${renderScanlinesPattern(`studio-scan-${theme.name}`, theme.scanOpacity)}
    <linearGradient id="sky-grad-${theme.name}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${sky.top}"/>
      <stop offset="55%" stop-color="${sky.mid}"/>
      <stop offset="100%" stop-color="${sky.bottom}"/>
    </linearGradient>
    <linearGradient id="lamp-cone-${theme.name}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${r.lampGlow}" stop-opacity="${theme.name === "dark" ? "0.28" : "0.14"}"/>
      <stop offset="100%" stop-color="${r.lampGlow}" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="ambient-bar-${theme.name}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${theme.blue}" stop-opacity="${theme.name === "dark" ? "0.18" : "0.08"}"/>
      <stop offset="100%" stop-color="${theme.blue}" stop-opacity="0"/>
    </linearGradient>
    <clipPath id="win-clip-${theme.name}">
      <rect x="44" y="84" width="204" height="118"/>
    </clipPath>
    <clipPath id="screen-log-clip-${theme.name}">
      <rect x="386" y="109" width="178" height="62"/>
    </clipPath>
    <clipPath id="card-clip-${theme.name}">
      <rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="6"/>
    </clipPath>
  </defs>

  <style>
    .commit-scroll {
      animation: commitMarquee ${Math.max(12, feedCount * 3)}s linear infinite;
    }
    @keyframes commitMarquee {
      0% { transform: translateY(0); }
      100% { transform: translateY(-${scrollDist}px); }
    }
    .cursor-blink {
      animation: blink 1.1s steps(1, end) infinite;
    }
    @keyframes blink {
      0%, 49% { opacity: 1; }
      50%, 100% { opacity: 0; }
    }
    .led-pulse {
      animation: ledPulse 2.6s ease-in-out infinite;
    }
    @keyframes ledPulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.3; }
    }
    .star-twinkle {
      animation: twinkle 3.2s ease-in-out infinite;
    }
    @keyframes twinkle {
      0%, 100% { opacity: 0.9; }
      50% { opacity: 0.2; }
    }
    .cloud-drift-a {
      animation: driftA 22s ease-in-out infinite alternate;
    }
    .cloud-drift-b {
      animation: driftB 18s ease-in-out infinite alternate;
    }
    @keyframes driftA {
      0% { transform: translateX(-6px); }
      100% { transform: translateX(10px); }
    }
    @keyframes driftB {
      0% { transform: translateX(8px); }
      100% { transform: translateX(-8px); }
    }
    .rain-a {
      animation: rainFall 1.05s linear infinite;
    }
    .rain-b {
      animation: rainFall 0.85s linear infinite;
      animation-delay: -0.45s;
    }
    @keyframes rainFall {
      0% { transform: translate(3px, -16px); }
      100% { transform: translate(-5px, 24px); }
    }
    .storm-flash {
      opacity: 0;
      animation: lightning 6.5s linear infinite;
    }
    @keyframes lightning {
      0%, 91%, 94%, 97%, 100% { opacity: 0; }
      92%, 95% { opacity: 0.35; }
    }
    .steam-a {
      animation: steamUp 2.8s ease-in-out infinite;
    }
    .steam-b {
      animation: steamUp 2.8s ease-in-out infinite;
      animation-delay: 1.4s;
    }
    @keyframes steamUp {
      0% { transform: translateY(2px); opacity: 0; }
      35% { opacity: 0.7; }
      100% { transform: translateY(-9px); opacity: 0; }
    }
    .dog-idle {
      animation: dogBreath 3.8s ease-in-out infinite;
    }
    @keyframes dogBreath {
      0%, 100% { transform: translateY(0); }
      50% { transform: translateY(-1px); }
    }
    @media (prefers-reduced-motion: reduce) {
      .commit-scroll, .cursor-blink, .led-pulse, .star-twinkle,
      .cloud-drift-a, .cloud-drift-b, .rain-a, .rain-b,
      .storm-flash, .steam-a, .steam-b, .dog-idle {
        animation: none !important;
      }
    }
  </style>

  <g clip-path="url(#card-clip-${theme.name})">
    <!-- Room Wall & Architectural Paneling -->
    <rect x="0" y="0" width="${w}" height="226" fill="${r.wall}"/>
    <rect x="16" y="12" width="808" height="208" fill="${r.wallPanel}" stroke="${theme.line}" stroke-width="1" stroke-opacity="0.55" shape-rendering="crispEdges"/>
    <!-- Subtle vertical architectural seams -->
    <line x1="268" y1="12" x2="268" y2="220" stroke="${r.wallAccent}" stroke-width="1"/>
    <line x1="664" y1="12" x2="664" y2="220" stroke="${r.wallAccent}" stroke-width="1"/>

    <!-- Baseboard & Pixel Plank Floor -->
    <rect x="0" y="220" width="${w}" height="10" fill="${r.baseboard}" shape-rendering="crispEdges"/>
    <rect x="0" y="230" width="${w}" height="58" fill="${r.floor}" shape-rendering="crispEdges"/>
    <line x1="0" y1="244" x2="${w}" y2="244" stroke="${r.floorPlank}" stroke-width="1"/>
    <line x1="0" y1="260" x2="${w}" y2="260" stroke="${r.floorPlank}" stroke-width="1"/>
    <line x1="0" y1="276" x2="${w}" y2="276" stroke="${r.floorPlank}" stroke-width="1"/>

    <!-- Ambient Cobalt Wall Light Bar above desk -->
    <rect x="386" y="42" width="178" height="4" fill="${theme.blue}" opacity="0.8" shape-rendering="crispEdges"/>
    <polygon points="386,46 564,46 588,92 362,92" fill="url(#ambient-bar-${theme.name})"/>

    <!-- Wall LED Sign: EVANDER // NULL.ROT -->
    <g>
      <rect x="36" y="22" width="306" height="36" fill="${theme.panel}" stroke="${theme.lineStrong}" stroke-width="1" shape-rendering="crispEdges"/>
      <rect x="39" y="25" width="300" height="30" fill="${theme.bg}" stroke="${theme.line}" stroke-width="1" shape-rendering="crispEdges"/>
      <rect x="46" y="38" width="4" height="4" fill="${theme.blue}" class="led-pulse" shape-rendering="crispEdges"/>
      <rect x="328" y="38" width="4" height="4" fill="${theme.dim}" opacity="0.6" shape-rendering="crispEdges"/>
      ${renderPixelText(config.wallSign, {
        x: 189,
        y: 33,
        scale: 2,
        letterSpacing: 1,
        fill: theme.pale,
        align: "center",
      })}
    </g>

    <!-- Studio Window (Live Davao Weather & Sky) -->
    <g>
      <rect x="36" y="76" width="220" height="134" fill="${r.bezel}" stroke="${theme.lineStrong}" stroke-width="1" shape-rendering="crispEdges"/>
      <rect x="40" y="80" width="212" height="126" fill="${theme.bg}" shape-rendering="crispEdges"/>
      ${renderWindowScene(data.weather, theme)}
      <!-- Window mullion frame divider -->
      <rect x="144" y="84" width="4" height="118" fill="${r.bezel}" fill-opacity="0.72" shape-rendering="crispEdges"/>
      <rect x="44" y="144" width="204" height="3" fill="${r.bezel}" fill-opacity="0.55" shape-rendering="crispEdges"/>
      <!-- Window Sill + Succulent -->
      <rect x="30" y="210" width="232" height="7" fill="${r.woodTop}" shape-rendering="crispEdges"/>
      <rect x="34" y="217" width="224" height="3" fill="${r.woodDark}" shape-rendering="crispEdges"/>
      ${renderPixelSprite(
        SILL_SUCCULENT_SPRITE,
        { "1": r.plantDark, "2": r.plantLight, "3": r.pot },
        { x: 222, y: 195, pixelSize: 3 }
      )}
    </g>

    <!-- Cybergrunge Framed Wall Poster (4-point star homage to amorcillo.vercel.app) -->
    <g>
      <rect x="278" y="82" width="64" height="86" fill="${r.bezel}" stroke="${theme.lineStrong}" stroke-width="1" shape-rendering="crispEdges"/>
      <rect x="282" y="86" width="56" height="78" fill="#1e4099" shape-rendering="crispEdges"/>
      <!-- Dithered sky highlight in poster -->
      <rect x="282" y="86" width="56" height="32" fill="#5b9bff" fill-opacity="0.45" shape-rendering="crispEdges"/>
      <rect x="282" y="118" width="56" height="18" fill="#dceaff" fill-opacity="0.28" shape-rendering="crispEdges"/>
      ${renderPixelSprite(
        STAR_POSTER_SPRITE,
        { "1": "#09090b" },
        { x: 287, y: 102, pixelSize: 3 }
      )}
      <!-- Tiny vertical katakana strip homage -->
      <rect x="328" y="114" width="7" height="44" fill="#09090b" fill-opacity="0.88" shape-rendering="crispEdges"/>
      <path d="M330,118h3v2h-3z M330,124h3v2h-3z M330,130h3v3h-3z M330,137h3v2h-3z M330,143h3v3h-3z M330,150h3v2h-3z" fill="#dceaff" shape-rendering="crispEdges"/>
    </g>

    <!-- Studio Floor Rug & Pixel Doberman Companion -->
    <g>
      <rect x="134" y="254" width="188" height="28" fill="${r.rugOuter}" shape-rendering="crispEdges"/>
      <rect x="142" y="258" width="172" height="20" fill="${r.rugInner}" shape-rendering="crispEdges"/>
      <rect x="142" y="258" width="172" height="2" fill="${r.rugTrim}" opacity="0.7" shape-rendering="crispEdges"/>
      <rect x="142" y="276" width="172" height="2" fill="${r.rugTrim}" opacity="0.7" shape-rendering="crispEdges"/>
      <g class="dog-idle">
        ${renderPixelSprite(
          DOBERMAN_SPRITE,
          {
            "1": r.dogFur,
            "2": r.dogHighlight,
            S: r.dogSpike,
            C: r.dogCollar,
          },
          { x: 244, y: 222, pixelSize: 3 }
        )}
      </g>
    </g>

    <!-- Desk, Under-Desk PC Tower, Monitor, Lamp & Mug -->
    <g>
      <!-- Warm Lamp Glow Cone (rendered behind monitor edge & over desk) -->
      <polygon points="582,136 612,136 644,216 544,216" fill="url(#lamp-cone-${theme.name})"/>

      <!-- Under-Desk PC Tower -->
      <rect x="594" y="232" width="38" height="54" fill="${r.bezel}" stroke="${theme.lineStrong}" stroke-width="1" shape-rendering="crispEdges"/>
      <rect x="598" y="238" width="30" height="4" fill="${theme.bg}" shape-rendering="crispEdges"/>
      <rect x="598" y="246" width="30" height="4" fill="${theme.bg}" shape-rendering="crispEdges"/>
      <rect x="598" y="254" width="30" height="4" fill="${theme.bg}" shape-rendering="crispEdges"/>
      <rect x="622" y="266" width="4" height="4" fill="${theme.blue}" class="led-pulse" shape-rendering="crispEdges"/>
      <rect x="598" y="274" width="28" height="3" fill="${theme.blue}" opacity="0.45" shape-rendering="crispEdges"/>

      <!-- Desk Body & Legs -->
      <rect x="356" y="226" width="12" height="62" fill="${r.deskBody}" shape-rendering="crispEdges"/>
      <rect x="638" y="226" width="12" height="62" fill="${r.deskBody}" shape-rendering="crispEdges"/>
      <rect x="368" y="226" width="270" height="10" fill="${r.deskBody}" shape-rendering="crispEdges"/>
      <rect x="348" y="216" width="310" height="10" fill="${r.deskTop}" shape-rendering="crispEdges"/>
      <rect x="348" y="216" width="310" height="2" fill="${r.deskEdge}" shape-rendering="crispEdges"/>

      <!-- Monitor Stand & Bezel -->
      <rect x="466" y="196" width="18" height="16" fill="${r.bezel}" shape-rendering="crispEdges"/>
      <rect x="442" y="210" width="66" height="6" fill="${r.bezelLight}" shape-rendering="crispEdges"/>
      <rect x="378" y="86" width="194" height="110" fill="${r.bezel}" stroke="${theme.lineStrong}" stroke-width="1" shape-rendering="crispEdges"/>
      <rect x="382" y="90" width="186" height="102" fill="${r.bezelLight}" shape-rendering="crispEdges"/>
      ${renderMonitorScreen(data.github.commits, theme)}
      <!-- Monitor power LED -->
      <rect x="562" y="190" width="4" height="3" fill="${theme.blue}" class="led-pulse" shape-rendering="crispEdges"/>

      <!-- Mechanical Keyboard & Mouse -->
      <rect x="418" y="211" width="94" height="5" fill="${r.bezel}" shape-rendering="crispEdges"/>
      <rect x="422" y="210" width="86" height="2" fill="${theme.blue}" opacity="0.7" shape-rendering="crispEdges"/>
      <rect x="524" y="212" width="16" height="4" fill="${r.bezel}" shape-rendering="crispEdges"/>
      <rect x="530" y="211" width="4" height="2" fill="${theme.blue}" opacity="0.75" shape-rendering="crispEdges"/>

      <!-- Coffee Mug + Animated Steam -->
      <rect x="556" y="202" width="14" height="14" fill="${r.mug}" shape-rendering="crispEdges"/>
      <rect x="566" y="202" width="4" height="14" fill="${r.mugShadow}" shape-rendering="crispEdges"/>
      <rect x="570" y="205" width="4" height="8" fill="none" stroke="${r.mugShadow}" stroke-width="2" shape-rendering="crispEdges"/>
      <path d="M560,198h2v4h-2z M562,194h2v4h-2z" fill="${r.steam}" class="steam-a" shape-rendering="crispEdges"/>
      <path d="M566,197h2v4h-2z M564,193h2v4h-2z" fill="${r.steam}" class="steam-b" shape-rendering="crispEdges"/>

      <!-- Architect Desk Lamp -->
      <rect x="614" y="211" width="24" height="5" fill="${r.lampShade}" shape-rendering="crispEdges"/>
      <path d="M626,211 L632,166 L608,128" fill="none" stroke="${r.bezelLight}" stroke-width="4" shape-rendering="crispEdges"/>
      <polygon points="582,136 614,136 610,124 592,124" fill="${r.lampShade}" shape-rendering="crispEdges"/>
      <rect x="588" y="135" width="20" height="3" fill="${r.lampGlow}" shape-rendering="crispEdges"/>
    </g>

    <!-- Right-Wall 3-Tier Bookshelf (Dynamic Languages) -->
    ${renderBookshelf(data.github.languages, theme)}

    <!-- Subtle CRT scanlines over room -->
    <rect x="0" y="0" width="${w}" height="288" fill="url(#studio-scan-${theme.name})" pointer-events="none"/>

    <!-- Bottom Terminal Status Bar -->
    <rect x="0" y="288" width="${w}" height="28" fill="${theme.bg}" shape-rendering="crispEdges"/>
    <line x1="0" y1="288" x2="${w}" y2="288" stroke="${theme.line}" stroke-width="1"/>
    <rect x="16" y="299" width="6" height="6" fill="${theme.blue}" class="led-pulse" shape-rendering="crispEdges"/>
    <text x="29" y="305.5" font-family="${FONT_MONO}" font-size="10" font-weight="600" letter-spacing="0.4" fill="${theme.text}">${escapeXml(statusLeft)}</text>
    <text x="824" y="305.5" text-anchor="end" font-family="${FONT_MONO}" font-size="10" fill="${theme.dim}">${escapeXml(statusRight)}</text>
  </g>

  <!-- Crisp Outer Border & Cybergrunge Corner Marks -->
  <rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="6" fill="none" stroke="${theme.line}" stroke-width="1"/>
  ${renderCornerTicks(w, 288, theme.lineStrong, 7)}
</svg>
`;
}
