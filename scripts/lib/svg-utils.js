import fs from "node:fs";
import path from "node:path";

export const FONT_MONO =
  "ui-monospace, 'SFMono-Regular', 'Cascadia Code', 'JetBrains Mono', Consolas, 'Liberation Mono', monospace";
export const FONT_SANS =
  "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";

export function escapeXml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function truncate(str, maxLen) {
  const s = String(str ?? "").trim();
  if (s.length <= maxLen) return s;
  return `${s.slice(0, Math.max(1, maxLen - 1)).trimEnd()}…`;
}

export function renderScanlinesPattern(id, opacity) {
  return `<pattern id="${id}" width="4" height="3" patternUnits="userSpaceOnUse">
      <rect width="4" height="1" fill="#000000" fill-opacity="${opacity}"/>
    </pattern>`;
}

export function renderCornerTicks(w, h, color, inset = 10) {
  const len = 5;
  const x1 = inset;
  const y1 = inset;
  const x2 = w - inset;
  const y2 = h - inset;
  return `<g stroke="${color}" stroke-width="1" opacity="0.65" shape-rendering="crispEdges">
    <path d="M${x1},${y1 + len} V${y1} H${x1 + len} M${x2 - len},${y1} H${x2} V${y1 + len} M${x1},${y2 - len} V${y2} H${x1 + len} M${x2 - len},${y2} H${x2} V${y2 - len}" fill="none"/>
  </g>`;
}

/**
 * Loads the Doberman avatar from local fallback or sourceUrl and embeds as a base64 data URI.
 * GitHub Camo strips external <image href="https://..."> inside SVGs, so base64 embedding is essential.
 */
export async function loadAvatarDataUri(config, rootDir, fetchImpl = fetch) {
  const fallbackPath = path.resolve(rootDir, config.avatar.localFallback);

  if (fs.existsSync(fallbackPath)) {
    const buf = fs.readFileSync(fallbackPath);
    if (buf.length > 0) {
      return `data:image/png;base64,${buf.toString("base64")}`;
    }
  }

  try {
    const res = await fetchImpl(config.avatar.sourceUrl, {
      headers: { "User-Agent": "TaNoir-Profile-Generator/1.0" },
    });
    if (res.ok) {
      const arrayBuf = await res.arrayBuffer();
      const buf = Buffer.from(arrayBuf);
      if (buf.length > 0) {
        return `data:image/png;base64,${buf.toString("base64")}`;
      }
    }
  } catch {
    // Graceful fallback handled by renderer
  }

  return null;
}
