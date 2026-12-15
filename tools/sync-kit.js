/**
 * The shared kit (tools/kit) is copied into each lab so every lab folder stays self-contained for upload.
 *
 *   node tools/sync-kit.js                    report: which labs' copies differ from the kit (changes nothing)
 *   node tools/sync-kit.js --write <lab>...   copy the kit into the named lab folders only
 *
 * Why not sync everything at once: when this repo was set up (Dec 2026) no live lab's badge-engine.js
 * matched the kit (6 versions in use), and several labs' simulation/js/main.js is the lab's own code, not
 * the kit's. A blind sync would overwrite them. Sync a lab only after previewing it with the kit's files
 * (node tools/serve.js), and only the parts it really uses from the kit.
 *
 * --write copies:
 *   badge/js/{three.min.js,three.LICENSE.txt,badge-engine.js}   when the lab has a badge/ folder
 *   simulation/{css/style.css,js/common.js,js/main.js}          only when simulation/index.html loads js/common.js
 *   badge/index.html (regenerated)                               when badge/js/badge.js calls BADGE.create
 */
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { ROOT, KIT, findLabs, readLab, KIT_FILES } = require("./lib");

const hash = (f) => crypto.createHash("md5").update(fs.readFileSync(f)).digest("hex");
const escape = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function badgePage(meta) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Badge: ${escape(meta.title)}</title>
  <style>
    html, body { margin: 0; height: 100%; overflow: hidden; background: radial-gradient(circle at 50% 40%, #ffffff 0%, #eef2f8 75%); }
    canvas { display: block; width: 100%; height: 100%; touch-action: none; cursor: grab; }
    canvas:active { cursor: grabbing; }
  </style>
</head>
<body>
  <canvas id="c" aria-label="3D badge: ${escape(meta.badge.name)}. Drag to rotate."></canvas>
  <script src="js/three.min.js"></script>
  <script src="js/badge-engine.js"></script>
  <script src="js/badge.js"></script>
</body>
</html>
`;
}

function usesSimKit(lab) {
  const page = path.join(lab, "simulation", "index.html");
  return fs.existsSync(page) && /src=["']js\/common\.js["']/.test(fs.readFileSync(page, "utf8"));
}

/** [kit file, lab file] pairs that apply to this lab. */
function pairs(lab) {
  const out = [];
  if (fs.existsSync(path.join(lab, "badge"))) out.push(...KIT_FILES.badge);
  if (usesSimKit(lab)) out.push(...KIT_FILES.simulation);
  return out.map(([k, l]) => [path.join(KIT, k), path.join(lab, l)]);
}

const args = process.argv.slice(2);
if (args[0] === "--write") {
  const targets = args.slice(1).map((p) => path.resolve(p));
  if (!targets.length) throw new Error("name the lab folder(s) to sync, e.g. --write class-12/physics/ch12-atoms/02-atomic-spectra");
  for (const lab of targets) {
    if (!fs.existsSync(path.join(lab, "lab.json"))) throw new Error(`not a lab folder: ${lab}`);
    for (const [from, to] of pairs(lab)) {
      fs.mkdirSync(path.dirname(to), { recursive: true });
      fs.copyFileSync(from, to);
    }
    const badgeJs = path.join(lab, "badge/js/badge.js");
    if (fs.existsSync(badgeJs) && fs.readFileSync(badgeJs, "utf8").includes("BADGE.create")) {
      fs.writeFileSync(path.join(lab, "badge/index.html"), badgePage(readLab(lab)));
    }
    console.log("synced", path.relative(ROOT, lab));
  }
} else {
  let drift = 0;
  for (const lab of findLabs()) {
    const diff = pairs(lab).filter(([k, l]) => !fs.existsSync(l) || hash(k) !== hash(l)).map(([, l]) => path.relative(lab, l));
    if (diff.length) {
      drift++;
      console.log(`${path.relative(ROOT, lab)}\n    differs from kit: ${diff.join(", ")}`);
    }
  }
  console.log(`\n${drift} lab(s) differ from the kit. Nothing was changed.`);
}
