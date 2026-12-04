import { renderPixelText } from "../lib/pixel-font.js";
import { escapeXml, FONT_MONO, renderCornerTicks } from "../lib/svg-utils.js";

export function renderStackSvg(config, theme) {
  const w = 840;
  const h = 154;

  // Left: 3 categorized rows of cybergrunge bordered pills
  const rowsXml = config.stack.groups
    .map((group, rowIdx) => {
      const y = 55 + rowIdx * 31;
      let cursorX = 104;
      const pills = group.items
        .map((item) => {
          const pillW = Math.round(item.length * 5.9 + 14);
          if (cursorX + pillW > 564) return "";
          const x = cursorX;
          cursorX += pillW + 6;
          return `<rect x="${x}" y="${y}" width="${pillW}" height="21" rx="2" fill="${theme.panel}" stroke="${theme.line}" stroke-width="1"/>
          <text x="${x + pillW / 2}" y="${y + 13.5}" text-anchor="middle" font-family="${FONT_MONO}" font-size="9.5" fill="${theme.text}">${escapeXml(item)}</text>`;
        })
        .filter(Boolean)
        .join("\n      ");

      return `<text x="24" y="${y + 14}" font-family="${FONT_MONO}" font-size="9" font-weight="600" letter-spacing="0.7" fill="${theme.dim}">${escapeXml(group.label)}</text>
      ${pills}`;
    })
    .join("\n    ");

  // Right: 3 Certiport IT Specialist badges
  const certsXml = config.certificates
    .slice(0, 3)
    .map((cert, idx) => {
      const y = 55 + idx * 31;
      return `<g>
        <rect x="594" y="${y}" width="222" height="22" rx="2" fill="${theme.panel}" stroke="${theme.line}" stroke-width="1"/>
        <rect x="602" y="${y + 8}" width="6" height="6" fill="${theme.blue}" shape-rendering="crispEdges"/>
        <text x="615" y="${y + 14}" font-family="${FONT_MONO}" font-size="10" font-weight="600" fill="${theme.text}">${escapeXml(cert.name)}</text>
        <text x="808" y="${y + 14}" text-anchor="end" font-family="${FONT_MONO}" font-size="9" fill="${theme.dim}">${escapeXml(cert.date)}</text>
      </g>`;
    })
    .join("\n    ");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="Tech Stack and Certiport IT Specialist Certificates">
  <rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="6" fill="${theme.bg}" stroke="${theme.line}" stroke-width="1"/>

  <!-- Top Header Strip -->
  <path d="M1,6 Q1,1 6,1 H${w - 6} Q${w - 1},1 ${w - 1},6 V38 H1 Z" fill="${theme.panel}"/>
  <line x1="1" y1="38" x2="${w - 1}" y2="38" stroke="${theme.line}" stroke-width="1"/>

  ${renderPixelText(">", { x: 22, y: 13, scale: 2, fill: theme.blue })}
  ${renderPixelText("STACK & CERTS", { x: 38, y: 13, scale: 2, letterSpacing: 1, fill: theme.text })}
  <text x="818" y="23" text-anchor="end" font-family="${FONT_MONO}" font-size="9.5" fill="${theme.dim}">${config.stack.totalCount} TECHNOLOGIES  ·  ${config.certificates.length} CERTIPORT IT SPECIALIST</text>

  <!-- Left Stack Groups -->
  ${rowsXml}

  <!-- Vertical Divider -->
  <line x1="578" y1="50" x2="578" y2="${h - 14}" stroke="${theme.line}" stroke-width="1"/>

  <!-- Right Certificates -->
  ${certsXml}

  ${renderCornerTicks(w, h, theme.lineStrong, 7)}
</svg>
`;
}
