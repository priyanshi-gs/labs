(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var cv = $('cell3d'), reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var V;
  try { V = new GLViewer(cv, window.CELL_DATA); } catch (e) { $('nogl').hidden = false; cv.hidden = true; return; }
  V.bg = [0, 0, 0, 0];
  function hex(h) { return [parseInt(h.substr(1, 2), 16) / 255, parseInt(h.substr(3, 2), 16) / 255, parseInt(h.substr(5, 2), 16) / 255]; }

  /* ---------- content ---------- */
  var ORG = [
    { id: 'membrane', g: 'Vors_5', name: 'Cell membrane', col: '#8b5cf6', at: [-0.85, 0.02, -0.3], tag: 'Outer boundary',
      short: 'Selectively permeable outer boundary with microvilli.',
      text: 'The cell membrane (plasma membrane) is the thin, flexible outer boundary of the cell, made of lipids and proteins. It is selectively permeable: it lets some substances in or out and stops others. The finger-like projections (microvilli) increase the surface area for absorption. Animal cells have no cell wall, so this membrane is what gives them a flexible shape.',
      fact: 'Because it is flexible, an Amoeba can change shape and engulf food (endocytosis).', hint: 'It forms the outer edge of the cell and is covered with tiny hair-like projections.' },
    { id: 'cytoplasm', g: 'Base_2', name: 'Cytoplasm', col: '#8fcfa0', at: [0.35, -0.05, 0.3], tag: 'Jelly-like fluid',
      short: 'Fluid in which all organelles are suspended.',
      text: 'The cytoplasm is the jelly-like fluid between the cell membrane and the nucleus. All the organelles float in it and many chemical reactions of the cell take place here. Cytoplasm together with the nucleus is called protoplasm.',
      fact: 'It stores useful substances such as glucose, amino acids and vitamins.', hint: 'It is the large background fluid that fills the space around the organelles.' },
    { id: 'nucleus', g: 'Core_3', name: 'Nucleus', col: '#3b5bdb', at: [-0.27, 0.27, 0.0], tag: 'Control centre',
      short: 'Control centre that holds the DNA.',
      text: 'The nucleus is the control centre of the cell. It is surrounded by a double membrane (nuclear envelope) with tiny pores, and it contains chromatin (DNA with proteins) and a nucleolus. It directs growth, metabolism and reproduction. Cells with a true, membrane-bound nucleus are called eukaryotic.',
      fact: 'Robert Brown discovered the nucleus in 1831.', hint: 'It is the large round structure in the middle, wrapped in a double membrane.' },
    { id: 'dna', g: 'DNA_0', name: 'DNA (chromosome)', col: '#e5384f', at: [-0.13, 0.1, -0.12], tag: 'Genetic material',
      short: 'Double-helix molecule that carries genes.',
      text: 'DNA is the hereditary material. Its sequence of bases carries the instructions (genes) for making proteins and is passed from parent cell to daughter cells. During cell division, DNA coils up into visible rod-shaped chromosomes.',
      fact: 'DNA is shaped like a twisted ladder: a double helix.', hint: 'It looks like a twisted ladder inside the nucleus.' },
    { id: 'mito', g: 'MITOH_4', name: 'Mitochondria', col: '#f08c1a', at: [0.32, 0.0, -0.6], tag: 'Powerhouse',
      short: 'Releases energy (ATP) from food.',
      text: 'Mitochondria are the "powerhouses" of the cell. They have a double membrane, and the inner membrane is folded into cristae. Here glucose is broken down in cellular respiration to release energy stored as ATP, the energy currency of the cell. They have their own DNA and ribosomes, so they can make some of their own proteins.',
      fact: 'Active cells, such as muscle cells, have many more mitochondria.', hint: 'The bean-shaped organelles with folded inner membranes.' },
    { id: 'rer', g: 'Retic_15', name: 'Rough ER', col: '#f2c230', at: [-0.7, 0.0, 0.2], tag: 'Protein factory (network)',
      short: 'Membrane network studded with ribosomes; makes proteins.',
      text: 'The rough endoplasmic reticulum (RER) is a network of flattened membrane sacs and tubes covered with ribosomes, which gives it a "rough" look. Ribosomes on it make proteins, which are then sent to the Golgi apparatus. It is connected to the nuclear envelope.',
      fact: 'It is very large in cells that make lots of protein, such as gland cells.', hint: 'The yellow folded network that wraps around the nucleus, dotted with granules.' },
    { id: 'ribo', g: 'Icosphere.001_16', name: 'Ribosomes', col: '#4a1f7a', at: [-0.5, 0.0, 0.27], tag: 'Protein assembly',
      short: 'Tiny granules where proteins are made.',
      text: 'Ribosomes are tiny granules where amino acids are joined together to make proteins. Some are attached to the rough ER and others float freely in the cytoplasm. They are not surrounded by a membrane.',
      fact: 'Ribosomes are found in every type of cell, including bacteria.', hint: 'The tiny dark dots lining the rough ER.' },
    { id: 'ser', g: 'Smooth Re_13', name: 'Smooth ER', col: '#9ccc3c', at: [0.21, 0.0, -0.51], tag: 'Lipids and detox',
      short: 'Makes lipids and detoxifies poisons.',
      text: 'The smooth endoplasmic reticulum (SER) has no ribosomes. It makes fats (lipids) and steroid hormones and helps to detoxify drugs and poisons, especially in liver cells.',
      fact: 'Liver cells have a lot of smooth ER to detoxify harmful substances.', hint: 'The network of smooth tubes with no ribosomes on its surface.' },
    { id: 'golgi', g: 'GojB_9', name: 'Golgi apparatus', col: '#12a8b8', at: [0.62, 0.0, 0.08], tag: 'Packaging and dispatch',
      short: 'Modifies, packs and dispatches proteins and lipids.',
      text: 'The Golgi apparatus is a stack of flattened membrane sacs. It receives proteins and lipids from the ER, modifies and sorts them, packs them into vesicles and sends them to where they are needed. It also helps to form lysosomes.',
      fact: 'It was described by Camillo Golgi in 1898.', hint: 'The stack of curved, flattened sacs on the right-hand side, with small vesicles beside it.' },
    { id: 'vesicles', g: 'Goj_10', name: 'Vesicles', col: '#b45f06', at: [0.78, 0.0, -0.2], tag: 'Transport bubbles',
      short: 'Small bags that carry substances around the cell.',
      text: 'Vesicles are small membrane-bound bags. They carry proteins and other substances from the Golgi apparatus to the cell membrane or other organelles, and bring materials into the cell.',
      fact: 'When a vesicle joins the cell membrane it releases its contents outside the cell.', hint: 'The little brown bubbles budding off beside the Golgi stack.' },
    { id: 'lyso', g: 'Lyb_12', name: 'Lysosome', col: '#e8438a', at: [0.0, 0.0, 0.76], tag: 'Suicide bag',
      short: 'Digests waste, worn-out organelles and germs.',
      text: 'Lysosomes are small sacs filled with digestive enzymes. They digest worn-out organelles, food and germs, so they work as the cell\'s waste-disposal system. If the cell is damaged, lysosomes may burst and digest the cell itself, so they are called "suicide bags".',
      fact: 'Lysosomes are made by the Golgi apparatus.', hint: 'The small pink sac near the bottom edge of the cell.' },
    { id: 'vacuole', g: 'Lyb.001_14', name: 'Vacuole', col: '#2f9bff', at: [-0.02, 0.0, -0.67], tag: 'Storage sac',
      short: 'Sac that stores water, food and wastes.',
      text: 'Vacuoles are fluid-filled, membrane-bound sacs used to store water, food, salts and waste products. In animal cells they are small and few; in plant cells there is usually one very large central vacuole.',
      fact: 'In a mature plant cell the large vacuole can take up most of the cell\'s volume.', hint: 'The small blue ring-shaped sac with granules inside, near the top edge.' },
    { id: 'centro', g: 'Centros_11', name: 'Centrosome', col: '#7b8794', at: [0.52, 0.0, -0.37], tag: 'Cell division',
      short: 'Organises spindle fibres during cell division.',
      text: 'The centrosome lies near the nucleus and contains a pair of tube-shaped centrioles made of microtubules. It organises the spindle fibres that pull chromosomes apart during cell division. Animal cells have centrosomes; higher plant cells do not.',
      fact: 'Centrioles are built from bundles of microtubules.', hint: 'The grey bundles of tubes, near the Golgi stack.' }
  ];
  var BY = {}, BYG = {};
  ORG.forEach(function (o, i) { o.n = i + 1; BY[o.id] = o; BYG[o.g] = o; o.group = V.groups[o.g]; o.group.color = hex(o.col); o.anchor = V.nearest(o.g, o.at); });

  /* ---------- state ---------- */
  var S = { sel: null, mode: 'explore', labels: true, focus: true, xray: false, rot: false, dirty: true, hidden: {}, tween: null, flash: null, flashT: 0 };
  var DEF = { yaw: 0.55, pitch: 0.9, dist: 3.8, tx: 0, ty: -0.3, tz: 0 };
  Object.keys(DEF).forEach(function (k) { V.cam[k] = DEF[k]; });

  /* ---------- hotspot markers ---------- */
  var hsl = $('hsl');
  ORG.forEach(function (o) {
    var b = document.createElement('button'); b.className = 'hs'; b.textContent = o.n; b.setAttribute('aria-label', o.name); b.title = o.name;
    b.addEventListener('click', function (e) { e.stopPropagation(); if (S.mode === 'explore') select(o.id); });
    hsl.appendChild(b); o.hs = b;
  });
  var list = $('list');
  ORG.forEach(function (o) {
    var b = document.createElement('button'); b.className = 'btn org'; b.dataset.id = o.id; b.setAttribute('aria-pressed', 'false');
    b.innerHTML = '<i style="background:' + o.col + '"></i><span></span>'; b.lastChild.textContent = o.n + ' ' + o.name;
    b.addEventListener('click', function () { select(o.id); }); list.appendChild(b); o.btn = b;
  });
  var qsel = $('qsel'); ORG.forEach(function (o) { var op = document.createElement('option'); op.value = o.id; op.textContent = o.name; qsel.appendChild(op); });

  /* ---------- styling the model ---------- */
  function style() {
    var sel = S.mode === 'explore' ? S.sel : S.flash, dim = S.focus && S.mode === 'explore' && S.sel;
    ORG.forEach(function (o) {
      var g = o.group, a = 1;
      g.visible = !S.hidden[o.id];
      if (o.id === 'cytoplasm' && S.xray) a = 0.2;
      if (dim && o.id !== S.sel) a = Math.min(a, S.sel === 'cytoplasm' ? 0.5 : 0.2);
      g.alpha = a;
      g.glow = sel === o.id ? 0.55 + 0.45 * Math.sin(performance.now() / 220) : 0;
    });
  }
  function select(id) {
    S.sel = S.sel === id ? null : id; S.dirty = true; showInfo();
  }
  function showInfo() {
    var o = S.sel ? BY[S.sel] : null;
    $('iname').textContent = o ? o.name : 'The cell: basic unit of life';
    $('itag').textContent = o ? o.tag : 'Select a part';
    $('itext').textContent = o ? o.text : 'All living things are made of cells, and every cell can carry out the basic life processes: taking in food, releasing energy, growing, responding and reproducing. This 3D animal (human) cell is cut open so that you can see the organelles inside. Tap a numbered point, the model itself or a button below.';
    $('ifact').textContent = o ? 'Did you know? ' + o.fact : '';
    $('ifact').hidden = !o; $('izoom').hidden = !o; $('ihide').hidden = !o;
    $('ihide').textContent = o && S.hidden[o.id] ? 'Show this part' : 'Hide this part';
    ORG.forEach(function (x) { var on = x.id === S.sel; x.btn.classList.toggle('on', on); x.btn.setAttribute('aria-pressed', on ? 'true' : 'false'); x.btn.classList.toggle('off', !!S.hidden[x.id]); });
    $('caption').textContent = o ? o.name + ': ' + o.short : 'Drag to rotate · tap a part to select it';
  }

  /* ---------- camera ---------- */
  function syncSliders() { $('tilt').value = Math.round(V.cam.pitch / Math.PI * 180); $('zoom').value = Math.round(DEF.dist / V.cam.dist * 100); outs(); }
  function outs() { $('tiltout').textContent = Math.round(V.cam.pitch / Math.PI * 180) + '°'; $('zoomout').textContent = Math.round(DEF.dist / V.cam.dist * 100) + '%'; }
  function flyTo(to, dur) {
    var from = {}; Object.keys(to).forEach(function (k) { from[k] = V.cam[k]; });
    if (reduce) { Object.keys(to).forEach(function (k) { V.cam[k] = to[k]; }); syncSliders(); S.dirty = true; return; }
    S.tween = { t0: performance.now(), dur: dur || 650, from: from, to: to }; S.dirty = true;
  }
  var drag = null;
  cv.addEventListener('pointerdown', function (e) { drag = { x: e.clientX, y: e.clientY, mv: 0, mouse: e.pointerType === 'mouse' }; S.tween = null; try { cv.setPointerCapture(e.pointerId); } catch (x) { } cv.style.cursor = 'grabbing'; });
  cv.addEventListener('pointermove', function (e) {
    if (!drag) return; var dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.mv += Math.abs(dx) + Math.abs(dy);
    V.cam.yaw -= dx * 0.008;
    if (drag.mouse) { V.cam.pitch = Math.max(0.1, Math.min(1.5, V.cam.pitch + dy * 0.006)); syncSliders(); }
    S.dirty = true;
  });
  cv.addEventListener('pointercancel', function () { drag = null; cv.style.cursor = 'grab'; });
  cv.addEventListener('pointerup', function (e) {
    var d = drag; drag = null; cv.style.cursor = 'grab'; if (!d || d.mv > 6) return;
    var r = cv.getBoundingClientRect(); V.render();
    var gname = V.pick(e.clientX - r.left, e.clientY - r.top, 7, 'Base_2'), o = gname ? BYG[gname] : null;
    if (S.mode === 'explore') { if (o) { S.sel = o.id; showInfo(); } else if (S.sel) { S.sel = null; showInfo(); } S.dirty = true; }
    else if (o) answer(o.id);
  });
  $('tilt').addEventListener('input', function () { S.tween = null; V.cam.pitch = +this.value / 180 * Math.PI; outs(); S.dirty = true; });
  $('zoom').addEventListener('input', function () { S.tween = null; V.cam.dist = DEF.dist / (+this.value / 100); outs(); S.dirty = true; });
  $('vtop').addEventListener('click', function () { flyTo({ pitch: 1.5, yaw: 0 }); });
  $('vside').addEventListener('click', function () { S.xray = true; $('xray').checked = true; flyTo({ pitch: 0.28 }); });
  $('vreset').addEventListener('click', function () { S.sel = null; S.hidden = {}; S.xray = false; $('xray').checked = false; flyTo(DEF, 600); showInfo(); });
  $('izoom').addEventListener('click', function () {
    var g = BY[S.sel].group, c = [0, 1, 2].map(function (k) { return (g.bmin[k] + g.bmax[k]) / 2; }), sz = Math.max(g.bmax[0] - g.bmin[0], g.bmax[2] - g.bmin[2], 0.1);
    flyTo({ tx: c[0], ty: c[1], tz: c[2], dist: Math.max(0.55, Math.min(3.8, sz * 2.4)) });
  });
  $('ihide').addEventListener('click', function () { var id = S.sel; S.hidden[id] = !S.hidden[id]; showInfo(); S.dirty = true; });
  $('lab').addEventListener('change', function () { S.labels = this.checked; S.dirty = true; });
  $('focus').addEventListener('change', function () { S.focus = this.checked; S.dirty = true; });
  $('xray').addEventListener('change', function () { S.xray = this.checked; S.dirty = true; });
  $('rot').addEventListener('change', function () { S.rot = this.checked; S.dirty = true; });
  window.addEventListener('resize', function () { S.dirty = true; });

  /* ---------- tabs ---------- */
  document.querySelectorAll('[data-page]').forEach(function (b) {
    b.addEventListener('click', function () {
      document.querySelectorAll('[data-page]').forEach(function (t) { t.setAttribute('aria-selected', t === b ? 'true' : 'false'); });
      S.mode = b.dataset.page; $('p-explore').hidden = S.mode !== 'explore'; $('p-test').hidden = S.mode !== 'test';
      S.flash = null; S.dirty = true;
      if (S.mode === 'test') { S.sel = null; S.hidden = {}; S.xray = false; $('xray').checked = false; flyTo(DEF, 500); newGame(); $('caption').textContent = 'Tap an organelle to answer'; } else { showInfo(); }
    });
  });

  /* ---------- challenge ---------- */
  var BANK = [
    ['mito', 'Find the "powerhouse of the cell", where food is broken down to release energy as ATP.'],
    ['nucleus', 'Find the control centre, enclosed by a double membrane with pores.'],
    ['lyso', 'Find the "suicide bag" that digests worn-out organelles and germs.'],
    ['golgi', 'Find the stack of flattened sacs that modifies, packs and dispatches proteins.'],
    ['rer', 'Find the membrane network studded with ribosomes that makes proteins for export.'],
    ['ser', 'Find the membrane network with no ribosomes that makes lipids and detoxifies poisons.'],
    ['ribo', 'Find the tiny granules where proteins are assembled.'],
    ['centro', 'Find the structure with centrioles that organises the spindle during cell division.'],
    ['membrane', 'Find the selectively permeable outer boundary with microvilli.'],
    ['dna', 'Find the double-helix molecule that carries the genes.'],
    ['cytoplasm', 'Find the jelly-like fluid in which all the organelles are suspended.'],
    ['vacuole', 'Find the small sac that stores water, food and wastes.'],
    ['vesicles', 'Find the small bubbles that carry products from the Golgi apparatus to other places.']
  ];
  var G = { qs: [], i: 0, score: 0, tries: 0, done: false, answered: false };
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function newGame() { G = { qs: shuffle(BANK.slice()).slice(0, 8), i: 0, score: 0, tries: 0, done: false, answered: false }; S.flash = null; S.hidden = {}; showQ(); }
  function showQ() {
    S.flash = null; S.dirty = true;
    if (G.i >= G.qs.length) {
      G.done = true; $('qnum').textContent = 'Finished'; $('qtext').textContent = 'You scored ' + G.score + ' out of ' + G.qs.length + ' on first tries.';
      $('qfb').textContent = G.score === G.qs.length ? 'Excellent! You know your organelles.' : G.score >= G.qs.length * 0.6 ? 'Good work. Use the Explore tab to revise the ones you missed.' : 'Keep practising: open the Explore tab and read about each organelle.';
      $('qnext').hidden = true; $('qcheck').hidden = true; $('qhint').hidden = true; $('qsel').hidden = true; $('qselL').hidden = true;
    } else {
      $('qnum').textContent = 'Question ' + (G.i + 1) + ' of ' + G.qs.length; $('qtext').textContent = G.qs[G.i][1];
      $('qfb').textContent = 'Tap the organelle in the 3D model, or choose it from the list.'; G.tries = 0; G.answered = false;
      $('qnext').hidden = true; $('qcheck').hidden = false; $('qhint').hidden = false; $('qsel').hidden = false; $('qselL').hidden = false;
    }
    $('qscore').textContent = G.score + ' / ' + G.qs.length;
  }
  function answer(id) {
    if (G.done || G.answered) return; var want = G.qs[G.i][0], o = BY[id];
    if (id === want) {
      G.answered = true; if (G.tries === 0) G.score++; S.flash = id; S.dirty = true;
      $('qfb').textContent = 'Correct! This is the ' + o.name + '. ' + o.text; $('qnext').hidden = false; $('qcheck').hidden = true; $('qhint').hidden = true;
      $('qnext').textContent = G.i + 1 >= G.qs.length ? 'See my score' : 'Next question';
    } else {
      G.tries++; S.flash = null;
      $('qfb').textContent = 'Not quite: that is the ' + o.name + ' ('+ o.short.replace(/\.$/, '') + '). Try again.' + (G.tries >= 2 ? ' Hint: ' + BY[want].hint : '');
    }
    $('qscore').textContent = G.score + ' / ' + G.qs.length;
  }
  $('qcheck').addEventListener('click', function () { answer(qsel.value); });
  $('qhint').addEventListener('click', function () { if (!G.done) { G.tries = Math.max(G.tries, 1); $('qfb').textContent = 'Hint: ' + BY[G.qs[G.i][0]].hint; } });
  $('qnext').addEventListener('click', function () { G.i++; showQ(); });
  $('qnew').addEventListener('click', newGame);

  /* ---------- loop ---------- */
  var last = 0;
  function layoutMarkers() {
    var show = S.labels && S.mode === 'explore', r = cv.getBoundingClientRect();
    ORG.forEach(function (o) {
      var vis = show && !S.hidden[o.id]; o.hs.hidden = !vis; if (!vis) return;
      var p = V.project(o.anchor); o.hs.style.transform = 'translate(' + p[0].toFixed(1) + 'px,' + p[1].toFixed(1) + 'px)';
      o.hs.classList.toggle('on', S.sel === o.id); o.hs.classList.toggle('dim', !!(S.sel && S.focus && S.sel !== o.id));
    });
    var tip = $('tip'), o = S.sel && BY[S.sel];
    if (!o || !show || S.hidden[o.id]) { tip.hidden = true; return; }
    var p = V.project(o.anchor); tip.hidden = false; tip.firstChild.textContent = o.name; tip.lastChild.textContent = o.short;
    var tw = tip.offsetWidth, th = tip.offsetHeight;
    tip.style.left = Math.max(6, Math.min(r.width - tw - 6, p[0] + 18)) + 'px'; tip.style.top = Math.max(6, Math.min(r.height - th - 6, p[1] - 12)) + 'px';
  }
  function frame(ts) {
    var dt = Math.min(0.05, (ts - (last || ts)) / 1000); last = ts;
    if (S.tween) {
      var k = Math.min(1, (performance.now() - S.tween.t0) / S.tween.dur), e = k * k * (3 - 2 * k);
      Object.keys(S.tween.to).forEach(function (n) { V.cam[n] = S.tween.from[n] + (S.tween.to[n] - S.tween.from[n]) * e; });
      if (k >= 1) S.tween = null; syncSliders(); S.dirty = true;
    }
    if (S.rot) { V.cam.yaw += dt * 0.4; S.dirty = true; }
    if ((S.sel && S.mode === 'explore') || S.flash) S.dirty = true;
    if (S.dirty) { S.dirty = false; style(); V.render(); layoutMarkers(); }
    requestAnimationFrame(frame);
  }
  showInfo(); syncSliders(); requestAnimationFrame(frame);
  window.__cell = { V: V, S: S, select: select, ORG: ORG };
})();
