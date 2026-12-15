/** Shared helpers for the repo scripts (scaffold, check-labs, catalogue, sync-kit). */
const fs = require("node:fs");
const path = require("node:path");
const readCsv = require("./csv");

const ROOT = path.resolve(__dirname, "..");
const KIT = path.join(__dirname, "kit");
const ROADMAP = path.join(ROOT, "curriculum", "ncert-roadmap-class6-12.csv");

const pad = (n) => String(n).padStart(2, "0");

/** Folder slug for a name, e.g. "Ohm's law" → "ohms-law". */
const slug = (s) =>
  s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .replace(/&/g, " and ").replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/**
 * Every topic in the NCERT roadmap with the folder it lives in:
 *   class-NN/<subject>/[part-N/]chNN-<chapter>/NN-<topic>
 * The part level exists only where the roadmap has a Part (Maths, classes 7–9: separate Part 1 / Part 2 books).
 */
function roadmap() {
  return readCsv(ROADMAP).map((r) => {
    const t = {
      class: +r.Class,
      subject: r.Subject,
      book: r.Book,
      part: r.Part,
      chapterNo: +r["Chapter No"],
      chapter: r.Chapter,
      topicNo: +r["Topic No"],
      topic: r.Topic,
    };
    t.dir = path.join(
      `class-${pad(t.class)}`,
      slug(t.subject),
      ...(t.part ? [slug(t.part)] : []),
      `ch${pad(t.chapterNo)}-${slug(t.chapter)}`,
      `${pad(t.topicNo)}-${slug(t.topic)}`,
    );
    return t;
  });
}

/** The roadmap topic a lab.json belongs to (matched on class, subject, chapter no, topic no, and part if given). */
function topicFor(meta, topics = roadmap()) {
  const c = meta.curriculum || {};
  const hits = topics.filter((t) =>
    t.class === meta.class && t.subject.toLowerCase() === String(meta.subject).toLowerCase() &&
    t.chapterNo === c.chapterNo && t.topicNo === c.topicNo && (!c.part || t.part === c.part));
  return hits.length === 1 ? hits[0] : null;
}

/** Every folder under class-* that holds a lab.json, as absolute paths. */
function findLabs(dir = ROOT, out = []) {
  for (const d of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!d.isDirectory() || d.name.startsWith(".")) continue;
    if (dir === ROOT && !d.name.startsWith("class-")) continue;
    const p = path.join(dir, d.name);
    if (fs.existsSync(path.join(p, "lab.json"))) out.push(p);
    else findLabs(p, out);
  }
  return out.sort();
}

function readLab(lab) {
  return JSON.parse(fs.readFileSync(path.join(lab, "lab.json"), "utf8"));
}

/** Kit files copied into each lab: [kit path, path inside the lab]. */
const KIT_FILES = {
  simulation: [
    ["simulation/css/style.css", "simulation/css/style.css"],
    ["simulation/js/common.js", "simulation/js/common.js"],
    ["simulation/js/main.js", "simulation/js/main.js"],
  ],
  badge: [
    ["badge/js/three.min.js", "badge/js/three.min.js"],
    ["badge/js/three.LICENSE.txt", "badge/js/three.LICENSE.txt"],
    ["badge/js/badge-engine.js", "badge/js/badge-engine.js"],
  ],
};

module.exports = { ROOT, KIT, ROADMAP, pad, slug, roadmap, topicFor, findLabs, readLab, KIT_FILES };
