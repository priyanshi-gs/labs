const fs = require("node:fs");
const path = require("node:path");

const csvPath = process.argv[2];
if (!csvPath) {
  throw new Error('Usage: node tools/create-class9-physics.js "<path-to-topics.csv>"');
}
if (!fs.existsSync(csvPath)) throw new Error(`CSV file not found: ${csvPath}`);

const ROOT = path.resolve(__dirname, "..");
const OUTPUT = path.join(ROOT, "class-9", "physics");
const KIT = path.join(__dirname, "kit");

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        quoted = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"' && cell.length === 0) {
      quoted = true;
    } else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      if (row.some(function (value) { return value.length > 0; })) rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }
  if (cell.length || row.length) {
    row.push(cell);
    rows.push(row);
  }
  const headers = rows.shift();
  return rows.map(function (values) {
    return Object.fromEntries(headers.map(function (header, index) {
      return [header.trim(), (values[index] || "").trim()];
    }));
  });
}

const C = (key, label, min, max, step, value, unit, decimals) => ({
  key, label, min, max, step, value, unit, decimals,
});
const S = (key, label, value, options) => ({ key, label, type: "select", value, options });
const P = (group, variant, goal, formula, badgeFormula, hint, metrics, controls, activities, extra) =>
  Object.assign({ group, variant, goal, formula, badgeFormula, hint, metrics, controls, activities }, extra || {});

