/* Prevention and control of disease: a village of 100 people, a disease that spreads by one route,
   and prevention measures. A simple, seeded day-by-day model (S -> I -> R). */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var N = 100, COLS = 10, DAYS = 40, SICK = 6;
  var DIS = {
    flu: { n: 'Flu (spreads through air)', route: 'air', vac: true },
    cholera: { n: 'Cholera (spreads through dirty water)', route: 'water', vac: true },
    malaria: { n: 'Malaria (spread by mosquitoes)', route: 'insect', vac: true }
  };
  var MEAS = [
    { k: 'mask', n: 'Handwashing, masks, covering coughs', hit: { air: 0.65, water: 0.15, insect: 0 } },
    { k: 'water', n: 'Clean (boiled / chlorinated) water, toilets', hit: { air: 0, water: 0.9, insect: 0 } },
    { k: 'net', n: 'Mosquito nets, no stagnant water', hit: { air: 0, water: 0, insect: 0.9 } },
    { k: 'iso', n: 'Sick people rest at home (isolation)', hit: { air: 0.5, water: 0.2, insect: 0.25 } }
  ];
  function rnd(seed) { return function () { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }; }
  function params(p) { var o = { d: $(p + 'dis').value, vac: +$(p + 'vac').value }; MEAS.forEach(function (m) { o[m.k] = $(p + m.k).checked; }); return o; }
  var cache = {};
  function sim(o) {
    var key = JSON.stringify(o); if (cache[key]) return cache[key];
    var r = rnd(12345), route = DIS[o.d].route, st = [], day = [], series = [], i, j;
    for (i = 0; i < N; i++) { st.push(r() < o.vac / 100 ? 'V' : 'S'); day.push(0); }
    [44, 55, 12].forEach(function (x) { st[x] = 'I'; day[x] = 0; });
    var red = 1; MEAS.forEach(function (m) { if (o[m.k]) red *= 1 - m.hit[route]; });
    var hist = [st.slice()];
    for (var d = 1; d <= DAYS; d++) {
      var nI = st.filter(function (s) { return s === 'I'; }).length, frac = nI / N, nxt = st.slice();
      for (i = 0; i < N; i++) {
        if (st[i] === 'I') { day[i]++; if (day[i] >= SICK) nxt[i] = 'R'; continue; }
        if (st[i] !== 'S') continue;
        var p = 0;
        if (route === 'air') { var x = i % COLS, y = Math.floor(i / COLS), c = 0; for (var dx = -1; dx <= 1; dx++) for (var dy = -1; dy <= 1; dy++) { var xx = x + dx, yy = y + dy; if ((dx || dy) && xx >= 0 && yy >= 0 && xx < COLS && yy < COLS && st[yy * COLS + xx] === 'I') c++; } p = 1 - Math.pow(1 - 0.1 * red, c); }
        else if (route === 'water') p = Math.min(0.9, 1.6 * frac) * red;
        else p = Math.min(0.9, 1.1 * frac) * red;
        if (r() < p) { nxt[i] = 'I'; day[i] = 0; }
      }
      st = nxt; hist.push(st.slice());
    }
    hist.forEach(function (h) { series.push(h.filter(function (s) { return s === 'I'; }).length); });
    var ever = hist[DAYS].filter(function (s) { return s === 'I' || s === 'R'; }).length, peak = Math.max.apply(null, series), peakDay = series.indexOf(peak);
    return (cache[key] = { hist: hist, series: series, ever: ever, peak: peak, peakDay: peakDay, red: red, route: route });
  }
  var playing = { explore: false }, dayF = 0;
  function outs(p) { $(p + 'vacout').textContent = $(p + 'vac').value + '%'; if ($(p + 'dayout')) $(p + 'dayout').textContent = 'Day ' + $(p + 'day').value; }
  function update() {
    outs(''); var o = params(''), s = sim(o), d = +$('day').value, h = s.hist[d];
    var c = { S: 0, I: 0, R: 0, V: 0 }; h.forEach(function (x) { c[x]++; });
    $('r1').textContent = c.I + ' people'; $('r2').textContent = s.ever + ' of 100'; $('r3').textContent = s.peak + ' on day ' + s.peakDay; $('r4').textContent = c.V + ' people';
    $('state').textContent = s.ever <= 25 ? 'Outbreak controlled' : s.ever <= 60 ? 'Outbreak slowed' : 'Large outbreak';
    $('equation').textContent = 'Chance of passing on the germ × ' + s.red.toFixed(2) + ' (from the measures for ' + s.route + ')';
    var used = MEAS.filter(function (m) { return o[m.k]; }), wrong = used.filter(function (m) { return m.hit[s.route] === 0; });
    $('insight').innerHTML = 'Diseases are prevented by <strong>breaking the route</strong> the germ uses, and by <strong>vaccination</strong> (immunisation), which protects people before they meet the germ. ' + (wrong.length ? 'Notice: <strong>' + wrong.map(function (m) { return m.n.split(',')[0].toLowerCase(); }).join(', ') + '</strong> does not help much against a disease spread by ' + s.route + '. ' : '') + (o.vac >= 70 ? 'With most people vaccinated, even unvaccinated people are protected — this is <strong>herd immunity</strong>.' : '');
  }
  var log = [], cols = ['#dc143c', '#1f74d6', '#138a4b', '#b06d00', '#7b3fa0', '#0a7f8a'];
  function render() {
    var b = $('trials'); b.textContent = '';
    if (!log.length) { var c = b.insertRow().insertCell(); c.colSpan = 5; c.textContent = 'No trials yet'; return; }
    log.forEach(function (r, i) { var tr = b.insertRow(); [i + 1, r.o.d, r.o.vac + '%', MEAS.filter(function (m) { return r.o[m.k]; }).map(function (m) { return m.k; }).join(', ') || 'none', r.s.ever].forEach(function (x) { tr.insertCell().textContent = String(x); }); tr.cells[0].style.color = cols[i % cols.length]; tr.cells[0].style.fontWeight = '800'; });
  }
  function drawGraph() {
    var cv = $('investigation'), r = cv.getBoundingClientRect(); if (!r.width || !r.height) return;
    var dp = Math.min(devicePixelRatio || 1, 2), w = r.width, h = r.height; cv.width = w * dp; cv.height = h * dp;
    var g = cv.getContext('2d'); g.setTransform(dp, 0, 0, dp, 0, 0); g.font = '11px system-ui';
    var L = 32, R = w - 10, T0 = 10, B = h - 28, X = function (d) { return L + d / DAYS * (R - L); }, Y = function (v) { return B - v / 60 * (B - T0); };
    g.strokeStyle = '#dce4ee'; g.fillStyle = '#63758b';
    for (var v = 0; v <= 60; v += 20) { g.beginPath(); g.moveTo(L, Y(v)); g.lineTo(R, Y(v)); g.stroke(); g.textAlign = 'right'; g.fillText(v, L - 4, Y(v) + 4); }
    for (var d = 0; d <= DAYS; d += 10) { g.textAlign = 'center'; g.fillText(d, X(d), B + 14); } g.fillText('Day — number of people ill', (L + R) / 2, B + 26);
    function line(s, col, dash) { g.strokeStyle = col; g.lineWidth = 2; g.setLineDash(dash || []); g.beginPath(); s.series.forEach(function (v, d) { if (d) g.lineTo(X(d), Y(v)); else g.moveTo(X(d), Y(v)); }); g.stroke(); g.setLineDash([]); }
    log.forEach(function (r, i) { line(r.s, cols[i % cols.length]); });
    line(sim(params('i')), '#8899aa', [4, 4]);
  }
  $('record').addEventListener('click', function () {
    var o = params('i'), s = sim(o); log.push({ o: o, s: s }); render(); drawGraph();
    $('feedback').textContent = DIS[o.d].n.split(' (')[0] + ': ' + s.ever + ' of 100 people fell ill (peak ' + s.peak + ' on day ' + s.peakDay + '). ' + (s.ever <= 25 ? 'The measures matched the route — the outbreak stayed small.' : 'Try measures that block how this disease spreads, or more vaccination.');
  });
  $('clear').addEventListener('click', function () { log = []; render(); drawGraph(); });
  $('play').addEventListener('click', function () { if (+$('day').value >= DAYS) $('day').value = 0; playing.explore = !playing.explore; this.textContent = playing.explore ? 'Pause' : 'Play days'; dayF = +$('day').value; });
  ['dis', 'vac', 'day'].concat(MEAS.map(function (m) { return m.k; })).forEach(function (k) { $(k).addEventListener('input', update); $(k).addEventListener('change', update); var e = $('i' + k); if (e) { e.addEventListener('input', function () { outs('i'); drawGraph(); }); e.addEventListener('change', function () { outs('i'); drawGraph(); }); } });
  $('day').addEventListener('input', function () { playing.explore = false; $('play').textContent = 'Play days'; });
  document.querySelectorAll('[data-page]').forEach(function (b) { b.addEventListener('click', function () { document.querySelectorAll('[data-page]').forEach(function (t) { t.setAttribute('aria-selected', t === b ? 'true' : 'false'); }); document.querySelectorAll('.lab').forEach(function (p) { p.hidden = p.id !== b.dataset.page; }); drawGraph(); }); });
  addEventListener('resize', drawGraph);
  update(); outs('i'); render();

  // ================= 3D =================
  var vil, MK = [], T, bodies, heads, masks, mosq, tank, tankWater, nets, col = new (window.THREE ? THREE.Color : Object)(), mm, lastT = 0, SPC = 0.32;
  var C = { S: 0x5aa0ff, I: 0xff3b3b, R: 0x3fbf6a, V: 0xffc20e };
  function xy(i) { return [(i % COLS - 4.5) * SPC, (Math.floor(i / COLS) - 4.5) * SPC]; }
  Viewer3D({
    aria: '3D village of 100 people showing who is healthy, ill, recovered or vaccinated',
    hint: 'Blue = can catch it · Red = ill · Green = recovered · Gold = vaccinated. Press Play days.',
    scene: function (TH, root) {
      T = TH; mm = new T.Matrix4(); vil = new T.Group(); vil.rotation.x = 0.55; root.add(vil); var M = function (c, o) { return new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.55 }, o || {})); };
      var ground = new T.Mesh(new T.BoxGeometry(3.6, 0.06, 3.6), M(0x3d6b3a)); ground.position.y = -0.03; vil.add(ground);
      bodies = new T.InstancedMesh(new T.CylinderGeometry(0.06, 0.075, 0.22, 12), M(0xffffff), N); heads = new T.InstancedMesh(new T.SphereGeometry(0.055, 14, 10), M(0xe0ac84), N);
      masks = new T.InstancedMesh(new T.BoxGeometry(0.06, 0.03, 0.02), M(0xffffff), N);
      for (var i = 0; i < N; i++) { var p = xy(i); mm.makeTranslation(p[0], 0.11, p[1]); bodies.setMatrixAt(i, mm); mm.makeTranslation(p[0], 0.27, p[1]); heads.setMatrixAt(i, mm); mm.makeTranslation(p[0], 0.255, p[1] + 0.05); masks.setMatrixAt(i, mm); bodies.setColorAt(i, col.setHex(C.S)); }
      vil.add(bodies); vil.add(heads); vil.add(masks);
      tank = new T.Group(); tank.position.set(-1.95, 0, 0); vil.add(tank);
      var tk = new T.Mesh(new T.CylinderGeometry(0.2, 0.2, 0.35, 24, 1, true), M(0x9aa6b8, { side: T.DoubleSide })); tk.position.y = 0.18; tank.add(tk);
      tankWater = new T.Mesh(new T.CylinderGeometry(0.19, 0.19, 0.3, 24), M(0x5ab4ff, { transparent: true, opacity: 0.85 })); tankWater.position.y = 0.16; tank.add(tankWater);
      mosq = new T.InstancedMesh(new T.SphereGeometry(0.018, 6, 4), M(0x111111), 60); vil.add(mosq);
      nets = new T.InstancedMesh(new T.SphereGeometry(0.13, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), M(0xffffff, { transparent: true, opacity: 0.18, depthWrite: false }), N);
      for (i = 0; i < N; i++) { var q = xy(i); mm.makeTranslation(q[0], 0.02, q[1]); mm.scale(new T.Vector3(1, 2.4, 1)); nets.setMatrixAt(i, mm); } vil.add(nets); for (i = 0; i < 4; i++) { var o3 = new T.Object3D(); vil.add(o3); MK.push(o3); }
    },
    frame: function (t) {
      var inv = !$('investigate').hidden, o = params(inv ? 'i' : ''), s = sim(o), dt = Math.min(0.1, t - lastT); lastT = t;
      if (!inv && playing.explore) { dayF += dt * 2.5; if (dayF >= DAYS) { dayF = DAYS; playing.explore = false; $('play').textContent = 'Play days'; } if (Math.floor(dayF) !== +$('day').value) { $('day').value = Math.floor(dayF); update(); } }
      var d = inv ? DAYS : +$('day').value, h = s.hist[d], route = s.route;
      for (var i = 0; i < N; i++) { bodies.setColorAt(i, col.setHex(C[h[i]])); var p = xy(i), ill = h[i] === 'I', lay = ill && o.iso; mm.makeTranslation(p[0], lay ? 0.06 : 0.11, p[1]); if (lay) mm.multiply(new T.Matrix4().makeRotationX(Math.PI / 2)); bodies.setMatrixAt(i, mm); mm.makeTranslation(p[0], lay ? 0.06 : 0.27 + (ill ? 0.01 * Math.sin(t * 6 + i) : 0), p[1] + (lay ? 0.16 : 0)); heads.setMatrixAt(i, mm); }
      bodies.instanceColor.needsUpdate = true; bodies.instanceMatrix.needsUpdate = true; heads.instanceMatrix.needsUpdate = true;
      masks.visible = o.mask; nets.visible = o.net && route === 'insect';
      tank.visible = route === 'water'; var frac = h.filter(function (x) { return x === 'I'; }).length / N;
      tankWater.material.color.setHex(o.water ? 0x5ab4ff : frac > 0.03 ? 0x8a8a4a : 0x5ab4ff);
      var nm = route === 'insect' ? Math.round(60 * (o.net ? 0.2 : 1) * Math.min(1, 0.3 + frac * 4)) : 0;
      for (i = 0; i < 60; i++) { var sc = i < nm ? 1 : 0; mm.makeScale(sc, sc, sc); mm.setPosition(Math.sin(i * 7.1 + t * 0.9) * 1.6, 0.5 + 0.25 * Math.sin(i * 3.3 + t * 2), Math.cos(i * 4.3 + t * 0.7) * 1.6); mosq.setMatrixAt(i, mm); }
      mosq.instanceMatrix.needsUpdate = true;
      var c = { S: 0, I: 0, R: 0, V: 0 }; h.forEach(function (x) { c[x]++; });
      var firstI = h.indexOf('I'), firstV = h.indexOf('V'), firstR = h.indexOf('R'), L = [];
      var mk = 0; function at(ix) { var p = xy(ix), m = MK[mk++]; m.position.set(p[0], 0.3, p[1]); return { obj: m }; }
      if (firstI >= 0) L.push(Object.assign(at(firstI), { text: 'Ill (' + c.I + ')', side: 'R', info: '<b>Ill</b> people can pass the germ on' + (o.iso ? ' — but resting at home cuts contact.' : '.') }));
      if (firstR >= 0) L.push(Object.assign(at(firstR), { text: 'Recovered (' + c.R + ')', side: 'R', info: '<b>Recovered</b> people are usually immune for a while.' }));
      if (firstV >= 0) L.push(Object.assign(at(firstV), { text: 'Vaccinated (' + c.V + ')', side: 'L', info: '<b>Vaccines</b> train the body to fight the germ before it arrives.' }));
      var fs = h.indexOf('S'); if (fs >= 0) L.push(Object.assign(at(fs), { text: 'Can catch it (' + c.S + ')', side: 'L', info: 'People with no immunity can still catch the disease.' }));
      if (route === 'water') L.push({ text: o.water ? 'Clean water supply' : 'Shared water source', obj: tank, off: new T.Vector3(0, 0.35, 0), side: 'L', info: o.water ? 'Boiled or chlorinated water and proper toilets stop water-borne germs.' : 'Sewage-contaminated water spreads cholera, typhoid and jaundice.' });
      if (route === 'insect' && nm) L.push({ text: 'Mosquitoes', obj: mosq, off: new T.Vector3(1.2, 0.6, 0), side: 'R', info: 'Mosquitoes carry malaria and dengue. Nets, repellents and draining stagnant water cut bites.' });
      return { title: DIS[o.d].n.split(' (')[0] + ' · day ' + d + ' · ill now ' + c.I + ' · ever ill ' + (100 - c.S - c.V), size: 3.4, labels: L };
    }
  });
})();
