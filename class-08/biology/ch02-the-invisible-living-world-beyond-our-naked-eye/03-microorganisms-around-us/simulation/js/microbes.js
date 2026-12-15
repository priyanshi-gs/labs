/* Microorganisms around us: 3D models of microbes built in code, a magnification slider,
   and a bread-mould growth investigation (temperature, moisture, exposure to air, days). */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var MAG = [[1, 'Eye only (×1)'], [40, 'Hand lens / ×40'], [100, 'Microscope ×100'], [400, 'Microscope ×400'], [1000, 'Microscope ×1000'], [100000, 'Electron microscope ×100 000']];
  var MIC = [
    { k: 'rod', name: 'Lactobacillus (rod-shaped bacteria)', grp: 'Bacteria', um: 2, sz: 'about 2 µm long', where: 'Milk, curd, our gut', use: 'Useful — turns milk into curd' },
    { k: 'cocci', name: 'Streptococcus (round bacteria in chains)', grp: 'Bacteria', um: 1, sz: 'about 1 µm across', where: 'Mouth, throat, skin', use: 'Some cause sore throat; many are harmless' },
    { k: 'spiral', name: 'Spirillum (spiral bacteria)', grp: 'Bacteria', um: 5, sz: 'about 5 µm long', where: 'Pond water, soil', use: 'Helps break down dead matter' },
    { k: 'yeast', name: 'Yeast (budding)', grp: 'Fungi', um: 6, sz: 'about 6 µm across', where: 'Fruit skins, dough, soil', use: 'Useful — makes bread rise, used to make alcohol' },
    { k: 'mould', name: 'Bread mould (Rhizopus)', grp: 'Fungi', um: 150, sz: 'spore case ≈ 0.15 mm; threads spread over cm', where: 'Damp bread, fruit, air (spores)', use: 'Spoils food; related moulds give medicines (penicillin)' },
    { k: 'amoeba', name: 'Amoeba', grp: 'Protozoa', um: 500, sz: 'about 0.5 mm', where: 'Pond water, damp soil', use: 'Mostly harmless; one kind causes dysentery' },
    { k: 'para', name: 'Paramecium', grp: 'Protozoa', um: 200, sz: 'about 0.2 mm long', where: 'Pond water', use: 'Harmless; eats bacteria in water' },
    { k: 'chlamy', name: 'Chlamydomonas', grp: 'Algae', um: 20, sz: 'about 20 µm', where: 'Ponds, wet soil', use: 'Makes food and oxygen by photosynthesis' },
    { k: 'spiro', name: 'Spirogyra (green thread)', grp: 'Algae', um: 50, sz: 'threads 50 µm wide, many cm long', where: 'Ponds — green slime', use: 'Makes food and oxygen by photosynthesis' },
    { k: 'virus', name: 'Virus (e.g. flu virus)', grp: 'Virus', um: 0.1, sz: 'about 0.1 µm', where: 'Only inside living cells of a host', use: 'Causes flu, cold, chickenpox, polio…' }
  ];
  $('mic').innerHTML = MIC.map(function (m, i) { return '<option value="' + i + '">' + m.grp + ': ' + m.name + '</option>'; }).join('');
  function seen(m, mag) { var app = m.um * mag / 1000; return { app: app, s: Math.max(0, Math.min(1.05, (Math.log10(app) + 1) / 2.3)) }; }
  function update() {
    var m = MIC[+$('mic').value], g = MAG[+$('mag').value], v = seen(m, g[0]);
    $('magout').textContent = g[1];
    $('r1').textContent = m.grp; $('r2').textContent = m.sz; $('state').textContent = m.use; $('r4').textContent = m.where;
    $('r3').textContent = v.app < 0.1 ? 'No — too small' : v.app < 1 ? 'Just a tiny speck' : v.app < 5 ? 'Yes, but small' : 'Yes, clearly';
    $('equation').textContent = 'Size seen = real size × magnification = ' + (m.um < 1 ? m.um : m.um) + ' µm × ' + g[0].toLocaleString('en-IN') + ' = ' + (v.app >= 1 ? (+v.app.toFixed(1)).toLocaleString('en-IN') + ' mm' : (+(v.app * 1000).toFixed(1)) + ' µm');
    var ins = { Bacteria: '<strong>Bacteria</strong> are single cells with no nucleus. They have shapes like rods, spheres and spirals.', Fungi: '<strong>Fungi</strong> such as yeast and moulds feed on dead or living material and reproduce with spores or buds.', Protozoa: '<strong>Protozoa</strong> are single-celled animal-like microbes that move and catch food.', Algae: '<strong>Algae</strong> contain green chlorophyll and make their own food by photosynthesis.', Virus: '<strong>Viruses</strong> are much smaller than bacteria. They can reproduce only inside the cells of another living thing, and are seen only with an electron microscope.' }[m.grp];
    $('insight').innerHTML = ins + ' The unaided eye can just see about <strong>0.1 mm</strong>, so you need ' + (m.um >= 100 ? 'only a little magnification for this one.' : m.um >= 1 ? 'a microscope to see this one.' : 'an electron microscope for this one.');
  }

  // ---------- bread mould investigation ----------
  function fT(T) { return T <= 4 ? 0 : T < 28 ? Math.pow((T - 4) / 24, 1.5) : T <= 32 ? 1 : Math.max(0, 1 - (T - 32) / 9); }
  function cover(T, moist, exp, d) { if (!exp || d <= 0) return 0; var r = 1.3 * fT(T) * moist; return Math.max(0, 100 / (1 + 99 * Math.exp(-r * d)) - 100 / 100); }
  function cond() { return { T: +$('temp').value, m: +$('moist').value, e: +$('cover').value, d: +$('days').value }; }
  var log = [];
  function upd2() { var c = cond(); $('tempout').textContent = c.T + ' °C'; $('daysout').textContent = 'Day ' + c.d; drawGraph(); }
  function render() {
    var b = $('trials'); b.textContent = '';
    if (!log.length) { var x = b.insertRow().insertCell(); x.colSpan = 6; x.textContent = 'No readings yet'; return; }
    log.forEach(function (r, i) { var tr = b.insertRow(); [i + 1, r.T, r.m === 1 ? 'Moist' : 'Dry', r.e ? 'Yes' : 'No (sealed)', r.d, r.c.toFixed(0)].forEach(function (v) { tr.insertCell().textContent = String(v); }); });
  }
  $('record').addEventListener('click', function () {
    var c = cond(); c.c = cover(c.T, c.m, c.e, c.d); log.push(c); render(); drawGraph();
    var msg = 'Recorded: ' + c.c.toFixed(0) + '% covered. ';
    if (!c.e) msg += 'No mould at all — no spores ever landed on the bread. Mould grows from spores carried in the air.';
    else if (c.T <= 8) msg += 'Very slow: cold slows microbes down. That is why a fridge keeps food fresh longer.';
    else if (c.T >= 40) msg += 'Too hot for this mould to grow — high heat kills or stops most microbes.';
    else if (c.m < 1) msg += 'Dry bread hardly grows mould: microbes need moisture.';
    else msg += 'Warm, moist and exposed bread is ideal for mould.';
    $('feedback').textContent = msg;
  });
  $('clear').addEventListener('click', function () { log = []; render(); drawGraph(); $('feedback').textContent = 'Cleared.'; });
  function drawGraph() {
    var cv = $('investigation'), r = cv.getBoundingClientRect(); if (!r.width || !r.height) return;
    var dp = Math.min(window.devicePixelRatio || 1, 2), w = r.width, h = r.height; cv.width = Math.round(w * dp); cv.height = Math.round(h * dp);
    var g = cv.getContext('2d'); g.setTransform(dp, 0, 0, dp, 0, 0);
    var L = 38, R = w - 10, Tp = 10, B = h - 32, X = function (d) { return L + d / 7 * (R - L); }, Y = function (c) { return B - c / 100 * (B - Tp); };
    g.font = '11px system-ui'; g.strokeStyle = '#dce4ee'; g.fillStyle = '#63758b';
    for (var c = 0; c <= 100; c += 25) { g.beginPath(); g.moveTo(L, Y(c)); g.lineTo(R, Y(c)); g.stroke(); g.textAlign = 'right'; g.fillText(c + '%', L - 4, Y(c) + 4); }
    for (var d = 0; d <= 7; d++) { g.textAlign = 'center'; g.fillText(d, X(d), B + 14); } g.fillText('Day', (L + R) / 2, B + 28);
    var seenK = {}, cols = ['#dc143c', '#1f74d6', '#138a4b', '#b06d00', '#7b3fa0', '#0a7f8a'], ci = 0, cur = cond();
    function curve(k, col, dash) { g.strokeStyle = col; g.lineWidth = 2; g.setLineDash(dash || []); g.beginPath(); for (var i = 0; i <= 70; i++) { var dd = i / 10, y = Y(cover(k.T, k.m, k.e, dd)); if (i) g.lineTo(X(dd), y); else g.moveTo(X(dd), y); } g.stroke(); g.setLineDash([]); }
    log.forEach(function (k) { var id = k.T + '|' + k.m + '|' + k.e; if (!seenK[id]) seenK[id] = cols[ci++ % cols.length]; curve(k, seenK[id]); });
    log.forEach(function (k) { g.fillStyle = seenK[k.T + '|' + k.m + '|' + k.e]; g.beginPath(); g.arc(X(k.d), Y(k.c), 4.5, 0, 7); g.fill(); });
    curve(cur, '#8899aa', [4, 4]); g.fillStyle = '#002147'; g.beginPath(); g.arc(X(cur.d), Y(cover(cur.T, cur.m, cur.e, cur.d)), 3, 0, 7); g.fill();
  }
  ['mic', 'mag'].forEach(function (id) { $(id).addEventListener('input', update); $(id).addEventListener('change', update); });
  ['temp', 'moist', 'cover', 'days'].forEach(function (id) { $(id).addEventListener('input', upd2); $(id).addEventListener('change', upd2); });
  document.querySelectorAll('[data-page]').forEach(function (b) {
    b.addEventListener('click', function () {
      document.querySelectorAll('[data-page]').forEach(function (t) { t.setAttribute('aria-selected', t === b ? 'true' : 'false'); });
      document.querySelectorAll('.lab').forEach(function (p) { p.hidden = p.id !== b.dataset.page; });
      upd2();
    });
  });
  window.addEventListener('resize', drawGraph);
  update(); upd2(); render();

  // ================= 3D =================
  var T, SPH, G = {}, LBL = {}, A = {};
  function V(x, y, z) { return new T.Vector3(x, y, z); }
  function M(c, o) { return new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.5 }, o || {})); }
  function add(p, g, m) { var x = new T.Mesh(g, m); p.add(x); return x; }
  function tubeOf(pts, r, seg) { return new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(function (p) { return V(p[0], p[1], p[2]); })), seg || 40, r, 8, false); }
  function lab(k, text, obj, info, off, side) { (LBL[k] = LBL[k] || []).push({ text: text, obj: obj, info: info, off: off, side: side }); }
  function cap(len, r) { return T.CapsuleGeometry ? new T.CapsuleGeometry(r, len, 8, 16) : new T.CylinderGeometry(r, r, len + 2 * r, 16); }
  var B = {
    rod: function (g) {
      var mm = M(0x9ad06a, { roughness: 0.4 }), first;
      [[-0.6, 0.3, 0.2, 0.3], [0.55, -0.1, -0.1, -0.5], [0.0, -0.55, 0.1, 1.2], [-0.2, 0.75, -0.3, 1.0]].forEach(function (p, i) {
        var b = add(g, cap(0.9, 0.2), mm); b.position.set(p[0], p[1], p[2]); b.rotation.set(0.3, 0, Math.PI / 2 + p[3]); if (!i) first = b;
      });
      var flm = new T.Object3D(); flm.position.set(0, 1.45, 0); first.add(flm); var fl = add(first, tubeOf([[0, 0.65, 0], [0.1, 0.9, 0.05], [-0.1, 1.15, 0], [0.1, 1.4, -0.05], [0, 1.6, 0]], 0.015), M(0xe6f2d6)); A.flag = fl;
      var dna = add(first, tubeOf([[0, -0.25, 0], [0.08, -0.1, 0.05], [-0.06, 0.05, -0.04], [0.07, 0.2, 0.03], [0, 0.3, 0]], 0.03), M(0x4b2a8a));
      lab('rod', 'Cell wall', first, '<b>Cell wall</b>: tough outer layer around the bacterial cell.', V(0, 0, 0.2), 'L');
      lab('rod', 'DNA (no nucleus)', dna, 'Bacteria have <b>no nucleus</b>: their DNA floats freely in the cytoplasm.', null, 'L');
      lab('rod', 'Flagellum (tail)', flm, 'A <b>flagellum</b> spins like a propeller to move the bacterium.', null, 'R');
    },
    cocci: function (g) {
      var mm = M(0x7fb3e8), last;
      for (var c = 0; c < 3; c++) for (var i = 0; i < 6; i++) { var s = add(g, T.SphereGeometry ? SPH : SPH, mm); s.scale.setScalar(0.17); s.position.set(-0.9 + i * 0.33 + c * 0.1, 0.6 - c * 0.6 + Math.sin(i + c) * 0.1, (c - 1) * 0.3); last = s; }
      lab('cocci', 'One round cell (coccus)', last, 'Each <b>sphere</b> is one complete bacterium.', null, 'R');
      lab('cocci', 'Chain of cells', g.children[2], 'After dividing, the cells stay stuck together in a <b>chain</b>.', null, 'L');
    },
    spiral: function (g) {
      var pts = []; for (var i = 0; i <= 80; i++) { var u = i / 80; pts.push([-1.2 + 2.4 * u, Math.sin(u * Math.PI * 6) * 0.25, Math.cos(u * Math.PI * 6) * 0.25]); }
      var sp = add(g, tubeOf(pts, 0.09, 200), M(0xe0a04a)); A.spin = sp;
      var f1 = add(g, tubeOf([[1.2, 0, 0.25], [1.4, 0.1, 0.2], [1.6, -0.05, 0.3], [1.75, 0.05, 0.2]], 0.012), M(0xf5e0b0));
      lab('spiral', 'Spiral-shaped cell', sp, 'A <b>spiral</b> bacterium corkscrews through water.', V(0, 0.3, 0), 'L');
      lab('spiral', 'Flagella', f1, 'Tufts of <b>flagella</b> at the ends drive it along.', null, 'R');
    },
    yeast: function (g) {
      var mm = M(0xf0d9a0, { roughness: 0.6 }), nm = M(0x8a5a2a), cells = [];
      [[-0.5, 0.2, 0, 0.42], [0.45, -0.15, 0.1, 0.38], [-0.1, -0.65, -0.2, 0.32]].forEach(function (p) { var c = add(g, SPH, mm); c.scale.set(p[3], p[3] * 1.2, p[3]); c.position.set(p[0], p[1], p[2]); cells.push(c); var n = add(g, SPH, nm); n.scale.setScalar(p[3] * 0.3); n.position.set(p[0], p[1], p[2] + p[3] * 0.75); });
      var bud = add(g, SPH, mm); bud.position.set(-0.5, 0.78, 0); A.bud = bud;
      lab('yeast', 'Yeast cell', cells[1], 'Each yeast is a <b>single cell</b> fungus with a nucleus.', null, 'R');
      lab('yeast', 'Nucleus', g.children[1], '<b>Nucleus</b>: unlike bacteria, fungi have a nucleus.', null, 'L');
      lab('yeast', 'Bud (new cell growing)', bud, 'Yeast reproduces by <b>budding</b>: a small new cell grows out and breaks off.', null, 'R');
    },
    mould: function (g) {
      var hm = M(0xf2f2f0, { roughness: 0.9 }), base = add(g, new T.BoxGeometry(2.6, 0.12, 1.4), M(0xd9b77a, { roughness: 0.95 })); base.position.y = -0.9;
      var heads = [];
      for (var i = 0; i < 7; i++) {
        var x = -1 + i * 0.33, z = Math.sin(i * 2.1) * 0.4, hgt = 0.9 + Math.sin(i * 1.3) * 0.35;
        add(g, tubeOf([[x, -0.84, z], [x + 0.05, -0.84 + hgt * 0.5, z + 0.03], [x, -0.84 + hgt, z]], 0.022), hm);
        var hd = add(g, SPH, M(0x2b2b2b, { roughness: 0.8 })); hd.scale.setScalar(0.11); hd.position.set(x, -0.84 + hgt + 0.08, z); heads.push(hd);
        if (i < 6) add(g, tubeOf([[x, -0.84, z], [x + 0.17, -0.8, z + 0.2], [x + 0.33, -0.84, Math.sin((i + 1) * 2.1) * 0.4]], 0.016), hm);
        for (var r = 0; r < 3; r++) { var a = i + r * 2; add(g, tubeOf([[x, -0.84, z], [x + Math.cos(a) * 0.1, -0.9, z + Math.sin(a) * 0.1], [x + Math.cos(a) * 0.18, -0.95, z + Math.sin(a) * 0.18]], 0.01), hm); }
      }
      var sp = new T.InstancedMesh(SPH, M(0x333333), 30); g.add(sp); A.spores = sp; A.sporeFrom = heads[3].position.clone();
      lab('mould', 'Spore case (sporangium)', heads[3], 'Black <b>spore cases</b> hold thousands of spores. When they burst, spores float away in the air.', null, 'R');
      lab('mould', 'Thread-like hyphae', g.children[3], '<b>Hyphae</b>: white threads that spread over the bread and digest it.', V(0, -0.2, 0), 'L');
      lab('mould', 'Spores in the air', sp, 'Spores are carried by <b>air</b>; on damp food they grow into new mould.', V(0.4, 1.2, 0), 'R');
      lab('mould', 'Bread (food)', base, 'The mould feeds on the <b>bread</b>.', V(-0.9, 0, 0.7), 'L');
    },
    amoeba: function (g) {
      var geo = new T.SphereGeometry(1, 48, 32), body = add(g, geo, M(0xa7c7e7, { transparent: true, opacity: 0.6, depthWrite: false })); A.amoeba = { mesh: body, base: geo.attributes.position.array.slice() };
      var nuc = add(g, SPH, M(0x5a3f9a)); nuc.scale.setScalar(0.2); nuc.position.set(-0.15, 0.05, 0.1);
      var fv = add(g, SPH, M(0xc9a24a)); fv.scale.setScalar(0.13); fv.position.set(0.35, -0.2, 0.15);
      var cv = add(g, SPH, M(0xe8f4ff, { transparent: true, opacity: 0.7 })); cv.scale.setScalar(0.12); cv.position.set(-0.45, -0.3, 0.1);
      lab('amoeba', 'Pseudopodia (false feet)', body, 'Amoeba changes shape and pushes out <b>pseudopodia</b> to move and to wrap around food.', V(1.1, 0.2, 0), 'R');
      lab('amoeba', 'Nucleus', nuc, '<b>Nucleus</b> controls the cell.', null, 'L');
      lab('amoeba', 'Food vacuole', fv, '<b>Food vacuole</b>: food trapped inside, being digested.', null, 'R');
      lab('amoeba', 'Contractile vacuole', cv, 'Pumps out extra <b>water</b>.', null, 'L');
    },
    para: function (g) {
      var bd = add(g, SPH, M(0xbfe0c0, { transparent: true, opacity: 0.7, depthWrite: false })); bd.scale.set(1.25, 0.45, 0.38);
      var gro = add(g, SPH, M(0x7aa07a)); gro.scale.set(0.35, 0.1, 0.08); gro.position.set(0.1, -0.15, 0.3);
      var mn = add(g, SPH, M(0x5a3f9a)); mn.scale.set(0.22, 0.14, 0.14);
      var cil = new T.InstancedMesh(new T.CylinderGeometry(0.006, 0.006, 0.12, 4), M(0xe8f5e8), 160), m = new T.Matrix4(), q = new T.Quaternion(), n = V(0, 0, 0);
      for (var i = 0; i < 160; i++) { var u = (i / 160) * Math.PI * 2 * 9, th = Math.acos(1 - 2 * (i + 0.5) / 160); var p = V(Math.cos(th), Math.sin(th) * Math.cos(u), Math.sin(th) * Math.sin(u)); n.copy(p); p.set(p.x * 1.27, p.y * 0.47, p.z * 0.4); q.setFromUnitVectors(V(0, 1, 0), n.normalize()); m.compose(p.add(n.clone().multiplyScalar(0.05)), q, V(1, 1, 1)); cil.setMatrixAt(i, m); }
      g.add(cil); A.cil = cil;
      lab('para', 'Cilia (tiny hairs)', cil, 'Thousands of <b>cilia</b> beat like oars to move the paramecium.', V(-1.1, 0.35, 0), 'L');
      lab('para', 'Oral groove (mouth)', gro, '<b>Oral groove</b>: cilia sweep food in here.', null, 'R');
      lab('para', 'Nucleus', mn, '<b>Nucleus</b> controls the cell.', null, 'L');
      lab('para', 'Slipper-shaped body', bd, 'Paramecium has a fixed <b>slipper</b> shape.', V(1.0, 0.25, 0), 'R');
    },
    chlamy: function (g) {
      var bd = add(g, SPH, M(0x9fd89f, { transparent: true, opacity: 0.55, depthWrite: false })); bd.scale.set(0.7, 0.9, 0.7);
      var ch = add(g, new T.SphereGeometry(1, 32, 16, 0, Math.PI * 2, Math.PI * 0.35, Math.PI * 0.65), M(0x2f9a3a, { side: T.DoubleSide })); ch.scale.set(0.62, 0.82, 0.62);
      var eye = add(g, SPH, M(0xe03a2a)); eye.scale.setScalar(0.08); eye.position.set(0.45, 0.45, 0.3);
      var nuc = add(g, SPH, M(0x5a3f9a)); nuc.scale.setScalar(0.17); nuc.position.y = 0.15;
      A.fl = [-1, 1].map(function (s) { var p = new T.Group(); p.position.y = 0.88; g.add(p); add(p, tubeOf([[0, 0, 0], [s * 0.2, 0.35, 0], [s * 0.5, 0.6, 0.05], [s * 0.8, 0.7, 0]], 0.015), M(0xe0f5e0)); p.s = s; return p; });
      lab('chlamy', 'Chloroplast (green, cup-shaped)', ch, 'The cup-shaped <b>chloroplast</b> holds chlorophyll to make food by photosynthesis.', V(0, -0.6, 0.3), 'L');
      lab('chlamy', 'Eyespot', eye, 'The red <b>eyespot</b> senses light so the cell swims towards it.', null, 'R');
      lab('chlamy', 'Two flagella', A.fl[1], 'Two <b>flagella</b> pull it through water like a swimmer.', V(0.5, 0.6, 0), 'R');
      lab('chlamy', 'Nucleus', nuc, '<b>Nucleus</b> controls the cell.', null, 'L');
    },
    spiro: function (g) {
      var wall = M(0xcfeecf, { transparent: true, opacity: 0.35, depthWrite: false, side: T.DoubleSide }), green = M(0x2f9a3a), cells = [];
      for (var c = 0; c < 4; c++) {
        var x = -1.2 + c * 0.62, cyl = add(g, new T.CylinderGeometry(0.22, 0.22, 0.6, 24, 1, true), wall); cyl.rotation.z = Math.PI / 2; cyl.position.x = x + 0.3; cells.push(cyl);
        var pts = []; for (var i = 0; i <= 40; i++) { var u = i / 40; pts.push([x + 0.02 + u * 0.56, Math.cos(u * Math.PI * 3) * 0.18, Math.sin(u * Math.PI * 3) * 0.18]); }
        add(g, tubeOf(pts, 0.035, 60), green);
        var n = add(g, SPH, M(0x5a3f9a)); n.scale.setScalar(0.05); n.position.set(x + 0.3, 0, 0);
        var wl = add(g, new T.CircleGeometry(0.22, 24), wall); wl.rotation.y = Math.PI / 2; wl.position.x = x;
      }
      lab('spiro', 'Spiral chloroplast', g.children[1], 'Ribbon-like <b>chloroplasts</b> wind in a spiral — that gives Spirogyra its name.', V(0, 0.15, 0.1), 'L');
      lab('spiro', 'One cell of the thread', cells[2], 'Spirogyra is a long <b>thread</b> of cells joined end to end.', V(0, 0.25, 0), 'R');
      lab('spiro', 'Nucleus', g.children[2], '<b>Nucleus</b> in the middle of each cell.', null, 'R');
    },
    virus: function (g) {
      var cp = add(g, new T.IcosahedronGeometry(0.75, 1), M(0xd06a8a, { flatShading: true })); A.vir = g;
      var sp = new T.InstancedMesh(new T.CylinderGeometry(0.03, 0.03, 0.3, 6), M(0xf3c34a), 42), m = new T.Matrix4(), q = new T.Quaternion(), ico = new T.IcosahedronGeometry(1, 1).attributes.position, seen = {}, k = 0, v = V(0, 0, 0);
      for (var i = 0; i < ico.count && k < 42; i++) { v.fromBufferAttribute(ico, i).normalize(); var key = v.x.toFixed(2) + v.y.toFixed(2) + v.z.toFixed(2); if (seen[key]) continue; seen[key] = 1; q.setFromUnitVectors(V(0, 1, 0), v); m.compose(v.clone().multiplyScalar(0.85), q, V(1, 1, 1)); sp.setMatrixAt(k++, m); var tip = add(g, SPH, M(0xf3c34a)); tip.scale.setScalar(0.06); tip.position.copy(v.clone().multiplyScalar(1.0)); }
      sp.count = k; g.add(sp);
      var rna = add(g, tubeOf([[-0.3, -0.2, 0], [0.1, 0.2, 0.2], [0.3, -0.1, -0.1], [-0.1, 0.3, -0.2]], 0.03), M(0x4b2a8a));
      lab('virus', 'Protein coat', cp, 'A <b>protein coat</b> protects the genetic material.', V(-0.5, -0.3, 0.4), 'L');
      lab('virus', 'Spikes', sp, '<b>Spikes</b> latch on to the cells of the host it infects.', V(0.6, 0.7, 0.3), 'R');
      lab('virus', 'Genetic material', rna, 'Viruses carry only <b>genetic material</b> — no cytoplasm, no nucleus. They are not cells.', null, 'L');
    }
  };
  // bread slice for the investigation
  var COL = [];
  function bread(g) {
    var s = new T.Shape(); s.moveTo(-1, -1); s.lineTo(1, -1); s.lineTo(1, 0.35); s.bezierCurveTo(1.25, 0.6, 1.15, 1.05, 0.65, 1.05); s.bezierCurveTo(0.35, 1.25, -0.35, 1.25, -0.65, 1.05); s.bezierCurveTo(-1.15, 1.05, -1.25, 0.6, -1, 0.35); s.lineTo(-1, -1);
    var geo = new T.ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.04, bevelSegments: 2 }); geo.translate(0, -0.1, -0.11);
    var sl = add(g, geo, [M(0xf3dfae, { roughness: 0.95 }), M(0xa86a2c, { roughness: 0.8 })]); A.slice = sl;
    var fuzz = new T.InstancedMesh(SPH, M(0x9fb39a, { roughness: 1 }), 46), dots = new T.InstancedMesh(SPH, M(0x1f1f1f), 46 * 6); g.add(fuzz); g.add(dots); A.fuzz = fuzz; A.dots = dots;
    var sd = 0; for (var i = 0; i < 46; i++) { var x, y; do { sd++; x = (Math.sin(sd * 12.9898) * 43758.5453) % 1; y = (Math.sin(sd * 78.233) * 12345.678) % 1; x = Math.abs(x) * 1.9 - 0.95; y = Math.abs(y) * 2.05 - 1.05; } while (y > 0.25 + 0.75 * Math.sqrt(Math.max(0, 1 - x * x)) || false); COL.push([x, y]); }
    var sporeAir = new T.InstancedMesh(SPH, M(0x445544, { transparent: true, opacity: 0.7 }), 40); g.add(sporeAir); A.air = sporeAir;
    lab('bread', 'Mould colony', fuzz, 'Each fuzzy patch is a <b>colony</b> that grew from one spore. Black dots are new spore cases.', null, 'R');
    lab('bread', 'Bread (food for mould)', sl, 'Bread gives the mould <b>food</b>. Moist bread also gives it <b>water</b>.', V(-0.7, -0.75, 0.12), 'L');
    lab('bread', 'Spores floating in air', sporeAir, 'Mould <b>spores</b> are everywhere in the air. Sealed bread never gets them.', null, 'L');
  }
  var mm4 = null;
  Viewer3D({
    aria: '3D model of the selected microorganism',
    scene: function (TH, root) {
      T = TH; SPH = new T.SphereGeometry(1, 24, 16); mm4 = new T.Matrix4();
      MIC.forEach(function (m) { G[m.k] = new T.Group(); root.add(G[m.k]); B[m.k](G[m.k]); });
      G.bread = new T.Group(); root.add(G.bread); bread(G.bread);
    },
    frame: function (t) {
      var inv = !$('investigate').hidden, i;
      Object.keys(G).forEach(function (k) { G[k].visible = false; });
      if (inv) {
        var c = cond(), cov = cover(c.T, c.m, c.e, c.d), n = cov <= 0.3 ? 0 : Math.min(46, Math.ceil(1 + cov * 0.45)), rad = 0.05 + 0.22 * Math.sqrt(cov / 100), k = 0;
        G.bread.visible = true; G.bread.rotation.x = -0.35; G.bread.scale.setScalar(1);
        for (i = 0; i < 46; i++) {
          var r = i < n ? rad * (0.7 + 0.5 * ((i * 7) % 5) / 5) * Math.min(1, (n - i) / 3 + 0.4) : 0, p = COL[i];
          mm4.makeScale(r, r, Math.max(0.001, r * 0.35)); mm4.setPosition(p[0], p[1] - 0.1, 0.14); A.fuzz.setMatrixAt(i, mm4);
          for (var j = 0; j < 6; j++) { var a = j * 1.05 + i, rr = r * 0.55 * ((j % 3) + 1) / 3, ds = cov > 15 ? r * 0.12 : 0; mm4.makeScale(ds, ds, ds); mm4.setPosition(p[0] + Math.cos(a) * rr, p[1] - 0.1 + Math.sin(a) * rr, 0.14 + r * 0.3); A.dots.setMatrixAt(k++, mm4); }
        }
        A.fuzz.instanceMatrix.needsUpdate = A.dots.instanceMatrix.needsUpdate = true;
        A.fuzz.material.color.setHSL(0.3, 0.15 - 0.08 * cov / 100, 0.7 - 0.25 * cov / 100);
        for (i = 0; i < 40; i++) { var u = (t * 0.05 + i / 40) % 1, x = Math.sin(i * 3.7 + t * 0.3) * 1.3, y = 1.6 - u * 2.6, z = 0.6 + Math.cos(i * 1.3) * 0.4, s = c.e ? 0.018 : 0; mm4.makeScale(s, s, s); mm4.setPosition(x, y, z); A.air.setMatrixAt(i, mm4); }
        A.air.instanceMatrix.needsUpdate = true;
        var lb = LBL.bread.filter(function (l, ix) { return ix === 1 || (ix === 0 && n > 0) || (ix === 2 && c.e); });
        if (n > 0) lb[0].off = V(COL[0][0], COL[0][1] - 0.1, 0.14).sub(V(0, 0, 0)), lb[0].obj = A.slice;
        return { title: 'Bread mould · ' + c.T + ' °C · ' + (c.m === 1 ? 'moist' : 'dry') + (c.e ? '' : ' · sealed') + ' · day ' + c.d + ' · ' + cov.toFixed(0) + '% covered', size: 2.9, labels: lb };
      }
      var m = MIC[+$('mic').value], g = MAG[+$('mag').value], v = seen(m, g[0]), s = Math.max(0.012, v.s);
      var grp = G[m.k]; grp.visible = true; grp.scale.setScalar(s);
      // animation
      if (m.k === 'rod' && A.flag) A.flag.rotation.y = t * 8;
      if (m.k === 'spiral') A.spin.rotation.x = t * 3;
      if (m.k === 'yeast') { var b = 0.08 + 0.18 * ((t * 0.15) % 1); A.bud.scale.setScalar(b); A.bud.position.y = 0.6 + b; }
      if (m.k === 'chlamy') A.fl.forEach(function (f) { f.rotation.z = f.s * 0.5 * Math.sin(t * 6); });
      if (m.k === 'virus') A.vir.rotation.y = t * 0.3;
      if (m.k === 'para') A.cil.rotation.x = 0.05 * Math.sin(t * 10);
      if (m.k === 'amoeba') { var P = A.amoeba.mesh.geometry.attributes.position, bs = A.amoeba.base; for (i = 0; i < P.count; i++) { var x0 = bs[i * 3], y0 = bs[i * 3 + 1], z0 = bs[i * 3 + 2], f = 1 + 0.18 * Math.sin(x0 * 3 + t * 1.2) * Math.cos(y0 * 2 - t) + 0.45 * Math.pow(Math.max(0, x0), 6) * (0.6 + 0.4 * Math.sin(t * 0.8)) + 0.25 * Math.pow(Math.max(0, -y0 * 0.7 - x0 * 0.7), 5); P.setXYZ(i, x0 * f, y0 * f * 0.75, z0 * f * 0.55); } P.needsUpdate = true; A.amoeba.mesh.geometry.computeVertexNormals(); }
      if (m.k === 'mould') { for (i = 0; i < 30; i++) { var uu = (t * 0.12 + i / 30) % 1, sx = A.sporeFrom.x + Math.sin(i * 2.3) * uu * 1.2, sy = A.sporeFrom.y + uu * 1.0, sz = A.sporeFrom.z + Math.cos(i * 1.7) * uu * 0.6, ss = 0.025; mm4.makeScale(ss, ss, ss); mm4.setPosition(sx, sy, sz); A.spores.setMatrixAt(i, mm4); } A.spores.instanceMatrix.needsUpdate = true; }
      var title = m.name + ' · ' + g[1] + (v.app < 0.1 ? ' · too small to see' : '');
      return { title: title, size: 2.9, labels: v.s >= 0.3 ? (LBL[m.k] || []).map(function (l) { return { text: l.text, obj: l.obj, info: l.info, side: l.side, off: l.off ? l.off.clone().multiplyScalar(s) : null }; }) : [] };
    }
  });
})();
