/**
 * Checks that every lab follows the repo layout and the portal's self-contained rules.
 *
 *   node tools/check-labs.js        exits 1 if any lab has an error
 *
 * Errors:
 *   - lab.json missing, not valid JSON, starts with a BOM, or lacks a required field
 *   - lab.json doesn't match a topic in curriculum/ncert-roadmap-class6-12.csv, or the lab isn't in that topic's folder
 *   - a folder under class-* that isn't part of the roadmap tree (run node tools/scaffold.js)
 *   - duplicate slug, or two labs for the same curriculum topic
 *   - simulation (or badge, when lab.json names one) entry file missing
 *   - an HTML/CSS reference that points outside the lab folder, or to another site
 *   - a folder name with spaces or capitals, or a file name with spaces
 * Warnings (printed, do not fail): lab has no badge; lab is in KNOWN_EXTERNAL.
 */
const fs = require("node:fs");
const path = require("node:path");
const { ROOT, findLabs, roadmap, topicFor } = require("./lib");
const topics = roadmap();

// Labs that were live before this check existed and still load a script from a CDN.
// Fix the lab (bundle the file into its folder), then remove it from this list.
const KNOWN_EXTERNAL = new Set([
  "class-10/biology/ch06-control-and-coordination/02-reflex-action-and-reflex-arc",
]);

const errors = [];
const warnings = [];
const err = (lab, msg) => errors.push(`${path.relative(ROOT, lab)}: ${msg}`);

// Every folder under class-* must be part of the roadmap tree (class / subject / [part] / chapter / topic);
// a topic folder holds either a lab or just .gitkeep.
const tree = new Set(topics.flatMap((t) => {
  const parts = t.dir.split(path.sep);
  return parts.map((_, i) => parts.slice(0, i + 1).join(path.sep));
}));
const topicDirs = new Set(topics.map((t) => t.dir));
function walkTree(dir) {
  for (const d of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!d.isDirectory() || d.name.startsWith(".")) continue;
    const p = path.join(dir, d.name);
    const rel = path.relative(ROOT, p);
    if (!tree.has(rel)) {
      err(p, "folder is not in the roadmap tree (see node tools/scaffold.js)");
      continue;
    }
    if (topicDirs.has(rel)) {
      if (!fs.existsSync(path.join(p, "lab.json"))) {
        const extra = fs.readdirSync(p).filter((n) => n !== ".gitkeep" && n !== ".DS_Store");
        if (extra.length) err(p, `topic folder has files but no lab.json: ${extra.join(", ")}`);
      }
      continue;
    }
    walkTree(p);
  }
}
for (const d of fs.readdirSync(ROOT, { withFileTypes: true })) {
  if (d.isDirectory() && d.name.startsWith("class-")) walkTree(path.join(ROOT, d.name));
}
for (const t of topics) if (!fs.existsSync(path.join(ROOT, t.dir))) errors.push(`${t.dir}: roadmap topic has no folder (run node tools/scaffold.js)`);

const slugs = new Map();
const usedTopics = new Map();

function files(dir, out = []) {
  for (const d of fs.readdirSync(dir, { withFileTypes: true })) {
    if (d.name === ".DS_Store") continue;
    const p = path.join(dir, d.name);
    out.push(p);
    if (d.isDirectory()) files(p, out);
  }
  return out;
}

for (const lab of findLabs()) {
  const raw = fs.readFileSync(path.join(lab, "lab.json"), "utf8");
  if (raw.charCodeAt(0) === 0xfeff) err(lab, "lab.json starts with a BOM");
  let meta;
  try {
    meta = JSON.parse(raw.replace(/^﻿/, ""));
  } catch (e) {
    err(lab, `lab.json is not valid JSON: ${e.message}`);
    continue;
  }

  const c = meta.curriculum || {};
  const missing = ["slug", "title", "subject", "class", "simulation"].filter((k) => meta[k] == null)
    .concat(["book", "chapterNo", "chapter", "topicNo", "topic"].filter((k) => c[k] == null).map((k) => `curriculum.${k}`));
  if (missing.length) {
    err(lab, `lab.json missing ${missing.join(", ")}`);
    continue;
  }

  const topic = topicFor(meta, topics);
  if (!topic) err(lab, `no roadmap topic for class ${meta.class} ${meta.subject}, chapter ${c.chapterNo}, topic ${c.topicNo}`);
  else if (path.relative(ROOT, lab) !== topic.dir) err(lab, `should be at ${topic.dir}`);

  if (slugs.has(meta.slug)) err(lab, `slug "${meta.slug}" also used by ${slugs.get(meta.slug)}`);
  slugs.set(meta.slug, path.relative(ROOT, lab));
  const key = `${meta.class}/${meta.subject}/${c.chapterNo}/${c.topicNo}`;
  if (usedTopics.has(key)) err(lab, `same curriculum topic as ${usedTopics.get(key)}`);
  usedTopics.set(key, path.relative(ROOT, lab));

  const sim = path.join(lab, meta.simulation.folder || "simulation", meta.simulation.entry || "index.html");
  if (!fs.existsSync(sim)) err(lab, `simulation entry missing: ${path.relative(lab, sim)}`);
  if (meta.badge) {
    const badge = path.join(lab, meta.badge.viewerFolder || "badge", meta.badge.entry || "index.html");
    if (!fs.existsSync(badge)) err(lab, `badge entry missing: ${path.relative(lab, badge)}`);
  } else {
    warnings.push(`${path.relative(ROOT, lab)}: no badge`);
  }

  for (const f of files(lab)) {
    const rel = path.relative(lab, f);
    const isDir = fs.statSync(f).isDirectory();
    if (/ /.test(path.basename(f)) || (isDir && /[A-Z]/.test(path.basename(f)))) err(lab, `name has spaces${isDir ? " or capitals" : ""}: ${rel}`);
    if (!/\.(html|css)$/.test(f)) continue;
    // Links students click (<a href>) may go anywhere; everything the page loads must be inside the lab.
    const text = fs.readFileSync(f, "utf8").replace(/<a\b[^>]*>/gi, "");
    const refs = [...text.matchAll(/(?:src|href)\s*=\s*["']([^"'#]+)["']|url\(\s*["']?([^"')]+)["']?\s*\)/g)]
      .map((m) => (m[1] || m[2]).trim())
      .filter((u) => u && !u.startsWith("data:") && !u.startsWith("blob:") && !u.startsWith("#") && !u.startsWith("mailto:"));
    for (const u of refs) {
      if (/^(https?:)?\/\//.test(u)) {
        if (KNOWN_EXTERNAL.has(path.relative(ROOT, lab))) warnings.push(`${path.relative(ROOT, lab)}: known issue, ${rel} loads ${u}`);
        else err(lab, `${rel} loads from another site: ${u}`);
        continue;
      }
      const target = path.resolve(path.dirname(f), u.split("?")[0]);
      if (!target.startsWith(lab + path.sep)) err(lab, `${rel} points outside the lab: ${u}`);
      else if (!fs.existsSync(target)) err(lab, `${rel} points to a missing file: ${u}`);
    }
  }
}

for (const w of warnings) console.log(`warn  ${w}`);
for (const e of errors) console.log(`ERROR ${e}`);
console.log(`\n${slugs.size} labs checked, ${errors.length} error(s), ${warnings.length} warning(s)`);
process.exit(errors.length ? 1 : 0);
