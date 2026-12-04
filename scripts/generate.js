import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { fetchGitHubProfileData } from "./lib/github.js";
import { loadAvatarDataUri } from "./lib/svg-utils.js";
import { THEMES } from "./lib/themes.js";
import { fetchWeather } from "./lib/weather.js";
import { renderAboutSvg } from "./renderers/about.js";
import { renderActivitySvg } from "./renderers/activity.js";
import { renderProjectCardSvg, renderProjectsHeaderSvg } from "./renderers/projects.js";
import { renderReadme } from "./renderers/readme.js";
import { renderStackSvg } from "./renderers/stack.js";
import { renderStudioSvg } from "./renderers/studio.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");

export async function generateProfile(options = {}) {
  const rootDir = options.rootDir || ROOT_DIR;
  const configPath = path.join(rootDir, "profile.config.json");
  const config = JSON.parse(fs.readFileSync(configPath, "utf8"));

  const [weather, github, avatarDataUri] = await Promise.all([
    fetchWeather(config.location),
    fetchGitHubProfileData(config),
    loadAvatarDataUri(config, rootDir),
  ]);

  const data = { weather, github };
  const assetsDir = path.join(rootDir, "assets");
  fs.mkdirSync(assetsDir, { recursive: true });

  const writtenFiles = [];
  const writeSvg = (filename, content) => {
    const fullPath = path.join(assetsDir, filename);
    fs.writeFileSync(fullPath, content, "utf8");
    writtenFiles.push(path.relative(rootDir, fullPath));
  };

  for (const theme of [THEMES.dark, THEMES.light]) {
    writeSvg(`studio-${theme.name}.svg`, renderStudioSvg(data, config, theme));
    writeSvg(`about-${theme.name}.svg`, renderAboutSvg(data, config, theme, avatarDataUri));
    writeSvg(`projects-header-${theme.name}.svg`, renderProjectsHeaderSvg(config, theme));
    for (const project of config.projects) {
      writeSvg(
        `project-${project.slug}-${theme.name}.svg`,
        renderProjectCardSvg(project, github, theme)
      );
    }
    writeSvg(`activity-${theme.name}.svg`, renderActivitySvg(data, config, theme));
    writeSvg(`stack-${theme.name}.svg`, renderStackSvg(config, theme));
  }

  const readmeContent = renderReadme(data, config);
  fs.writeFileSync(path.join(rootDir, "README.md"), readmeContent, "utf8");
  writtenFiles.push("README.md");

  return { data, writtenFiles };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const { data, writtenFiles } = await generateProfile();
  console.log(
    `Generated ${writtenFiles.length} files for @${data.github.username} ` +
      `(${data.weather.city}: ${data.weather.temperatureC}°C ${data.weather.label}, ` +
      `${data.github.totalContributions} contributions, best streak ${data.github.bestStreak}d).`
  );
}
