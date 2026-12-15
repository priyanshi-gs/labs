/* Staying healthy: build a day's plate (food groups), water and activity; see balance and nutrients. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var G = [
    { k: 'cer', name: 'Cereals (roti, rice)', ideal: 4, kcal: 120, nut: 'Carbohydrates (energy), fibre' },
    { k: 'pro', name: 'Pulses, eggs, fish, meat', ideal: 2, kcal: 100, nut: 'Proteins (growth, repair)' },
    { k: 'veg', name: 'Vegetables & fruits', ideal: 5, kcal: 50, nut: 'Vitamins, minerals, fibre' },
    { k: 'milk', name: 'Milk & curd', ideal: 2, kcal: 110, nut: 'Calcium, proteins' },
    { k: 'fat', name: 'Fats, oil & sweets', ideal: 1, kcal: 160, nut: 'Fats (stored energy)' }
  ];
  function read(p) { var v = {}; G.forEach(function (g) { v[g.k] = +$(p + g.k).value; }); v.water = +$(p + 'water').value; v.act = +$(p + 'act').value; return v; }
  function calc(v) {
    var kin = 0, warn = [], good = 0;
    G.forEach(function (g) { kin += v[g.k] * g.kcal; var d = v[g.k] - g.ideal; good += Math.max(0, 1 - Math.abs(d) / Math.max(2, g.ideal)); });
    var need = 1100 + v.act * 3.5, bal = Math.round(good / G.length * 70 + Math.min(1, v.water / 8) * 15 + Math.min(1, v.act / 60) * 15);
    if (v.veg < 3) warn.push('Too few vegetables & fruits: risk of vitamin deficiency (e.g. scurvy, night blindness).');
    if (v.pro < 1) warn.push('Too little protein: the body cannot grow and repair well.');
    if (v.milk < 1) warn.push('Too little milk: low calcium for bones and teeth.');
    if (v.cer < 2) warn.push('Too few cereals: not enough energy for the day.');
    if (v.fat > 2) warn.push('Too many fats and sweets: extra energy is stored as fat.');
    if (v.water < 6) warn.push('Drink more water (about 8 glasses a day).');
    if (v.act < 60) warn.push('Aim for at least 60 minutes of active play every day.');
    return { kin: kin, need: need, bal: bal, warn: warn };
  }
  function outs(p) { var v = read(p); G.forEach(function (g) { $(p + g.k + 'out').textContent = v[g.k] + ' portion' + (v[g.k] === 1 ? '' : 's'); }); $(p + 'waterout').textContent = v.water + ' glasses'; $(p + 'actout').textContent = v.act + ' min'; return v; }
  function update() {
    var v = outs(''), c = calc(v);
    $('r1').textContent = c.bal + ' / 100'; $('r2').textContent = c.kin + ' kcal'; $('r3').textContent = '≈ ' + c.need + ' kcal'; $('r4').textContent = v.water + ' of 8 glasses';
    $('state').textContent = c.warn.length ? c.warn[0] : 'Balanced diet, water and exercise — well done!';
    $('equation').textContent = 'Energy in ' + c.kin + ' kcal ' + (Math.abs(c.kin - c.need) < 250 ? '≈' : c.kin > c.need ? '>' : '<') + ' energy used ' + c.need + ' kcal';
    $('insight').innerHTML = 'A <strong>balanced diet</strong> has all nutrients in the right amounts: carbohydrates, proteins, fats, vitamins, minerals, fibre and water. Together with <strong>exercise</strong>, enough <strong>sleep</strong> and <strong>cleanliness</strong> it keeps us healthy. ' + (c.warn.length > 1 ? 'Also: ' + c.warn.slice(1, 3).join(' ') : '');
  }
  var log = [];
  function render() {
    var b = $('trials'); b.textContent = '';
    if (!log.length) { var c = b.insertRow().insertCell(); c.colSpan = 5; c.textContent = 'No plates recorded yet'; return; }
    log.forEach(function (r, i) { var tr = b.insertRow(); [r.name, G.map(function (g) { return r.v[g.k]; }).join('-'), r.v.water, r.c.kin, r.c.bal].forEach(function (x) { tr.insertCell().textContent = String(x); }); });
  }
  function drawGraph() {
    var cv = $('investigation'), r = cv.getBoundingClientRect(); if (!r.width || !r.height) return;
    var dp = Math.min(devicePixelRatio || 1, 2), w = r.width, h = r.height; cv.width = w * dp; cv.height = h * dp;
    var g = cv.getContext('2d'); g.setTransform(dp, 0, 0, dp, 0, 0); g.font = '11px system-ui';
    var v = read('i'), L = 120, R = w - 12, rowH = (h - 20) / G.length, max = 7;
    G.forEach(function (gr, i) {
      var y = 8 + i * rowH; g.fillStyle = '#44566c'; g.textAlign = 'right'; g.fillText(gr.name.split(' (')[0], L - 6, y + rowH / 2 + 4);
      g.fillStyle = '#e8eef6'; g.fillRect(L, y + 4, R - L, rowH - 10);
      var x = L + v[gr.k] / max * (R - L); g.fillStyle = Math.abs(v[gr.k] - gr.ideal) <= 1 ? '#138a4b' : '#dc143c'; g.fillRect(L, y + 6, x - L, rowH - 14);
      var xi = L + gr.ideal / max * (R - L); g.strokeStyle = '#002147'; g.lineWidth = 2; g.beginPath(); g.moveTo(xi, y + 2); g.lineTo(xi, y + rowH - 4); g.stroke();
    });
    g.fillStyle = '#63758b'; g.textAlign = 'left'; g.fillText('Bar = your portions · line = recommended', L, h - 3);
  }
  var PRE = { fast: { cer: 3, pro: 1, veg: 1, milk: 0, fat: 5, water: 3, act: 15 }, skip: { cer: 2, pro: 1, veg: 2, milk: 1, fat: 2, water: 5, act: 40 }, bal: { cer: 4, pro: 2, veg: 5, milk: 2, fat: 1, water: 8, act: 60 } };
  $('preset').addEventListener('change', function () { var p = PRE[this.value]; if (!p) return; Object.keys(p).forEach(function (k) { $('i' + k).value = p[k]; }); outs('i'); drawGraph(); });
  $('record').addEventListener('click', function () {
    var v = outs('i'), c = calc(v), sel = $('preset'), nm = sel.value !== 'own' ? sel.options[sel.selectedIndex].text : 'My plate';
    log.push({ name: nm, v: v, c: c }); render();
    $('feedback').textContent = 'Balance score ' + c.bal + '. ' + (c.warn.length ? c.warn.slice(0, 2).join(' ') : 'This day is well balanced.');
  });
  $('clear').addEventListener('click', function () { log = []; render(); });
  G.map(function (g) { return g.k; }).concat(['water', 'act']).forEach(function (k) { $(k).addEventListener('input', update); $('i' + k).addEventListener('input', function () { $('preset').value = 'own'; outs('i'); drawGraph(); }); });
  document.querySelectorAll('[data-page]').forEach(function (b) { b.addEventListener('click', function () { document.querySelectorAll('[data-page]').forEach(function (t) { t.setAttribute('aria-selected', t === b ? 'true' : 'false'); }); document.querySelectorAll('.lab').forEach(function (p) { p.hidden = p.id !== b.dataset.page; }); drawGraph(); }); });
  addEventListener('resize', drawGraph);
  update(); outs('i'); render();

  // ================= 3D =================
  var T, IM = {}, glasses = [], P, plate, meter, meterBg, FG = {};
  // where each portion sits on the plate (plate-local x, z), per food group
  var SPOT = {
    cer: [[-0.42, 0.0], [-0.42, 0.0], [-0.42, 0.0], [-0.42, 0.0], [-0.42, 0.0], [-0.42, 0.0], [-0.42, 0.0]],
    pro: [[0.05, -0.5], [0.05, -0.36], [0.05, -0.22], [-0.25, -0.5], [-0.25, -0.36]],
    veg: [[0.42, -0.05], [0.6, 0.1], [0.38, 0.16], [0.56, -0.18], [0.3, -0.2], [0.62, 0.32], [0.4, 0.36]],
    milk: [[-0.3, 0.52], [-0.08, 0.6], [-0.52, 0.42], [0.14, 0.62]],
    fat: [[0.05, 0.05], [0.18, 0.3], [-0.06, 0.25], [0.15, 0.12], [-0.1, 0.42], [0.25, 0.45]]
  };
  function foodModel(name, size, up, key) { // build a mesh group from window.FOOD[name], centred and scaled so its largest side = size
    var d = window.FOOD[name], g = new T.Group(), b = d.b, dec = function (s) { var x = atob(s), u = new Uint8Array(x.length); for (var k = 0; k < x.length; k++) u[k] = x.charCodeAt(k); return u.buffer; };
    d.parts.forEach(function (p) {
      var q = new Int16Array(dec(p.p)), f = new Float32Array(q.length); for (var k = 0; k < q.length; k++) { var c = k % 3; f[k] = b[0][c] + (q[k] + 32767) / 65534 * (b[1][c] - b[0][c]); }
      var geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(f, 3)); geo.setAttribute('uv', new T.BufferAttribute(new Float32Array(dec(p.u)), 2));
      geo.setIndex(new T.BufferAttribute(p.w === 2 ? new Uint16Array(dec(p.i)) : new Uint32Array(dec(p.i)), 1)); geo.computeVertexNormals();
      var m = new T.MeshStandardMaterial({ color: new T.Color(p.c[0], p.c[1], p.c[2]), roughness: Math.max(0.35, p.r), side: T.DoubleSide });
      if (p.c[3] < 1) { m.transparent = true; m.opacity = Math.max(0.25, p.c[3]); m.depthWrite = false; }
      if (p.t) { var img = new Image(); m.map = new T.Texture(img); m.map.flipY = false; m.map.wrapS = m.map.wrapT = T.RepeatWrapping; img.onload = function () { if (key) { var cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height; var cx = cv.getContext('2d'); cx.drawImage(img, 0, 0); var id = cx.getImageData(0, 0, cv.width, cv.height), a = id.data; for (var j = 0; j < a.length; j += 4) if (a[j] + a[j + 1] + a[j + 2] < 45) a[j + 3] = 0; cx.putImageData(id, 0, 0); m.map.image = cv; m.alphaTest = 0.5; } m.map.needsUpdate = true; m.needsUpdate = true; }; img.src = p.t; if (T.SRGBColorSpace) m.map.colorSpace = T.SRGBColorSpace; else m.map.encoding = T.sRGBEncoding; }
      g.add(new T.Mesh(geo, m));
    });
    var box = new T.Box3().setFromObject(g), sz = box.getSize(new T.Vector3()), ctr = box.getCenter(new T.Vector3()), k = size / Math.max(sz.x, sz.y, sz.z);
    var w = new T.Group(); g.position.set(-ctr.x, -box.min.y, -ctr.z); w.add(g); w.scale.setScalar(k); if (up) w.rotation.set(up[0], up[1], up[2]);
    return w;
  }
  Viewer3D({
    aria: '3D plate of food groups, glasses of water and an active person',
    scene: function (TH, root) {
      T = TH; var M = function (c, o) { return new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.6 }, o || {})); };
      plate = new T.Group(); plate.position.set(-0.35, -0.45, 0.25); plate.rotation.x = 0.75; plate.scale.setScalar(1.25); root.add(plate);
      if (window.FOOD) { var pm = foodModel('plate', 1.6); plate.add(pm); var pb = new T.Box3().setFromObject(pm); plate.userData.top = 0.03; }
      else plate.add(new T.Mesh(new T.CylinderGeometry(0.95, 0.8, 0.06, 64), M(0xffffff, { roughness: 0.3 })));
      var make = {
        cer: function (i) { return foodModel('chapati', 0.5, [0, i * 1.3, 0]); },
        pro: function (i) { return foodModel('fish', 0.45, [Math.PI / 2, 0, -0.5 + i * 0.4], true); },
        veg: function (i) { return foodModel('apple', 0.22, [0, i * 2.1, 0]); },
        milk: function () { return foodModel('milk', 0.4); },
        fat: function (i) { return i % 2 ? foodModel('cookie', 0.2, [0, i, 0]) : foodModel('oil', 0.34); }
      };
      Object.keys(SPOT).forEach(function (k) {
        FG[k] = SPOT[k].map(function (s, i) {
          var o = window.FOOD ? make[k](i) : new T.Mesh(new T.SphereGeometry(0.06, 12, 8), M(0xcccccc));
          o.position.set(s[0], 0.03 + (k === 'cer' ? i * 0.025 : 0), s[1]); o.userData.s = o.scale.x; o.scale.setScalar(0.0001); plate.add(o); return o;
        });
      });
      for (var i = 0; i < 8; i++) {
        var gl = new T.Group(); gl.position.set(-1.25 + (i % 4) * 0.22, -0.3 + Math.floor(i / 4) * 0.5, -1.05); root.add(gl);
        gl.add(new T.Mesh(new T.CylinderGeometry(0.075, 0.06, 0.32, 18, 1, true), M(0xffffff, { transparent: true, opacity: 0.3, side: T.DoubleSide, depthWrite: false })));
        var w = new T.Mesh(new T.CylinderGeometry(0.068, 0.055, 0.28, 18), M(0x4fb3ff, { transparent: true, opacity: 0.8 })); w.position.y = -0.01; gl.add(w); glasses.push(w);
      }
      P = Person3D(T, { shirt: 0x2fa36b }); P.position.set(1.25, -1.1, -0.1); P.scale.setScalar(0.95); root.add(P);
      meterBg = new T.Mesh(new T.BoxGeometry(0.12, 1.4, 0.04), M(0xffffff, { transparent: true, opacity: 0.18 })); meterBg.position.set(1.95, -0.25, 0); root.add(meterBg);
      meter = new T.Mesh(new T.BoxGeometry(0.1, 1, 0.05), M(0xffc20e, { emissive: 0x553300 })); root.add(meter);
    },
    frame: function (t) {
      var inv = !$('investigate').hidden, v = read(inv ? 'i' : ''), c = calc(v);
      Object.keys(FG).forEach(function (k) { FG[k].forEach(function (o, i) { var f = i < v[k] ? o.userData.s : 0.0001; o.scale.setScalar(o.scale.x + (f - o.scale.x) * 0.15); o.visible = o.scale.x > 0.001; }); });
      glasses.forEach(function (w, i) { var f = i < v.water ? 1 : 0.02; w.scale.y += (f - w.scale.y) * 0.1; w.position.y = -0.15 + 0.14 * w.scale.y; });
      var act = v.act / 90, ph = t * (2 + act * 7);
      P.pose(act > 0.2 ? { walk: ph, smile: 0.5 } : { smile: 0.1, slump: 0.3 }); P.position.y = -1.1 + (act > 0.2 ? Math.abs(Math.sin(ph)) * 0.04 * act : 0);
      var ratio = Math.min(1.6, c.kin / c.need), hh = Math.max(0.02, ratio / 1.6 * 1.4); meter.scale.y += (hh - meter.scale.y) * 0.1; meter.position.set(1.95, -0.95 + meter.scale.y / 2, 0.01);
      meter.material.color.setHex(Math.abs(c.kin - c.need) < 250 ? 0x3fbf6a : c.kin > c.need ? 0xff7043 : 0xffc20e);
      var L = [];
      G.forEach(function (g) { L.push({ text: g.name.split(' (')[0] + ': ' + v[g.k] + ' / ' + g.ideal, obj: FG[g.k][0], off: new T.Vector3(0, 0.06, 0), side: 'L', info: '<b>' + g.name + '</b> give us ' + g.nut + '. Recommended about ' + g.ideal + ' portion' + (g.ideal > 1 ? 's' : '') + ' a day.' }); });
      L.push({ text: 'Water: ' + v.water + ' / 8 glasses', obj: glasses[3], side: 'R', info: '<b>Water</b> carries nutrients, removes wastes and controls body temperature.' });
      L.push({ text: 'Exercise: ' + v.act + ' min', obj: P.parts.head, side: 'R', info: '<b>Exercise</b> keeps muscles, bones, heart and lungs strong and uses up energy.' });
      L.push({ text: 'Energy in vs used', obj: meterBg, off: new T.Vector3(0, 0.7, 0), side: 'R', info: 'Green: energy from food matches energy used. Orange: much more food energy than used. Yellow: not enough.' });
      return { title: 'Balance score ' + c.bal + ' / 100 · ' + c.kin + ' kcal eaten · ≈' + c.need + ' kcal used', size: 3.3, labels: L };
    }
  });
})();
