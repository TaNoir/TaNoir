/**
 * Self-contained 5x7 pixel bitmap font & pixel-art sprite compiler for SVG.
 * GitHub's Camo proxy blocks external @font-face requests inside <img> SVGs,
 * so compiling display headings and pixel icons to native crisp-edge SVG <path>
 * guarantees razor-sharp rendering identically across every browser and OS.
 */

const GLYPHS = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01111", "10000", "10000", "10000", "10000", "10000", "01111"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01111", "10000", "10000", "10111", "10001", "10001", "01110"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "10010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "01010", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10011", "10101", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["01110", "10000", "11110", "10001", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  ".": ["000", "000", "000", "000", "000", "010", "010"],
  ",": ["000", "000", "000", "000", "000", "010", "100"],
  ":": ["000", "010", "010", "000", "010", "010", "000"],
  "-": ["0000", "0000", "0000", "1111", "0000", "0000", "0000"],
  "_": ["00000", "00000", "00000", "00000", "00000", "00000", "11111"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
  ">": ["1000", "0100", "0010", "0001", "0010", "0100", "1000"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
  "#": ["01010", "01010", "11111", "01010", "11111", "01010", "01010"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
  "!": ["010", "010", "010", "010", "010", "000", "010"],
  "@": ["01110", "10001", "10111", "10101", "10110", "10000", "01110"],
  "·": ["000", "000", "000", "010", "000", "000", "000"],
  " ": ["000", "000", "000", "000", "000", "000", "000"],
};

export function measurePixelText(text, scale = 2, letterSpacing = 1) {
  const chars = String(text ?? "").toUpperCase().split("");
  let cols = 0;
  chars.forEach((ch, idx) => {
    const glyph = GLYPHS[ch] || GLYPHS[" "];
    cols += glyph[0].length;
    if (idx < chars.length - 1) cols += letterSpacing;
  });
  return cols * scale;
}

export function renderPixelText(text, options = {}) {
  const {
    x = 0,
    y = 0,
    scale = 2,
    fill = "#ededee",
    letterSpacing = 1,
    align = "left",
    opacity = null,
  } = options;

  const totalWidth = measurePixelText(text, scale, letterSpacing);
  let cursorX = x;
  if (align === "center") cursorX = x - totalWidth / 2;
  if (align === "right") cursorX = x - totalWidth;

  const segments = [];
  const chars = String(text ?? "").toUpperCase().split("");

  for (const ch of chars) {
    const glyph = GLYPHS[ch] || GLYPHS[" "];
    const widthCols = glyph[0].length;

    for (let row = 0; row < glyph.length; row += 1) {
      const line = glyph[row];
      let col = 0;
      while (col < line.length) {
        if (line[col] === "1") {
          const start = col;
          while (col < line.length && line[col] === "1") col += 1;
          const runW = (col - start) * scale;
          const rx = Math.round((cursorX + start * scale) * 10) / 10;
          const ry = Math.round((y + row * scale) * 10) / 10;
          segments.push(`M${rx},${ry}h${runW}v${scale}h-${runW}z`);
        } else {
          col += 1;
        }
      }
    }

    cursorX += (widthCols + letterSpacing) * scale;
  }

  if (segments.length === 0) return "";
  const opAttr = opacity !== null ? ` opacity="${opacity}"` : "";
  return `<path d="${segments.join("")}" fill="${fill}"${opAttr} shape-rendering="crispEdges"/>`;
}

/**
 * Compiles an ASCII pixel-art matrix into optimized per-color <path> elements.
 * '.' or ' ' are transparent.
 */
export function renderPixelSprite(rows, palette, options = {}) {
  const { x = 0, y = 0, pixelSize = 3, opacity = null } = options;
  const buckets = new Map();

  for (let r = 0; r < rows.length; r += 1) {
    const row = rows[r];
    let c = 0;
    while (c < row.length) {
      const ch = row[c];
      if (ch === "." || ch === " " || !palette[ch]) {
        c += 1;
        continue;
      }
      const start = c;
      while (c < row.length && row[c] === ch) c += 1;
      const runW = (c - start) * pixelSize;
      const rx = x + start * pixelSize;
      const ry = y + r * pixelSize;
      if (!buckets.has(ch)) buckets.set(ch, []);
      buckets.get(ch).push(`M${rx},${ry}h${runW}v${pixelSize}h-${runW}z`);
    }
  }

  const opAttr = opacity !== null ? ` opacity="${opacity}"` : "";
  const paths = [];
  for (const [ch, segs] of buckets.entries()) {
    paths.push(
      `<path d="${segs.join("")}" fill="${palette[ch]}"${opAttr} shape-rendering="crispEdges"/>`
    );
  }
  return paths.join("\n    ");
}