const MODELS = {
  "4:1": P("motion", "frame", "Compare an object's position from two reference points.", "Relative position = object position − observer position", "relative position", "Move the observer while the object stays in place.", ["Object position", "Observer position", "Relative position", "Observation"], [C("position", "Object position", 0, 100, 1, 65, "m", 0), C("observer", "Observer position", 0, 100, 1, 20, "m", 0)], ["Mark the object's position on the scale.", "Move the observer and note the relative position.", "Compare the descriptions from both reference points."]),
  "4:2": P("motion", "journey", "Compare the length of a route with the change from start to finish.", "Distance = outbound + return  ·  displacement = outbound − return", "distance vs displacement", "Adjust both parts of the journey.", ["Total distance", "Displacement", "Signed change", "Journey"], [C("outbound", "Outward journey", 0, 100, 1, 60, "m", 0), C("return", "Return journey", 0, 100, 1, 20, "m", 0)], ["Set the outward journey.", "Add a return journey and compare distance with displacement.", "Return to the starting point and observe the displacement."]),
  "4:3": P("motion", "speed", "Explore how distance and direction affect speed and velocity.", "Speed = distance / time  ·  velocity = signed displacement / time", "speed = distance / time", "Change distance, time, or direction.", ["Distance", "Time", "Speed", "Velocity"], [C("distance", "Distance travelled", 0, 200, 1, 80, "m", 0), C("time", "Elapsed time", 1, 20, 0.5, 8, "s", 1), S("direction", "Direction of travel", 1, [{ label: "Forward", value: 1 }, { label: "Backward", value: -1 }])], ["Set a distance and elapsed time.", "Change the direction and compare speed with velocity.", "Explain which reading includes direction."]),
  "4:4": P("motion", "acceleration", "Measure how quickly velocity changes over time.", "Acceleration = (final velocity − initial velocity) / time", "a = Δv / Δt", "Set the initial and final velocities.", ["Initial velocity", "Final velocity", "Elapsed time", "Acceleration"], [C("initialVelocity", "Initial velocity", -10, 10, 0.5, 0, "m/s", 1), C("finalVelocity", "Final velocity", -10, 20, 0.5, 10, "m/s", 1), C("time", "Elapsed time", 1, 10, 0.5, 5, "s", 1)], ["Choose an initial velocity.", "Change final velocity while keeping time fixed.", "Increase elapsed time and compare acceleration."]),
  "4:5": P("motion", "graphs", "Connect steady motion with distance–time and velocity–time graphs.", "Gradient of distance–time = speed  ·  area under velocity–time = displacement", "gradient = speed", "Change speed and elapsed time to compare the graphs.", ["Elapsed time", "Velocity", "Displacement", "Motion"], [C("velocity", "Velocity", 0, 20, 0.5, 8, "m/s", 1), C("time", "Elapsed time", 1, 10, 0.5, 5, "s", 1)], ["Set a steady velocity.", "Change elapsed time and compare displacement.", "Identify the gradient and area shown by the graphs."]),
  "4:6": P("motion", "circular", "Observe how velocity changes during uniform circular motion.", "Inward acceleration = speed² / radius", "a = v² / r", "Run the animation; change speed or radius.", ["Speed", "Radius", "Inward acceleration", "Period"], [C("speed", "Speed", 0, 20, 0.5, 8, "m/s", 1), C("radius", "Radius", 1, 20, 0.5, 5, "m", 1)], ["Run the animation to follow the object.", "Increase speed while keeping radius fixed.", "Increase radius and compare inward acceleration."]),
  "6:1": P("force", "push", "Apply a push or pull and observe its direction.", "A force is a push or a pull.", "push / pull", "Change the force, mass, or direction.", ["Force", "Mass", "Acceleration", "Direction"], [C("force", "Applied force", 0, 100, 1, 30, "N", 0), C("mass", "Object mass", 1, 20, 0.5, 5, "kg", 1), S("direction", "Apply force as", 1, [{ label: "Push →", value: 1 }, { label: "Pull ←", value: -1 }])], ["Apply a push to the object.", "Switch to a pull and compare directions.", "Change the mass and observe the response."]),
  "6:2": P("force", "effects", "Observe how a force can change motion or shape.", "For the same mass, greater net force gives greater acceleration.", "force changes motion", "Choose an effect and adjust the applied force.", ["Selected effect", "Force", "Mass", "Acceleration"], [C("force", "Applied force", 0, 100, 1, 30, "N", 0), C("mass", "Object mass", 1, 20, 0.5, 5, "kg", 1), S("effect", "Observe a change in", "speed", [{ label: "Speed", value: "speed" }, { label: "Direction", value: "direction" }, { label: "Shape", value: "shape" }])], ["Choose a change in speed, direction, or shape.", "Increase the applied force and observe the illustration.", "Change the mass and compare acceleration."]),
  "6:3": P("force", "balanced", "Compare opposing forces and their net effect.", "Net force = left force − right force", "net force = 0", "Adjust the opposing forces.", ["Left force", "Right force", "Net force", "Acceleration"], [C("left", "Left force", 0, 100, 1, 40, "N", 0), C("right", "Right force", 0, 100, 1, 40, "N", 0), C("mass", "Object mass", 1, 20, 0.5, 5, "kg", 1)], ["Set equal forces and observe the net force.", "Increase one force and note the direction.", "Restore balance and compare acceleration."]),
  "6:4": P("force", "newton", "Test the relationship between net force, mass, and acceleration.", "F = ma  ·  acceleration = force / mass", "F = ma", "Change one quantity at a time.", ["Net force", "Mass", "Acceleration", "Relationship"], [C("force", "Net force", 0, 100, 1, 40, "N", 0), C("mass", "Mass", 1, 20, 0.5, 5, "kg", 1)], ["Keep mass fixed and increase the force.", "Keep force fixed and increase the mass.", "Use F = ma to describe the relationship."]),
  "7:1": P("work", "work", "Relate a force and displacement to the work done.", "Work = force × displacement (in the direction of force)", "W = Fd", "Adjust the force and displacement.", ["Force", "Displacement", "Work done", "Direction"], [C("force", "Force", 0, 100, 1, 25, "N", 0), C("distance", "Displacement", 0, 20, 0.5, 8, "m", 1)], ["Set a force and displacement in the same direction.", "Double the force and compare work.", "Set displacement to zero and observe the work."]),
  "7:2": P("work", "energy", "Track potential and kinetic energy as an object changes height.", "Potential energy = mgh  ·  total energy remains constant in this ideal model", "PE + KE = constant", "Move the object between its highest and lowest positions.", ["Total energy", "Potential energy", "Kinetic energy", "Height position"], [C("mass", "Mass", 1, 20, 0.5, 5, "kg", 1), C("height", "Starting height", 1, 20, 0.5, 10, "m", 1), C("position", "Height remaining", 0, 100, 1, 100, "%", 0)], ["Start from the full height.", "Lower the object and compare the energy readings.", "Check whether the total changes in this ideal model."]),
  "7:3": P("work", "power", "Compare work done with the time taken.", "Power = work / time", "P = W / t", "Do the same work in different times.", ["Work", "Time", "Power", "Work equivalent"], [C("work", "Work done", 0, 2000, 10, 500, "J", 0), C("time", "Time taken", 0.5, 20, 0.5, 5, "s", 1)], ["Set the work done.", "Reduce the time while holding work fixed.", "Compare the power readings."]),
  "7:4": P("work", "machine", "Explore how a lever's arm lengths change its ideal mechanical advantage.", "Mechanical advantage = effort arm / load arm", "MA = effort arm / load arm", "Adjust the arm lengths and effort.", ["Effort", "Supported load", "Mechanical advantage", "Model"], [C("effort", "Effort force", 1, 100, 1, 20, "N", 0), C("effortArm", "Effort arm", 0.2, 2, 0.1, 1.5, "m", 1), C("loadArm", "Load arm", 0.2, 2, 0.1, 0.5, "m", 1)], ["Set both arm lengths.", "Increase the effort arm and compare the supported load.", "Swap the relative arm lengths and observe the change."]),
  "7:5": P("work", "advantage", "Calculate mechanical advantage from load and effort.", "Mechanical advantage = load / effort", "MA = load / effort", "Compare the load with the effort.", ["Load", "Effort", "Mechanical advantage", "Definition"], [C("load", "Load force", 1, 200, 1, 80, "N", 0), C("effort", "Effort force", 1, 100, 1, 20, "N", 0)], ["Set a load and effort.", "Increase the load with effort fixed.", "Explain what a larger mechanical advantage means."]),
  "7:6": P("work", "application", "Explore the force and distance trade-off on an inclined plane.", "Ideal mechanical advantage = ramp length / height", "MA = length / height", "Adjust ramp length, height, and load.", ["Load", "Mechanical advantage", "Required effort", "Ramp length"], [C("load", "Load force", 1, 200, 1, 100, "N", 0), C("length", "Ramp length", 2, 20, 0.5, 10, "m", 1), C("height", "Ramp height", 1, 10, 0.5, 2, "m", 1)], ["Set a load and ramp dimensions.", "Lengthen the ramp without changing its height.", "Compare required effort with the distance moved."]),
  "10:1": P("sound", "vibration", "Connect a vibrating source with frequency and amplitude.", "Frequency is oscillations per second  ·  amplitude is maximum displacement", "frequency & amplitude", "Adjust frequency and amplitude.", ["Frequency", "Amplitude", "Time for one cycle", "Source"], [C("frequency", "Frequency", 20, 1000, 10, 220, "Hz", 0), C("amplitude", "Amplitude", 0.2, 5, 0.1, 2, "cm", 1)], ["Run the animation to observe repeated vibration.", "Increase frequency and compare the time for one cycle.", "Increase amplitude and observe the wave height."]),
  "10:2": P("sound", "medium", "Compare sound propagation through different media.", "Wavelength = sound speed / frequency", "v = fλ", "Select a medium and compare wavelength.", ["Medium", "Sound speed", "Frequency", "Wavelength"], [S("medium", "Medium", 343, [{ label: "Air", value: 343 }, { label: "Water", value: 1500 }, { label: "Steel", value: 5000 }]), C("frequency", "Frequency", 50, 1000, 10, 250, "Hz", 0)], ["Observe the particles in the medium.", "Change the medium while keeping frequency fixed.", "Compare the calculated wavelength."], { mediumLabels: { "343": "Air", "1500": "Water", "5000": "Steel" } }),
  "10:3": P("sound", "wave", "Explore the frequency, amplitude, and wavelength of a wave.", "Wave speed = frequency × wavelength", "v = fλ", "Change each wave property and watch the pattern.", ["Frequency", "Amplitude", "Wavelength", "Wave speed"], [C("frequency", "Frequency", 50, 1000, 10, 250, "Hz", 0), C("amplitude", "Amplitude", 5, 80, 1, 35, "cm", 0), C("wavelength", "Wavelength", 0.1, 2, 0.05, 0.8, "m", 2)], ["Increase amplitude and observe wave height.", "Change wavelength while frequency stays fixed.", "Compare the calculated wave speed."]),
  "10:4": P("sound", "relation", "Test the wave relation between speed, frequency, and wavelength.", "Wave speed = frequency × wavelength", "v = fλ", "Adjust frequency and wavelength, then compare media.", ["Frequency", "Wavelength", "Calculated speed", "Medium"], [C("frequency", "Frequency", 50, 1000, 10, 250, "Hz", 0), C("wavelength", "Wavelength", 0.1, 2, 0.05, 1.37, "m", 2), S("medium", "Reference medium", 343, [{ label: "Air", value: 343 }, { label: "Water", value: 1500 }, { label: "Steel", value: 5000 }])], ["Choose a reference medium.", "Adjust frequency and wavelength.", "Compare fλ with the selected medium's sound speed."], { mediumLabels: { "343": "Air", "1500": "Water", "5000": "Steel" } }),
  "10:5": P("sound", "echo", "Measure the round-trip travel time of reflected sound.", "Echo time = 2 × distance / sound speed", "t = 2d / v", "Change the surface distance and compare the echo.", ["Surface distance", "Round-trip distance", "Echo time", "Space"], [C("distance", "Distance to surface", 1, 100, 1, 30, "m", 0), S("room", "Space", "open", [{ label: "Open space", value: "open" }, { label: "Reflective room", value: "reverberant" }])], ["Set the distance to the reflecting surface.", "Compare the round-trip distance and echo time.", "Select a reflective room and consider reverberation."]),
  "10:6": P("sound", "hearing", "Compare a sound frequency with the typical human hearing range.", "Typical human hearing range ≈ 20 Hz to 20 kHz", "20 Hz – 20 kHz", "Move the frequency across the range.", ["Frequency", "Category", "Time for one cycle", "Amplitude"], [C("frequency", "Frequency", 0, 22000, 100, 1000, "Hz", 0), C("amplitude", "Illustrated amplitude", 0.2, 5, 0.1, 2, "cm", 1)], ["Set a frequency below 20 Hz.", "Move through the typical audible range.", "Set a frequency above 20 kHz."]),
};

