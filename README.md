# Labs by Carawin: lab content

Interactive NCERT labs (simulation + 3D badge), one per curriculum topic, for classes 6–12.
Each lab folder is self-contained and uploads to the portal as is.

See **[LABS.md](LABS.md)** for every lab in the repo.

## Layout

The folder tree **is** the NCERT roadmap (`curriculum/ncert-roadmap-class6-12.csv`): every class, subject,
chapter and topic in the syllabus has a folder, whether or not it has a lab yet.

```
class-NN/                         class-06 … class-12
  <subject>/                      physics, chemistry, biology, integrated-science, maths (as in the roadmap)
    [part-1/ | part-2/]           Maths, classes 7–9 only: the book comes in two parts
      chNN-<chapter-slug>/        NCERT chapter number and name
        NN-<topic-slug>/          NCERT topic number and name
          .gitkeep                ← no lab yet
          lab.json                ← or a lab: metadata the portal import reads
          simulation/             the interactive lab: index.html + css/ js/ assets/
          badge/                  the 3D badge viewer (not every lab has one yet)
        chapter.json              optional chapter-level metadata
curriculum/
  ncert-roadmap-class6-12.csv     the syllabus, same file the portal imports against
tools/
  scaffold.js                     builds the tree from the CSV and moves labs into their topic folder
  check-labs.js                   checks the tree, lab.json and self-contained rules (CI runs this)
  catalogue.js                    regenerates LABS.md (labs + coverage per class/subject)
  sync-kit.js                     reports kit drift; --write <lab> copies the kit into a lab
  serve.js                        local preview with the portal's sandbox → http://localhost:5500
  audit.html                      layout audit of many labs at once (open via serve.js)
  kit/                            shared code copied into each lab (simulation css/js, badge engine, three.js)
  legacy/                         old one-off generators, kept for reference
docs/
  LAB-AUTHORING.md                how to build a lab: layout, lab.json, sandbox rules, kit, badge, testing
```

Example: Ohm's law, class 10 science → `class-10/physics/ch11-electricity/04-ohms-law/`.

## Everyday commands

```bash
node tools/serve.js              # preview at http://localhost:5500
node tools/check-labs.js         # must pass before pushing
node tools/catalogue.js          # after adding or renaming a lab
node tools/scaffold.js           # after the roadmap CSV changes
node tools/sync-kit.js           # see which labs differ from the kit
```

No `npm install` is needed: the tools use Node's standard library only (Node 18+).

## Adding a lab

1. Find the topic's folder (it already exists). Delete its `.gitkeep`.
2. Copy a similar lab's files in and edit `lab.json`: `class`, `subject`, `curriculum.chapterNo` and
   `curriculum.topicNo` must match that row of the roadmap CSV (add `curriculum.part` for Maths, classes 7–9).
   The slug ends in `-cNN`, e.g. `ohm-s-law-c10`.
3. Build the simulation and badge (see [docs/LAB-AUTHORING.md](docs/LAB-AUTHORING.md)).
4. Run `node tools/check-labs.js` and `node tools/catalogue.js`, preview it, then commit.

## Known gaps

- **Class 7 and 8 labs** (16) have no badge yet. Their `lab.json` was added when this repo was set up, and
  `activities` is empty.
- **Kit drift:** no live lab's `badge-engine.js` matches `tools/kit` (6 versions in use). `node tools/sync-kit.js`
  lists them. Sync a lab only after previewing it.
- **reflex-action-and-reflex-arc** (class 10 biology) loads three.js from cdnjs, which breaks the
  self-contained rule. It's listed in `KNOWN_EXTERNAL` in `tools/check-labs.js` until the file is bundled.

## Where this came from

Copied on 15 Dec 2026 from `carawin-technologies-hq/labs-content` (commit `60957db`), and laid out on the
NCERT roadmap from `carawin-technologies-hq/labs` (`data/curriculum/ncert-roadmap-class6-12.csv`).
Lab files were copied byte-for-byte except:
- `lab.json`: BOM removed (spherical mirrors), garbled `â€“` fixed to `–`, files re-indented.
- 4 class 12 physics labs (ch09 TIR, ch10 diffraction, ch11 photoelectric, ch12 atomic spectra) loaded
  `../../shared/lab-ui.js` from the chapter folder. The file is now copied into each lab's `simulation/js/`, and
  `index.html` points to `js/lab-ui.js`.
- Class 7/8 labs: `index.html` and `js/` moved into `simulation/`, and a `lab.json` added.

Lab `slug` values were not changed, so the portal's existing labs still match.
