/* Causes and types of disease: communicable (germs + how they spread) vs non-communicable. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var ROUTE = { air: 'Air (coughs and sneezes)', water: 'Contaminated water', food: 'Contaminated food (flies)', insect: 'Insect bite (mosquito)', contact: 'Touch / shared items', none: 'Does not spread' };
  var D = [
    { n: 'Common cold', t: 'C', germ: 'virus', r: 'air', cause: 'Virus', note: 'Spreads through droplets when an infected person coughs or sneezes.' },
    { n: 'Tuberculosis (TB)', t: 'C', germ: 'bact', r: 'air', cause: 'Bacteria', note: 'Spreads through the air; affects mainly the lungs. Preventable with the BCG vaccine.' },
    { n: 'Cholera', t: 'C', germ: 'bact', r: 'water', cause: 'Bacteria', note: 'Spreads through water contaminated with sewage.' },
    { n: 'Typhoid', t: 'C', germ: 'bact', r: 'food', cause: 'Bacteria', note: 'Spreads through contaminated food and water; flies carry germs to food.' },
    { n: 'Malaria', t: 'C', germ: 'proto', r: 'insect', cause: 'Protozoa (Plasmodium)', note: 'Spread by the bite of the female Anopheles mosquito.' },
    { n: 'Dengue', t: 'C', germ: 'virus', r: 'insect', cause: 'Virus', note: 'Spread by the Aedes mosquito, which breeds in clean stagnant water.' },
    { n: 'Ringworm', t: 'C', germ: 'fungus', r: 'contact', cause: 'Fungus', note: 'Spreads by touching infected skin or sharing towels and combs.' },
    { n: 'Scurvy', t: 'N', germ: 'none', r: 'none', cause: 'Lack of vitamin C (deficiency)', note: 'Caused by too little fresh fruit and vegetables. Bleeding gums. It does not spread.' },
    { n: 'Night blindness', t: 'N', germ: 'none', r: 'none', cause: 'Lack of vitamin A (deficiency)', note: 'Difficulty seeing in dim light; prevented by carrots, leafy greens, milk.' },
    { n: 'Goitre', t: 'N', germ: 'none', r: 'none', cause: 'Lack of iodine (deficiency)', note: 'Swelling in the neck; prevented by iodised salt.' },
    { n: 'Type 2 diabetes', t: 'N', germ: 'none', r: 'none', cause: 'Lifestyle and family history', note: 'Body cannot control blood sugar well; linked to inactivity and unhealthy diet.' }
  ];
  $('dis').innerHTML = D.map(function (d, i) { return '<option value="' + i + '">' + d.n + '</option>'; }).join('');
  function update() {
    var d = D[+$('dis').value];
    $('r1').textContent = d.t === 'C' ? 'Communicable (infectious)' : 'Non-communicable'; $('r2').textContent = d.cause; $('r3').textContent = ROUTE[d.r]; $('r4').textContent = d.t === 'C' ? 'Yes — person to person or via carriers' : 'No';
    $('state').textContent = d.note;
    $('equation').textContent = d.t === 'C' ? 'Germ (' + d.cause.split(' (')[0].toLowerCase() + ') + route (' + ROUTE[d.r].split(' (')[0].toLowerCase() + ') → new person infected' : 'Cause inside the body or diet — no germ, no spreading';
    $('insight').innerHTML = d.t === 'C' ? '<strong>Communicable diseases</strong> are caused by <strong>pathogens</strong> (disease-causing microbes: viruses, bacteria, protozoa, fungi) and spread from one person to another through air, water, food, insects or touch.' : '<strong>Non-communicable diseases</strong> are not caused by germs and <strong>do not spread</strong>. They can come from a lack of nutrients (deficiency diseases), lifestyle, or changes in the body.';
  }
  // ---------- sorting quiz ----------
  var order = [], idx = 0, log = [];
  function shuffle() { order = D.map(function (_, i) { return i; }); for (var i = order.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = order[i]; order[i] = order[j]; order[j] = x; } idx = 0; }
  function cur() { return D[order[idx % order.length]]; }
  function show() { $('item').textContent = cur().n; }
  function render() {
    var b = $('trials'); b.textContent = '';
    if (!log.length) { var c = b.insertRow().insertCell(); c.colSpan = 4; c.textContent = 'No answers yet'; $('score').textContent = ''; return; }
    log.forEach(function (r, i) { var tr = b.insertRow(); [r.n, (r.gt === 'C' ? 'Comm.' : 'Non-comm.') + ', ' + ROUTE[r.gr].split(' (')[0], (r.t === 'C' ? 'Comm.' : 'Non-comm.') + ', ' + ROUTE[r.r].split(' (')[0], r.ok ? '✓' : '✗'].forEach(function (x) { tr.insertCell().textContent = x; }); tr.cells[3].style.color = r.ok ? '#138a4b' : '#dc143c'; });
    $('score').textContent = 'Correct: ' + log.filter(function (r) { return r.ok; }).length + ' of ' + log.length;
  }
  $('record').addEventListener('click', function () {
    var d = cur(), gt = $('gtype').value, gr = $('groute').value, ok = gt === d.t && gr === d.r;
    log.push({ n: d.n, t: d.t, r: d.r, gt: gt, gr: gr, ok: ok });
    $('feedback').textContent = (ok ? 'Correct! ' : 'Not quite. ') + d.n + ' is ' + (d.t === 'C' ? 'communicable — caused by ' + d.cause.toLowerCase() + ', spread by ' + ROUTE[d.r].toLowerCase() : 'non-communicable — ' + d.cause.toLowerCase() + '. It does not spread') + '.';
    idx++; show(); render();
  });
  $('next').addEventListener('click', function () { idx++; show(); });
  $('clear').addEventListener('click', function () { log = []; shuffle(); show(); render(); });
  $('gtype').addEventListener('change', function () { if (this.value === 'N') $('groute').value = 'none'; });
  $('dis').addEventListener('change', update);
  document.querySelectorAll('[data-page]').forEach(function (b) { b.addEventListener('click', function () { document.querySelectorAll('[data-page]').forEach(function (t) { t.setAttribute('aria-selected', t === b ? 'true' : 'false'); }); document.querySelectorAll('.lab').forEach(function (p) { p.hidden = p.id !== b.dataset.page; }); }); });
  shuffle(); show(); render(); update();

  // ================= 3D =================
  var T, host, src = {}, germs = {}, curves = {}, mos, wing = [], noSpread, plateFood, bowl, mm;
  function V(x, y, z) { return new T.Vector3(x, y, z); }
  Viewer3D({
    aria: '3D scene showing how a disease reaches a person',
    hint: 'Pick a disease. Communicable germs travel along their route to the person in the middle.',
    scene: function (TH, root) {
      T = TH; mm = new T.Matrix4(); var M = function (c, o) { return new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.55 }, o || {})); };
      var floor = new T.Mesh(new T.CylinderGeometry(2.1, 2.1, 0.04, 48), M(0x2a4a72)); floor.position.y = -1.02; root.add(floor);
      host = Person3D(T, { shirt: 0xe0763a }); host.position.set(0, -1, 0); root.add(host);
      var snz = Person3D(T, { shirt: 0x7a5fc0, skin: 0xc68a5c, hair: 0x111111, scale: 0.9 }); snz.position.set(-1.35, -1, 0.3); snz.rotation.y = 0.9; root.add(snz); src.air = snz;
      var table = new T.Mesh(new T.CylinderGeometry(0.32, 0.32, 0.04, 28), M(0x8a5a2a)); table.position.set(1.25, -0.45, 0.35); root.add(table);
      var leg = new T.Mesh(new T.CylinderGeometry(0.04, 0.04, 0.55, 10), M(0x6a4420)); leg.position.set(1.25, -0.73, 0.35); root.add(leg);
      var glass = new T.Group(); glass.position.set(1.12, -0.32, 0.45); root.add(glass);
      glass.add(new T.Mesh(new T.CylinderGeometry(0.07, 0.06, 0.22, 16, 1, true), M(0xffffff, { transparent: true, opacity: 0.35, side: T.DoubleSide, depthWrite: false })));
      var w = new T.Mesh(new T.CylinderGeometry(0.064, 0.055, 0.16, 16), M(0x8fae6a, { transparent: true, opacity: 0.85 })); w.position.y = -0.02; glass.add(w); src.water = glass;
      var plate = new T.Mesh(new T.CylinderGeometry(0.14, 0.11, 0.025, 24), M(0xffffff)); plate.position.set(1.36, -0.41, 0.22); root.add(plate);
      plateFood = new T.Mesh(new T.SphereGeometry(0.08, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), M(0xe8c070)); plateFood.position.set(1.36, -0.4, 0.22); root.add(plateFood); src.food = plate;
      var fly = new T.Mesh(new T.SphereGeometry(0.025, 10, 8), M(0x111111)); root.add(fly); src.fly = fly;
      mos = new T.Group(); root.add(mos); src.insect = mos;
      var mb = new T.Mesh(new T.CapsuleGeometry ? new T.CapsuleGeometry(0.012, 0.08, 4, 8) : new T.CylinderGeometry(0.012, 0.012, 0.1, 6), M(0x333333)); mb.rotation.z = Math.PI / 2; mos.add(mb);
      [-1, 1].forEach(function (s) { var wg = new T.Mesh(new T.PlaneGeometry(0.08, 0.03), M(0xddeeff, { transparent: true, opacity: 0.6, side: T.DoubleSide })); wg.position.set(0, 0.02, s * 0.04); mos.add(wg); wing.push(wg); });
      for (var i = 0; i < 3; i++) { var lg = new T.Mesh(new T.CylinderGeometry(0.003, 0.003, 0.08, 4), M(0x222222)); lg.position.set(-0.02 + i * 0.02, -0.04, 0); mos.add(lg); }
      var towel = new T.Mesh(new T.BoxGeometry(0.4, 0.5, 0.02), M(0x4aa0e0)); towel.position.set(-0.95, -0.35, -0.75); towel.rotation.y = 0.5; root.add(towel); src.contact = towel;
      bowl = new T.Group(); bowl.position.set(1.25, -0.4, -0.55); root.add(bowl);
      bowl.add(new T.Mesh(new T.SphereGeometry(0.18, 20, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M(0xd0d8e8, { side: T.DoubleSide })));
      // germs
      var mk = {
        virus: function () { var g = new T.Group(); g.add(new T.Mesh(new T.IcosahedronGeometry(0.03, 0), M(0xd06a8a, { flatShading: true }))); for (var k = 0; k < 6; k++) { var s = new T.Mesh(new T.SphereGeometry(0.008, 6, 4), M(0xf3c34a)); s.position.setFromSphericalCoords(0.038, (k % 3) * 1.05 + 0.5, k * 1.1); g.add(s); } return g; },
        bact: function () { var g = new T.Group(), b = new T.Mesh(new T.CapsuleGeometry ? new T.CapsuleGeometry(0.014, 0.04, 4, 8) : new T.CylinderGeometry(0.014, 0.014, 0.06, 8), M(0x8ccf5a)); b.rotation.z = 1.2; g.add(b); return g; },
        proto: function () { var g = new T.Group(), b = new T.Mesh(new T.SphereGeometry(0.03, 12, 8), M(0xa0b8ff, { transparent: true, opacity: 0.85 })); b.scale.set(1.4, 0.8, 0.8); g.add(b); return g; },
        fungus: function () { var g = new T.Group(); g.add(new T.Mesh(new T.SphereGeometry(0.022, 10, 8), M(0x9b8a6a))); return g; }
      };
      Object.keys(mk).forEach(function (k) { germs[k] = []; for (var j = 0; j < 10; j++) { var g = mk[k](); g.visible = false; root.add(g); germs[k].push(g); } });
      var face = V(0, 0.55, 0.14);
      curves.air = new T.CatmullRomCurve3([V(-1.2, 0.4, 0.45), V(-0.7, 0.6, 0.4), V(-0.3, 0.6, 0.3), face]);
      curves.water = new T.CatmullRomCurve3([V(1.12, -0.25, 0.45), V(0.8, 0.0, 0.5), V(0.35, 0.4, 0.35), face]);
      curves.food = new T.CatmullRomCurve3([V(1.36, -0.35, 0.22), V(0.9, 0.1, 0.4), V(0.4, 0.45, 0.3), face]);
      curves.insect = new T.CatmullRomCurve3([V(0.5, 0.6, 0.6), V(0.3, 0.2, 0.3), V(-0.25, 0.05, 0.12)]);
      curves.contact = new T.CatmullRomCurve3([V(-0.95, -0.3, -0.7), V(-0.6, -0.1, -0.3), V(-0.3, 0.1, 0.05)]);
      noSpread = new T.Mesh(new T.TorusGeometry(0.55, 0.025, 8, 48), M(0x3fbf6a, { emissive: 0x114422, transparent: true, opacity: 0.7 })); noSpread.rotation.x = Math.PI / 2; noSpread.position.set(0, -0.98, 0); root.add(noSpread);
    },
    frame: function (t) {
      var inv = !$('investigate').hidden, d = inv ? cur() : D[+$('dis').value], k;
      if (inv) { var hide = true; } // quiz: show the route the student picked
      var route = inv ? $('groute').value : d.r, germ = inv ? 'none' : d.germ;
      if (inv && route !== 'none') germ = route === 'insect' ? 'proto' : route === 'contact' ? 'fungus' : route === 'air' ? 'virus' : 'bact';
      Object.keys(germs).forEach(function (g) { germs[g].forEach(function (m, j) { m.visible = g === germ && route !== 'none'; if (!m.visible) return; var u = (t * 0.25 + j / 10) % 1; m.position.copy(curves[route].getPointAt(u)); m.rotation.set(t * 2 + j, t + j, 0); var s = route === 'insect' && u > 0.85 ? 1 : 2; m.scale.setScalar(s); }); });
      // sneezer
      var sn = route === 'air' ? Math.max(0, 1 - ((t % 2.5) / 0.35)) : 0;
      src.air.pose({ armR: route === 'air' ? [-0.9 * (1 - sn) - 0.6, 0.2, -1.6] : null, nod: 0.25 * sn });
      // fly circling food
      src.fly.visible = route === 'food'; src.fly.position.set(1.36 + Math.cos(t * 5) * 0.18, -0.25 + Math.sin(t * 9) * 0.04, 0.22 + Math.sin(t * 5) * 0.18);
      // mosquito
      mos.visible = route === 'insect'; var mu = (t * 0.2) % 1; mos.position.copy(mu < 0.6 ? V(0.5 + Math.cos(t * 2) * 0.4, 0.7 + Math.sin(t * 3) * 0.1, 0.6 + Math.sin(t * 2) * 0.3) : curves.insect.getPointAt((mu - 0.6) / 0.4)); wing.forEach(function (w, i) { w.rotation.x = (i ? 1 : -1) * Math.sin(t * 60) * 0.6; });
      src.water.children[1].material.color.setHex(route === 'water' ? 0x8fae6a : 0x6fc0ff);
      host.pose({ armL: route === 'contact' ? [-0.3, 0.6, -0.4] : null, slump: !inv && d.t === 'C' ? 0.35 : 0, smile: !inv && d.t === 'N' ? 0 : -0.2 });
      noSpread.visible = route === 'none'; noSpread.scale.setScalar(1 + 0.04 * Math.sin(t * 3));
      bowl.visible = !inv && d.t === 'N' && /vitamin|iodine/.test(d.cause);
      var L = [];
      if (route !== 'none') L.push({ text: inv ? 'Your route: ' + ROUTE[route] : ROUTE[route], obj: route === 'insect' ? mos : route === 'food' ? src.food : src[route], side: route === 'air' || route === 'contact' ? 'L' : 'R', info: '<b>Route of spread</b>: how the germ gets from its source to a new person.' });
      if (germ !== 'none' && route !== 'none') L.push({ text: inv ? 'Germ travelling' : 'Germ: ' + d.cause, obj: germs[germ][3], side: route === 'air' || route === 'contact' ? 'L' : 'R', info: '<b>Pathogen</b>: a microbe that causes disease — a virus, bacterium, protozoan or fungus.' });
      if (route === 'none') L.push({ text: 'No germ — does not spread', obj: noSpread, side: 'L', info: '<b>Non-communicable</b> diseases are not caused by germs, so they cannot pass from person to person.' });
      if (bowl.visible) L.push({ text: 'Missing nutrient in diet', obj: bowl, side: 'R', info: 'An empty bowl stands for a diet <b>lacking</b> a vitamin or mineral — the cause of a <b>deficiency disease</b>.' });
      L.push({ text: inv ? 'Person' : d.n + (d.t === 'C' ? ' (communicable)' : ' (non-communicable)'), obj: host.parts.head, side: 'L', off: V(0, 0.2, 0), info: d.note });
      return { title: inv ? 'Sort: ' + d.n + ' — what type, and how does it spread?' : d.n + ' · ' + (d.t === 'C' ? 'communicable' : 'non-communicable'), size: 3.1, labels: L };
    }
  });
})();