function slug(value) {
  return value.toLowerCase()
    .replace(/λ/g, "lambda")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
function escapeHtml(value) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function write(filePath, contents) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, contents);
}
function badgeScript(topic, chapterNo, topicNo, model) {
  const draw = model.group === "motion"
    ? `H.line([[C - 220, C + 100], [C + 220, C + 100]], p.line, 12);
    H.arrow(C - 160, C + 35, C + 150, C + 35, p.pos, 14);
    H.sphere(C + 165, C + 35, 25, 1);`
    : model.group === "force"
      ? `H.sphere(C, C + 35, 34, 0);
    H.arrow(C - 220, C + 35, C - 60, C + 35, p.pos, 18);
    H.arrow(C + 60, C + 35, C + 220, C + 35, p.neg, 18);`
      : model.group === "work"
        ? `H.line([[C - 210, C + 85], [C + 210, C - 15]], p.line, 18);
    H.arrow(C - 150, C + 25, C - 150, C - 105, p.pos, 16);
    H.arrow(C + 140, C - 5, C + 140, C - 115, p.neg, 16);`
        : `ctx.save(); ctx.strokeStyle = p.line; ctx.lineWidth = 16; ctx.beginPath();
    for (var x = -230; x <= 230; x += 4) {
      var y = C + 20 + Math.sin(x / 460 * Math.PI * 6) * 55;
      if (x === -230) ctx.moveTo(C + x, y); else ctx.lineTo(C + x, y);
    }
    ctx.stroke(); ctx.restore();`;
  return `BADGE.create({
  title: ${JSON.stringify(topic.toUpperCase())},
  class: 9,
  chapter: ${chapterNo},
  topic: ${topicNo},
  backLines: ['CLASS 9 PHYSICS', 'TOPIC ${topicNo}'],
  formula: ${JSON.stringify(model.badgeFormula)},
  particles: 'mixed',
  emblem: function (ctx, p, H) {
    var C = H.C;
    ${draw}
  },
});
`;
}
function simulationPage(config) {
  const configJson = JSON.stringify(config).replace(/</g, "\\u003c");
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#002147">
  <title>${escapeHtml(config.title)} | Class 9 Physics</title>
  <link rel="stylesheet" href="css/lab.css">
</head>
<body>
  <header class="top">
    <p class="eyebrow" id="page-eyebrow"></p>
    <h1 id="page-title"></h1>
    <p class="intro" id="intro"></p>
  </header>
  <div id="error" class="error" role="alert" hidden></div>
  <main>
    <section class="stage" aria-label="Simulation">
      <canvas id="canvas"></canvas>
      <p class="hint" id="hint"></p>
    </section>
    <aside class="panel">
      <section class="card">
        <h2>Explore the model</h2>
        <div id="controls"></div>
        <div class="buttons">
          <button class="button primary" id="run" type="button">Run animation</button>
          <button class="button" id="reset" type="button">Reset</button>
        </div>
      </section>
      <section class="card">
        <h2>Live readings</h2>
        <div class="readout" id="readout"></div>
        <div class="formula" id="formula"></div>
      </section>
      <section class="card note">
        <h2>What to notice</h2>
        <p id="observation" aria-live="polite"></p>
      </section>
      <section class="card">
        <h2>Try these investigations</h2>
        <ol class="steps" id="activities"></ol>
      </section>
    </aside>
  </main>
  <script type="application/json" id="lab-config">${configJson}</script>
  <script src="js/experiment.js"></script>
</body>
</html>
`;
}
function badgePage(title) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Badge: ${escapeHtml(title)}</title>
  <style>
    html, body { margin: 0; height: 100%; overflow: hidden; background: radial-gradient(circle at 50% 40%, #fff 0%, #eef2f8 75%); }
    canvas { display: block; width: 100%; height: 100%; touch-action: none; cursor: grab; }
    canvas:active { cursor: grabbing; }
  </style>
</head>
<body>
  <canvas id="c" aria-label="3D badge: ${escapeHtml(title)}. Drag to rotate."></canvas>
  <script src="js/three.min.js"></script>
  <script src="js/badge-engine.js"></script>
  <script src="js/badge.js"></script>
</body>
</html>
`;
}

