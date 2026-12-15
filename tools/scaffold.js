/**
 * Builds the folder tree from the NCERT roadmap (curriculum/ncert-roadmap-class6-12.csv).
 *
 *   node tools/scaffold.js            create missing topic folders, move labs to their roadmap folder
 *   node tools/scaffold.js --dry-run  print what would change
 *
 * - Every roadmap topic gets a folder. A topic with no lab yet holds only a .gitkeep.
 * - A lab whose folder doesn't match its roadmap topic (by class, subject, chapter no, topic no) is moved there.
 *   Its chapter's chapter.json moves with it.
 * - .gitkeep is removed from topic folders that now hold a lab, and empty leftover folders are deleted.
 * Run it after updating the roadmap CSV. It never deletes a lab.
 */
const fs = require("node:fs");
const path = require("node:path");
const { ROOT, roadmap, topicFor, findLabs, readLab } = require("./lib");

const dry = process.argv.includes("--dry-run");
const topics = roadmap();
const log = (...a) => console.log(...a);

// 1. Move labs to their roadmap folder.
let moved = 0;
for (const lab of findLabs()) {
  const meta = readLab(lab);
  const t = topicFor(meta, topics);
  const rel = path.relative(ROOT, lab);
  if (!t) {
    log(`SKIP  ${rel}: no roadmap topic for class ${meta.class} ${meta.subject} ch ${meta.curriculum?.chapterNo} topic ${meta.curriculum?.topicNo}`);
    continue;
  }
  if (rel === t.dir) continue;
  const to = path.join(ROOT, t.dir);
  if (fs.existsSync(path.join(to, "lab.json"))) throw new Error(`${t.dir} already has a lab (moving ${rel})`);
  log(`move  ${rel}\n   -> ${t.dir}`);
  moved++;
  if (dry) continue;
  fs.mkdirSync(path.dirname(to), { recursive: true });
  if (fs.existsSync(to)) fs.rmSync(path.join(to, ".gitkeep"), { force: true }), fs.rmdirSync(to);
  fs.renameSync(lab, to);
  const oldChapterJson = path.join(path.dirname(lab), "chapter.json");
  const newChapterJson = path.join(path.dirname(to), "chapter.json");
  if (fs.existsSync(oldChapterJson) && oldChapterJson !== newChapterJson) fs.renameSync(oldChapterJson, newChapterJson);
}

// 2. Create every topic folder; .gitkeep where there is no lab.
let created = 0;
for (const t of topics) {
  const dir = path.join(ROOT, t.dir);
  const hasLab = fs.existsSync(path.join(dir, "lab.json"));
  const keep = path.join(dir, ".gitkeep");
  if (hasLab) {
    if (fs.existsSync(keep) && !dry) fs.rmSync(keep);
    continue;
  }
  if (!fs.existsSync(keep)) {
    created++;
    if (!dry) {
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(keep, "");
    }
  }
}

// 3. Remove folders left empty by moves (only ones with nothing but .DS_Store / .gitkeep inside).
const wanted = new Set(topics.flatMap((t) => {
  const parts = t.dir.split(path.sep);
  return parts.map((_, i) => parts.slice(0, i + 1).join(path.sep));
}));
function prune(dir) {
  for (const d of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!d.isDirectory() || d.name.startsWith(".")) continue;
    const p = path.join(dir, d.name);
    if (fs.existsSync(path.join(p, "lab.json"))) continue;
    prune(p);
    const left = fs.readdirSync(p).filter((n) => n !== ".DS_Store" && n !== ".gitkeep");
    if (!left.length && !wanted.has(path.relative(ROOT, p))) {
      log(`rmdir ${path.relative(ROOT, p)}`);
      if (!dry) fs.rmSync(p, { recursive: true });
    }
  }
}
for (const d of fs.readdirSync(ROOT)) if (d.startsWith("class-")) prune(path.join(ROOT, d));

log(`\n${topics.length} roadmap topics, ${moved} lab(s) ${dry ? "to move" : "moved"}, ${created} empty topic folder(s) ${dry ? "to create" : "created"}`);
