import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import {
  computeContributionStats,
  formatCompactNumber,
  formatRelativeAge,
  parseContributionsHtml,
} from "../scripts/lib/github.js";
import {
  measurePixelText,
  renderPixelSprite,
  renderPixelText,
} from "../scripts/lib/pixel-font.js";
import { THEMES } from "../scripts/lib/themes.js";
import { classifyTimeOfDay, fetchWeather, interpretWmoCode } from "../scripts/lib/weather.js";
import { renderAboutSvg } from "../scripts/renderers/about.js";
import { renderActivitySvg } from "../scripts/renderers/activity.js";
import { renderProjectCardSvg, renderProjectsHeaderSvg } from "../scripts/renderers/projects.js";
import { renderReadme } from "../scripts/renderers/readme.js";
import { renderStackSvg } from "../scripts/renderers/stack.js";
import { renderStudioSvg } from "../scripts/renderers/studio.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const CONFIG = JSON.parse(fs.readFileSync(path.join(ROOT, "profile.config.json"), "utf8"));

const SAMPLE_DATA = {
  weather: {
    city: "Davao City",
    shortCity: "davao",
    temperatureC: 25.2,
    weatherCode: 51,
    label: "drizzle",
    condition: "drizzle",
    timeOfDay: "dusk",
    timeStr: "17:25",
    tzLabel: "PHT",
    isFallback: false,
  },
  github: {
    username: "TaNoir",
    memberSince: 2024,
    followers: 1,
    following: 1,
    publicRepos: 2,
    totalStars: 0,
    totalContributions: 200,
    activeDays: 42,
    bestStreak: 8,
    bestRange: { start: "2026-11-12", end: "2026-11-19" },
    currentStreak: 3,
    currentRange: { start: "2026-12-02", end: "2026-12-04" },
    peakDayCount: 19,
    languages: [
      { name: "TypeScript", bytes: 424673 },
      { name: "Svelte", bytes: 300919 },
      { name: "C#", bytes: 140000 },
      { name: "Rust", bytes: 81211 },
      { name: "SQL", bytes: 75000 },
      { name: "CSS", bytes: 48920 },
    ],
    commits: [
      { sha: "8f4e21a", repo: "Personal-Resume", message: "Fix <demo> & README", age: "13d ago" },
      { sha: "2c91b04", repo: "lantaw", message: "feat(web): Horizon restyle across every screen", age: "20d ago" },
    ],
    lastPush: { repo: "Personal-Resume", pushedAt: "2026-11-20T17:23:21Z", age: "13d ago" },
    days: Array.from({ length: 365 }, (_, idx) => {
      const dt = new Date(Date.UTC(2025, 11, 5 + idx));
      const iso = dt.toISOString().slice(0, 10);
      const lvl = idx % 7 === 0 ? 3 : idx % 5 === 0 ? 1 : 0;
      return { date: iso, level: lvl, count: lvl * 2 };
    }),
    repoMap: new Map([["tanoir/lantaw", { stargazers_count: 4 }]]),
  },
};