const rows = parseCsv(fs.readFileSync(csvPath, "utf8"));
const topics = rows.filter(function (row) { return row.Class === "9" && row.Subject === "Physics"; });
if (topics.length !== 22) throw new Error(`Expected 22 Class 9 Physics topics in the CSV; found ${topics.length}.`);
if (!fs.existsSync(OUTPUT)) fs.mkdirSync(OUTPUT, { recursive: true });

let created = 0;
topics.forEach(function (row) {
  const key = row["Chapter No"] + ":" + row["Topic No"];
  const model = MODELS[key];
  if (!model) throw new Error(`No simulation configuration for CSV topic ${key}: ${row.Topic}`);
  const chapterNo = Number(row["Chapter No"]);
  const topicNo = Number(row["Topic No"]);
  const chapterSlug = "ch" + String(chapterNo).padStart(2, "0") + "-" + slug(row.Chapter);
  const topicSlug = String(topicNo).padStart(2, "0") + "-" + slug(row.Topic);
  const labDir = path.join(OUTPUT, chapterSlug, topicSlug);
  if (fs.existsSync(path.join(labDir, "lab.json"))) {
    throw new Error(`Refusing to overwrite an existing lab: ${path.relative(ROOT, labDir)}`);
  }
  const meta = {
    slug: topicSlug.slice(3) + "-c9",
    title: row.Topic,
    description: model.goal,
    subject: "Physics",
    class: 9,
    curriculum: {
      book: row.Book,
      chapterNo,
      chapter: row.Chapter,
      topicNo,
      topic: row.Topic,
    },
    simulation: { folder: "simulation", entry: "index.html" },
    badge: {
      name: row.Topic,
      description: model.goal,
      viewerFolder: "badge",
      entry: "index.html",
    },
    activities: model.activities,
  };
  const pageConfig = Object.assign({}, model, {
    title: row.Topic,
    chapter: row.Chapter,
    chapterNo,
    topicNo,
  });

  write(path.join(labDir, "lab.json"), JSON.stringify(meta, null, 2) + "\n");
  write(path.join(labDir, "simulation", "index.html"), simulationPage(pageConfig));
  write(path.join(labDir, "simulation", "css", "lab.css"), fs.readFileSync(path.join(KIT, "class9", "lab.css")));
  write(path.join(labDir, "simulation", "js", "experiment.js"), fs.readFileSync(path.join(KIT, "class9", "experiment.js")));
  write(path.join(labDir, "badge", "index.html"), badgePage(row.Topic));
  write(path.join(labDir, "badge", "js", "badge.js"), badgeScript(row.Topic, chapterNo, topicNo, model));
  ["three.min.js", "three.LICENSE.txt", "badge-engine.js"].forEach(function (file) {
    write(path.join(labDir, "badge", "js", file), fs.readFileSync(path.join(KIT, "badge", "js", file)));
  });
  created++;
  console.log("created", path.relative(ROOT, labDir));
});

console.log(`Created ${created} Class 9 Physics labs from ${topics.length} exact CSV topics.`);
