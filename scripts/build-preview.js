import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const config = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, "profile.config.json"), "utf8"));

function renderColumn(mode) {
  const isDark = mode === "dark";
  const bg = isDark ? "#0d1117" : "#ffffff";
  const border = isDark ? "#30363d" : "#d0d7de";
  const fg = isDark ? "#e6edf3" : "#1f2328";
  const muted = isDark ? "#8b949e" : "#656d76";
  const link = isDark ? "#58a6ff" : "#0969da";

  const cards = config.projects
    .map(
      (p) =>
        `<a href="${p.url}" target="_blank" rel="noreferrer" style="display:block;width:49%"><img src="../assets/project-${p.slug}-${mode}.svg" style="width:100%;display:block" alt="${p.name}"/></a>`
    )
    .join("");

  return `<section style="background:${bg};color:${fg};border:1px solid ${border};border-radius:8px;padding:24px;max-width:896px;width:100%;box-sizing:border-box;">
    <div style="font-family:ui-monospace,monospace;font-size:12px;color:${muted};margin-bottom:14px;display:flex;justify-content:space-between;">
      <span>TaNoir / README.md</span>
      <span style="text-transform:uppercase;letter-spacing:.08em;">GitHub ${mode} mode preview</span>
    </div>
    <img src="../assets/studio-${mode}.svg" style="width:100%;display:block;margin-bottom:8px" alt="Studio"/>
    <p style="text-align:center;font-size:12px;color:${muted};margin:4px 0 12px;font-family:-apple-system,sans-serif;">
      The window shows live weather in <strong>Davao City</strong>. The monitor scrolls recent commits; the shelf holds a book for each language.
    </p>
    <p style="text-align:center;font-size:13px;margin:0 0 16px;font-family:-apple-system,sans-serif;">
      <a href="${config.links.portfolio}" style="color:${link};text-decoration:none;font-weight:600">Portfolio</a> ·
      <a href="${config.links.linkedin}" style="color:${link};text-decoration:none">LinkedIn</a> ·
      <a href="https://kadrph.vercel.app/" style="color:${link};text-decoration:none">Kadr</a> ·
      <a href="https://moppscon.runasp.net/" style="color:${link};text-decoration:none">MobileOps Connect</a> ·
      <a href="mailto:${config.links.email}" style="color:${link};text-decoration:none">Email</a>
    </p>
    <img src="../assets/about-${mode}.svg" style="width:100%;display:block;margin-bottom:14px" alt="About"/>
    <img src="../assets/projects-header-${mode}.svg" style="width:100%;display:block;margin-bottom:10px" alt="Projects Header"/>
    <div style="display:flex;flex-wrap:wrap;justify-content:space-between;row-gap:10px;margin-bottom:14px">
      ${cards}
    </div>
    <img src="../assets/activity-${mode}.svg" style="width:100%;display:block;margin-bottom:14px" alt="Activity"/>
    <img src="../assets/stack-${mode}.svg" style="width:100%;display:block" alt="Stack"/>
  </section>`;
}

const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8"/>
  <title>TaNoir GitHub Profile Preview</title>
  <style>
    body { margin:0; padding:32px 20px; background:#050608; display:flex; flex-direction:column; align-items:center; gap:36px; }
  </style>
</head>
<body>
  ${renderColumn("dark")}
  ${renderColumn("light")}
</body>
</html>
`;

const previewDir = path.join(ROOT_DIR, "preview");
fs.mkdirSync(previewDir, { recursive: true });
fs.writeFileSync(path.join(previewDir, "index.html"), html, "utf8");
console.log("Wrote preview/index.html");