function assertGitHubSafeSvg(svg, label) {
  assert.ok(svg.startsWith("<svg "), `${label}: must start with <svg`);
  assert.ok(svg.trim().endsWith("</svg>"), `${label}: must end with </svg>`);
  assert.ok(!/<script\b/i.test(svg), `${label}: must never contain <script>`);
  assert.ok(!/<foreignObject\b/i.test(svg), `${label}: must never contain <foreignObject>`);
  assert.ok(!/<image[^>]+href="https?:/i.test(svg), `${label}: external image hrefs break in GitHub Camo`);
  assert.ok(!svg.includes("undefined"), `${label}: must not render 'undefined'`);
  assert.ok(!svg.includes("NaN"), `${label}: must not render 'NaN'`);
}

test("pixel font measures and renders crisp merged paths", () => {
  const width = measurePixelText("EVANDER", 2, 1);
  assert.equal(width, (7 * 5 + 6 * 1) * 2);
  const pathSvg = renderPixelText("AB", { x: 10, y: 20, scale: 2, fill: "#5b9bff" });
  assert.ok(pathSvg.includes('shape-rendering="crispEdges"'));
  assert.ok(pathSvg.includes('fill="#5b9bff"'));

  const spriteSvg = renderPixelSprite(["11.", ".22"], { "1": "#fff", "2": "#000" }, { x: 0, y: 0, pixelSize: 3 });
  assert.ok(spriteSvg.includes('fill="#fff"'));
  assert.ok(spriteSvg.includes('fill="#000"'));
});

test("weather WMO classification, time of day, and fallback behavior", async () => {
  assert.equal(interpretWmoCode(0).condition, "clear");
  assert.equal(interpretWmoCode(51).condition, "drizzle");
  assert.equal(interpretWmoCode(63).condition, "rain");
  assert.equal(interpretWmoCode(95).condition, "storm");

  assert.equal(classifyTimeOfDay(2), "night");
  assert.equal(classifyTimeOfDay(6), "dawn");
  assert.equal(classifyTimeOfDay(13), "day");
  assert.equal(classifyTimeOfDay(17), "dusk");

  const failingFetch = async () => {
    throw new Error("offline");
  };
  const fb = await fetchWeather(CONFIG.location, failingFetch, new Date("2026-12-04T09:00:00Z"));
  assert.equal(fb.isFallback, true);
  assert.equal(fb.shortCity, "davao");
  assert.equal(fb.timeStr, "17:00");
  assert.equal(fb.timeOfDay, "dusk");
});

test("GitHub contributions HTML parser and streak calculation", () => {
  const mockHtml = `
    <h2>200 contributions in the last year</h2>
    <table>
      <td data-date="2026-12-01" id="c-1" data-level="1"></td>
      <td data-date="2026-12-02" id="c-2" data-level="2"></td>
      <td data-date="2026-12-03" id="c-3" data-level="3"></td>
      <td data-date="2026-12-04" id="c-4" data-level="0"></td>
    </table>
    <tool-tip for="c-1">1 contribution on December 1st.</tool-tip>
    <tool-tip for="c-2">4 contributions on December 2nd.</tool-tip>
    <tool-tip for="c-3">9 contributions on December 3rd.</tool-tip>
    <tool-tip for="c-4">No contributions on December 4th.</tool-tip>
  `;
  const parsed = parseContributionsHtml(mockHtml);
  assert.equal(parsed.totalContributions, 200);
  assert.equal(parsed.days.length, 4);
  assert.equal(parsed.days[2].count, 9);

  // Streak ending yesterday (2026-12-03) stays alive when today (2026-12-04) has 0 commits so far
  const stats = computeContributionStats(parsed.days, "2026-12-04");
  assert.equal(stats.currentStreak, 3);
  assert.equal(stats.bestStreak, 3);
  assert.equal(stats.activeDays, 3);
  assert.equal(stats.peakDayCount, 9);

  assert.equal(formatCompactNumber(950), "950");
  assert.equal(formatCompactNumber(3300), "3.3K");
  assert.equal(formatRelativeAge("2026-12-01T00:00:00Z", new Date("2026-12-04T00:00:00Z")), "3d ago");
});

test("all SVG renderers output GitHub-safe XML in dark and light themes", () => {
  const fakeAvatar = "data:image/png;base64,iVBORw0KGgo=";
  for (const theme of [THEMES.dark, THEMES.light]) {
    const studio = renderStudioSvg(SAMPLE_DATA, CONFIG, theme);
    assertGitHubSafeSvg(studio, `studio-${theme.name}`);
    assert.ok(studio.includes("davao / 25.2°C / drizzle"));
    assert.ok(studio.includes("&lt;demo&gt;"), "commit messages must be XML-escaped");

    const about = renderAboutSvg(SAMPLE_DATA, CONFIG, theme, fakeAvatar);
    assertGitHubSafeSvg(about, `about-${theme.name}`);
    assert.ok(about.includes(fakeAvatar));

    const header = renderProjectsHeaderSvg(CONFIG, theme);
    assertGitHubSafeSvg(header, `projects-header-${theme.name}`);

    for (const proj of CONFIG.projects) {
      const card = renderProjectCardSvg(proj, SAMPLE_DATA.github, theme);
      assertGitHubSafeSvg(card, `project-${proj.slug}-${theme.name}`);
    }

    const activity = renderActivitySvg(SAMPLE_DATA, CONFIG, theme);
    assertGitHubSafeSvg(activity, `activity-${theme.name}`);
    assert.ok(activity.includes("Personal-Resume"));

    const stack = renderStackSvg(CONFIG, theme);
    assertGitHubSafeSvg(stack, `stack-${theme.name}`);
    assert.ok(stack.includes("Network Security"));
  }
});

test("README renderer pairs light/dark sources and clickable project links", () => {
  const md = renderReadme(SAMPLE_DATA, CONFIG);
  assert.ok(md.includes('srcset="assets/studio-light.svg"'));
  assert.ok(md.includes('src="assets/studio-dark.svg"'));
  assert.ok(md.includes("https://amorcillo.vercel.app"));
  assert.ok(md.includes("https://kadrph.vercel.app/"));
  assert.ok(md.includes("https://moppscon.runasp.net/"));
  assert.ok(md.includes("https://github.com/TaNoir/lantaw"));
});
