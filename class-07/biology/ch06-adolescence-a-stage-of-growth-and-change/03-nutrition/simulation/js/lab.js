/* 6.3 Nutrition in adolescence: a growing body needs more energy, protein, calcium and iron. Illustrative values. */
(function () {
  'use strict';
  // nutrients per portion: [energy kcal, protein g, calcium mg, iron mg, vitamins (score)]
  var F = {
    cer: ['Cereals (roti, rice)', [120, 3, 10, 1.0, 2]], pro: ['Pulses, eggs, fish', [130, 9, 40, 1.6, 3]], milk: ['Milk & curd', [110, 6, 240, 0.1, 4]],
    leaf: ['Green leafy vegetables', [30, 2, 90, 2.2, 14]], fruit: ['Fruits', [70, 1, 15, 0.4, 14]], junk: ['Chips, sweets, cold drinks', [220, 1, 5, 0.2, 0]]
  };
  var NUT = [['Energy', 'kcal'], ['Protein', 'g'], ['Calcium', 'mg'], ['Iron', 'mg'], ['Vitamins', '']];
  function need(sex) { return sex === 'girl' ? [2100, 50, 1000, 28, 60] : [2400, 55, 1000, 19, 60]; }
  function calc(v) {
    var tot = [0, 0, 0, 0, 0]; Object.keys(F).forEach(function (k) { F[k][1].forEach(function (x, i) { tot[i] += x * v[k]; }); });
    tot[0] += 900; tot[1] += 12; tot[2] += 150; tot[3] += 4; tot[4] += 8; // rest of the day's small foods (fixed)
    var n = need(v.sex), pct = tot.map(function (x, i) { return Math.min(200, Math.round(x / n[i] * 100)); });
    var low = NUT.filter(function (q, i) { return pct[i] < 80; }).map(function (q) { return q[0]; });
    var score = Math.round(pct.reduce(function (s, p) { return s + Math.max(0, 100 - Math.abs(100 - p)); }, 0) / 5 - v.junk * 6);
    return { tot: tot, n: n, pct: pct, low: low, score: Math.max(0, score) };
  }
  function foodModel(T, name, size, up, key) { // decode window.FOOD[name] into a mesh group: centred, largest side = size
    var d = window.FOOD[name], g = new T.Group(), b = d.b, dec = function (s) { var x = atob(s), u = new Uint8Array(x.length); for (var k = 0; k < x.length; k++) u[k] = x.charCodeAt(k); return u.buffer; };
    d.parts.forEach(function (p) {
      var q = new Int16Array(dec(p.p)), f = new Float32Array(q.length); for (var k = 0; k < q.length; k++) { var c = k % 3; f[k] = b[0][c] + (q[k] + 32767) / 65534 * (b[1][c] - b[0][c]); }
      var geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(f, 3)); geo.setAttribute('uv', new T.BufferAttribute(new Float32Array(dec(p.u)), 2));
      geo.setIndex(new T.BufferAttribute(p.w === 2 ? new Uint16Array(dec(p.i)) : new Uint32Array(dec(p.i)), 1)); geo.computeVertexNormals();
      var m = new T.MeshStandardMaterial({ color: new T.Color(p.c[0], p.c[1], p.c[2]), roughness: Math.max(0.35, p.r), side: T.DoubleSide });
      if (p.c[3] < 1) { m.transparent = true; m.opacity = Math.max(0.25, p.c[3]); m.depthWrite = false; }
      if (p.t) { var img = new Image(); m.map = new T.Texture(img); m.map.flipY = false; m.map.wrapS = m.map.wrapT = T.RepeatWrapping; if (T.SRGBColorSpace) m.map.colorSpace = T.SRGBColorSpace; else m.map.encoding = T.sRGBEncoding;
        img.onload = function () { if (key) { var cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height; var cx = cv.getContext('2d'); cx.drawImage(img, 0, 0); var id = cx.getImageData(0, 0, cv.width, cv.height), a = id.data; for (var j = 0; j < a.length; j += 4) if (a[j] + a[j + 1] + a[j + 2] < 45) a[j + 3] = 0; cx.putImageData(id, 0, 0); m.map.image = cv; m.alphaTest = 0.5; } m.map.needsUpdate = true; m.needsUpdate = true; }; img.src = p.t; }
      g.add(new T.Mesh(geo, m));
    });
    var box = new T.Box3().setFromObject(g), sz = box.getSize(new T.Vector3()), ctr = box.getCenter(new T.Vector3()), k = size / Math.max(sz.x, sz.y, sz.z);
    var w = new T.Group(); g.position.set(-ctr.x, -box.min.y, -ctr.z); w.add(g); w.scale.setScalar(k); if (up) w.rotation.set(up[0], up[1], up[2]); return w;
  }
  var plate, FG = {}, bars = [], line;
  var SPOT = { cer: [[-0.42, 0]], pro: [[0.02, -0.48], [0.02, -0.34], [0.02, -0.2], [-0.28, -0.48], [-0.28, -0.34]], milk: [[-0.3, 0.52], [-0.08, 0.6], [-0.52, 0.42], [0.14, 0.62]],
    leaf: [[0.42, -0.32], [0.62, -0.12], [0.3, -0.12], [0.55, -0.42]], fruit: [[0.45, 0.12], [0.62, 0.3], [0.35, 0.32], [0.6, 0.06]], junk: [[0.08, 0.2], [0.25, 0.4], [-0.06, 0.38], [0.18, 0.08]] };
  LabKit({
    eyebrow: 'Class 7 · Biology · Ch 6: Adolescence — A Stage of Growth and Change',
    title: 'Nutrition in adolescence',
    intro: 'A fast-growing body needs extra <b>energy</b>, <b>protein</b> for muscles, <b>calcium</b> for bones and <b>iron</b> for blood. Fill a day’s plate and see which nutrients are short. Values are illustrative.',
    tab2: 'Fix a poor diet', ctlTitle: 'Portions in a day',
    controls: [
      { id: 'sex', label: 'Adolescent', options: [['girl', 'Girl, 13 years'], ['boy', 'Boy, 13 years']], value: 'girl' },
      { id: 'cer', label: F.cer[0], min: 0, max: 8, value: 4, fmt: function (x) { return x + ' portions'; } },
      { id: 'pro', label: F.pro[0], min: 0, max: 5, value: 1, fmt: function (x) { return x + ' portions'; } },
      { id: 'milk', label: F.milk[0], min: 0, max: 4, value: 1, fmt: function (x) { return x + ' glasses'; } },
      { id: 'leaf', label: F.leaf[0], min: 0, max: 4, value: 0, fmt: function (x) { return x + ' bowls'; } },
      { id: 'fruit', label: F.fruit[0], min: 0, max: 4, value: 1, fmt: function (x) { return x + ' fruits'; } },
      { id: 'junk', label: F.junk[0], min: 0, max: 4, value: 2, fmt: function (x) { return x + ' servings'; } }
    ],
    calc: calc,
    readings: NUT.map(function (q, i) { return [q[0] + ' (of need)', function (v, c) { return c.pct[i] + '%'; }]; }).concat([['Diet score', function (v, c) { return c.score + ' / 100'; }]]),
    state: function (v, c) { return c.low.length ? 'Short of: ' + c.low.join(', ') + '.' : v.junk >= 2 ? 'Needs are met, but cut down the junk food.' : 'A balanced diet for a growing body.'; },
    equation: function (v, c) { return 'Iron: ' + c.tot[3].toFixed(1) + ' mg of ' + c.n[3] + ' mg needed · Calcium: ' + Math.round(c.tot[2]) + ' of ' + c.n[2] + ' mg'; },
    insight: function (v, c) {
      return c.pct[3] < 80 ? 'Iron makes haemoglobin in blood. Too little causes <strong>anaemia</strong> (tiredness). Girls need more iron once periods begin: add <strong>green leafy vegetables, pulses, jaggery</strong>.'
        : c.pct[2] < 80 ? 'Bones grow fast now. <strong>Milk, curd and green leafy vegetables</strong> give the calcium they need.'
        : v.junk >= 2 ? 'Chips and cold drinks add energy but almost <strong>no protein, calcium, iron or vitamins</strong>.'
        : 'A balanced plate has <strong>every food group</strong>, so all the nutrients needed for growth are there.';
    },
    presets: { junk: ['Junk-food day', { cer: 3, pro: 0, milk: 0, leaf: 0, fruit: 0, junk: 4 }], noleaf: ['No vegetables', { cer: 5, pro: 2, milk: 2, leaf: 0, fruit: 0, junk: 1 }], bal: ['Balanced day', { cer: 5, pro: 3, milk: 3, leaf: 2, fruit: 2, junk: 0 }] },
    task: 'Start from the junk-food day and record. Then change one food group at a time until no nutrient is short.',
    columns: [['For', function (v) { return v.sex; }], ['C-P-M-L-F-J', function (v) { return [v.cer, v.pro, v.milk, v.leaf, v.fruit, v.junk].join('-'); }], ['Protein', function (v, c) { return c.pct[1] + '%'; }], ['Calcium', function (v, c) { return c.pct[2] + '%'; }], ['Iron', function (v, c) { return c.pct[3] + '%'; }], ['Score', function (v, c) { return c.score; }]],
    chart: ['Diet score', function (v, c) { return c.score; }, 100],
    prompt: 'Which food group fixed the iron shortage fastest? Why do adolescents need more protein and calcium than younger children? Plan a balanced day of <strong>local foods</strong> that meets every need.',
    aria: '3D plate of foods and bars of nutrients',
    scene: function (T, root, K) {
      var M = K.M, FD = window.FOOD;
      plate = new T.Group(); plate.position.set(-0.55, -0.5, 0.25); plate.rotation.x = 0.75; plate.scale.setScalar(1.15); root.add(plate);
      plate.add(FD ? foodModel(T, 'plate', 1.6) : new T.Mesh(new T.CylinderGeometry(0.8, 0.7, 0.05, 48), M(0xffffff)));
      var leafBowl = function () { var g = new T.Group(), bw = new T.Mesh(new T.SphereGeometry(0.1, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M(0xc0c6cf, { metalness: 0.6, roughness: 0.3, side: T.DoubleSide })); bw.position.y = 0.1; g.add(bw);
        for (var i = 0; i < 9; i++) { var lf = new T.Mesh(new T.SphereGeometry(0.05, 10, 6), M(i % 2 ? 0x2e7d32 : 0x43a047)); lf.scale.set(1, 0.35, 0.6); lf.position.set(Math.cos(i * 2.4) * 0.045, 0.1 + (i % 3) * 0.012, Math.sin(i * 2.4) * 0.045); lf.rotation.y = i; g.add(lf); } return g; };
      var make = {
        cer: function (i) { return FD ? foodModel(T, 'chapati', 0.5, [0, i * 1.3, 0]) : new T.Mesh(new T.CylinderGeometry(0.2, 0.2, 0.02, 24), M(0xd9a35a)); },
        pro: function (i) { return FD ? foodModel(T, 'fish', 0.42, [Math.PI / 2, 0, -0.5 + i * 0.4], true) : new T.Mesh(new T.SphereGeometry(0.05), M(0xe2c04a)); },
        milk: function () { return FD ? foodModel(T, 'milk', 0.36) : new T.Mesh(new T.CylinderGeometry(0.06, 0.05, 0.2), M(0xffffff)); },
        leaf: leafBowl,
        fruit: function (i) { return FD ? foodModel(T, 'apple', 0.2, [0, i * 2.1, 0]) : new T.Mesh(new T.SphereGeometry(0.07), M(0xe53935)); },
        junk: function (i) { return FD ? foodModel(T, i % 2 ? 'oil' : 'cookie', i % 2 ? 0.3 : 0.2) : new T.Mesh(new T.BoxGeometry(0.1, 0.06, 0.1), M(0xff6f91)); }
      };
      Object.keys(SPOT).forEach(function (k) {
        var n = k === 'cer' ? 8 : SPOT[k].length;
        FG[k] = []; for (var i = 0; i < n; i++) { var s = SPOT[k][Math.min(i, SPOT[k].length - 1)], o = make[k](i); o.position.set(s[0], 0.03 + (k === 'cer' ? i * 0.022 : 0), s[1]); o.userData.s = o.scale.x; o.scale.setScalar(0.0001); plate.add(o); FG[k].push(o); }
      });
      var cols = [0xffc20e, 0xe2734a, 0xf2f2f2, 0xc62828, 0x43a047];
      NUT.forEach(function (q, i) { var b = new T.Mesh(new T.BoxGeometry(0.16, 1, 0.16), M(cols[i], { emissive: cols[i], emissiveIntensity: 0.15 })); b.position.set(0.75 + i * 0.26, -1, 0); root.add(b); bars.push(b); });
      line = new T.Mesh(new T.BoxGeometry(1.4, 0.012, 0.2), M(0xffffff, { transparent: true, opacity: 0.7 })); line.position.set(1.27, -1 + 0.9, 0); root.add(line);
      var base = new T.Mesh(new T.BoxGeometry(1.45, 0.03, 0.3), M(0x2b4a6f)); base.position.set(1.27, -1.015, 0); root.add(base);
    },
    frame: function (t, v, c, K) {
      var T = K.T, L = [];
      Object.keys(FG).forEach(function (k) { FG[k].forEach(function (o, i) { var f = i < v[k] ? o.userData.s : 0.0001; o.scale.setScalar(o.scale.x + (f - o.scale.x) * 0.15); o.visible = o.scale.x > 0.001; }); });
      bars.forEach(function (b, i) { var h = Math.max(0.02, Math.min(2, c.pct[i] / 100) * 0.9); b.scale.y += (h - b.scale.y) * 0.12; b.position.y = -1 + b.scale.y / 2; b.material.emissiveIntensity = c.pct[i] < 80 ? 0.15 + 0.25 * (0.5 + 0.5 * Math.sin(t * 5)) : 0.15; });
      NUT.forEach(function (q, i) { var o = new T.Object3D(); o.position.set(0.75 + i * 0.26, -1 + bars[i].scale.y, 0); if (!bars[i].tip) { bars[i].tip = o; bars[0].parent.add(o); } bars[i].tip.position.copy(o.position);
        L.push({ text: q[0] + ' ' + c.pct[i] + '%', obj: bars[i].tip, side: 'R', info: ['<b>Energy</b> for growing and being active.', '<b>Protein</b> builds muscles and body tissues during the growth spurt.', '<b>Calcium</b> makes bones strong while they grow longer.', '<b>Iron</b> is needed to make blood. Girls need more iron.', '<b>Vitamins and minerals</b> keep the body healthy and fight infection.'][i] }); });
      L.push({ text: '100% of daily need', obj: line, off: new T.Vector3(-0.7, 0, 0), side: 'R', info: 'Bars above this line meet the day’s need. Flashing bars are short.' });
      [['cer', 'Cereals'], ['pro', 'Pulses, eggs, fish'], ['milk', 'Milk'], ['leaf', 'Green leafy veg'], ['fruit', 'Fruits'], ['junk', 'Junk food']].forEach(function (q) { if (v[q[0]]) L.push({ text: q[1] + ': ' + v[q[0]], obj: FG[q[0]][0], off: new T.Vector3(0, 0.05, 0), side: 'L', info: '<b>' + F[q[0]][0] + '</b>: one portion gives ' + F[q[0]][1][1] + ' g protein, ' + F[q[0]][1][2] + ' mg calcium and ' + F[q[0]][1][3] + ' mg iron.' }); });
      return { title: (v.sex === 'girl' ? 'Girl' : 'Boy') + ', 13 · diet score ' + c.score + ' / 100', size: 3.1, labels: L };
    }
  });
})();
