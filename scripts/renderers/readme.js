/**
 * Builds README.md using GitHub-safe <picture> light/dark theme switching
 * and individually clickable project cards.
 */

function pictureTag(name, alt, width = "100%") {
  return `<picture><source media="(prefers-color-scheme: light)" srcset="assets/${name}-light.svg"><img src="assets/${name}-dark.svg" width="${width}" alt="${alt}"></picture>`;
}

export function renderReadme(data, config) {
  const { weather } = data;
  const projectRows = [];
  for (let i = 0; i < config.projects.length; i += 2) {
    const pair = config.projects.slice(i, i + 2);
    const links = pair
      .map(
        (p) =>
          `<a href="${p.url}">${pictureTag(`project-${p.slug}`, `${p.name} — ${p.description.join(" ")}`, "49%")}</a>`
      )
      .join("&nbsp;");
    projectRows.push(`<p align="center">\n  ${links}\n</p>`);
  }

  return `<p align="center">
  <a href="${config.links.portfolio}">
    ${pictureTag("studio", `${config.displayName} Pixel Studio — live ${weather.city} weather and recent commits`)}
  </a>
</p>

<p align="center">
  <sub>The window shows live weather in <b>${weather.city}</b> (${weather.temperatureC}°C · ${weather.label} · ${weather.timeStr} ${weather.tzLabel}). The monitor scrolls recent commits; the shelf holds a book for each language.</sub>
</p>

<p align="center">
  <a href="${config.links.portfolio}"><b>Portfolio</b></a> &nbsp;·&nbsp;
  <a href="${config.links.linkedin}">LinkedIn</a> &nbsp;·&nbsp;
  <a href="https://kadrph.vercel.app/">Kadr</a> &nbsp;·&nbsp;
  <a href="https://moppscon.runasp.net/">MobileOps Connect</a> &nbsp;·&nbsp;
  <a href="mailto:${config.links.email}">Email</a>
</p>

<p align="center">
  ${pictureTag("about", `About ${config.displayName} (@${config.username})`)}
</p>

<p align="center">
  ${pictureTag("projects-header", "Featured Projects")}
</p>

${projectRows.join("\n\n")}

<p align="center">
  ${pictureTag("activity", `GitHub Activity Heatmap and Streaks for @${config.username}`)}
</p>

<p align="center">
  <a href="${config.links.portfolio}#stack">
    ${pictureTag("stack", "Tech Stack and Certiport IT Specialist Certificates")}
  </a>
</p>

<p align="center">
  <sub>Auto-updated every 3 hours via GitHub Actions · Styled after <a href="${config.links.portfolio}">${config.links.portfolioDisplay}</a></sub>
</p>
`;
}
