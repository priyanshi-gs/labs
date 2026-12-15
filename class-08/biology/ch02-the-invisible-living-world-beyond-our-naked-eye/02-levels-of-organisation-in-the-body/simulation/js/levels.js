/* Levels of organisation: cell -> tissue -> organ -> organ system -> organism, built in code with three.js. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var LV = ['Cell', 'Tissue', 'Organ', 'Organ system', 'Organism'];
  var D = {
    dig: [
      { ex: 'Smooth muscle cell', of: 'Cell membrane, cytoplasm, nucleus', sz: '≈ 0.2 mm long', job: 'Contracts (shortens) to squeeze' },
      { ex: 'Smooth muscle tissue', of: 'Many similar muscle cells', sz: 'A few mm thick', job: 'Cells contract together to churn food' },
      { ex: 'Stomach', of: 'Muscle, lining (epithelial), nerve and blood tissues', sz: '≈ 25 cm long', job: 'Stores and churns food, starts digesting protein' },
      { ex: 'Digestive system', of: 'Mouth, oesophagus, stomach, liver, intestines…', sz: '≈ 9 m long tube', job: 'Breaks food down and absorbs nutrients' },
      { ex: 'Human being', of: 'Digestive, circulatory, respiratory, nervous… systems', sz: '≈ 1.5 m tall', job: 'All systems work together to keep the body alive' }
    ],
    circ: [
      { ex: 'Heart (cardiac) muscle cell', of: 'Cell membrane, cytoplasm, nucleus', sz: '≈ 0.1 mm long', job: 'Contracts again and again without tiring' },
      { ex: 'Cardiac muscle tissue', of: 'Many branched, joined heart muscle cells', sz: 'Forms the heart wall', job: 'Cells contract together to pump' },
      { ex: 'Heart', of: 'Cardiac muscle, lining, valves, nerve and blood tissues', sz: 'About the size of a fist', job: 'Pumps blood about 70 times a minute' },
      { ex: 'Circulatory system', of: 'Heart, arteries, veins, capillaries, blood', sz: 'Vessels ≈ 100 000 km in total', job: 'Carries oxygen and food to every cell' },
      { ex: 'Human being', of: 'Circulatory, digestive, respiratory, nervous… systems', sz: '≈ 1.5 m tall', job: 'All systems work together to keep the body alive' }
    ]
  };
  var ITEMS = [['Nerve cell (neuron)', 1], ['Red blood cell', 1], ['Muscle cell', 1], ['Skin cell', 1], ['Blood', 2], ['Bone', 2], ['Muscle', 2], ['Nervous tissue', 2], ['Heart', 3], ['Brain', 3], ['Stomach', 3], ['Lungs', 3], ['Kidney', 3], ['Digestive system', 4], ['Nervous system', 4], ['Respiratory system', 4], ['Skeletal system', 4], ['Human being', 5], ['Dog', 5], ['Mango tree', 5]];

  function tab() { return $('investigate').hidden ? 'explore' : 'investigate'; }
  function level() { return tab() === 'explore' ? +$('lvl').value : +$('guess').value; }
  function chain() { return tab() === 'explore' ? $('chain').value : 'dig'; }
  $('ladder').innerHTML = LV.map(function (n, i) { return '<button data-l="' + (i + 1) + '">' + n + '</button>'; }).join('');
  $('ladder').addEventListener('click', function (e) { var b = e.target.closest('[data-l]'); if (b) { $('lvl').value = b.dataset.l; update(); } });
  function update() {
    var l = +$('lvl').value, d = D[$('chain').value][l - 1];
    $('lvlout').textContent = l + ' · ' + LV[l - 1];
    Array.prototype.forEach.call($('ladder').children, function (b, i) { b.classList.toggle('on', i === l - 1); });
    $('r1').textContent = l + ' of 5 — ' + LV[l - 1]; $('r2').textContent = d.of; $('r3').textContent = d.ex; $('r4').textContent = d.sz; $('state').textContent = d.job;
    $('equation').textContent = LV.map(function (n, i) { return i === l - 1 ? '[' + n + ']' : n; }).join(' → ');
    var ins = [
      'The <strong>cell</strong> is the basic unit of life. Every part of the body is built from cells, but each type of cell has a shape suited to its job.',
      'A <strong>tissue</strong> is a group of <strong>similar cells</strong> doing the same job. Muscle cells together can contract with much more force than one cell.',
      'An <strong>organ</strong> is made of <strong>different tissues</strong> working together. The ' + (l && $('chain').value === 'dig' ? 'stomach' : 'heart') + ' has muscle, lining, nerve and blood tissue.',
      'An <strong>organ system</strong> is a group of <strong>organs</strong> that work together for one main job. No single organ can do the whole job alone.',
      'The <strong>organism</strong> is the whole living thing. Its organ systems depend on each other: e.g. the blood carries the food that the digestive system absorbs.'
    ][l - 1];
    $('insight').innerHTML = ins + ' Each level is <strong>made of</strong> the level before it.';
  }

  // ---------- sorting investigation ----------
  var order = [], idx = 0, log = [];
  function shuffle() { order = ITEMS.map(function (_, i) { return i; }); for (var i = order.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = order[i]; order[i] = order[j]; order[j] = t; } idx = 0; }
  function showItem() { $('item').textContent = ITEMS[order[idx % order.length]][0]; }
  function render() {
    var b = $('trials'); b.textContent = '';
    if (!log.length) { var c = b.insertRow().insertCell(); c.colSpan = 5; c.textContent = 'No answers yet'; $('score').textContent = ''; return; }
    log.forEach(function (r, i) { var tr = b.insertRow(); [i + 1, r.name, LV[r.g - 1], LV[r.a - 1], r.g === r.a ? '✓' : '✗'].forEach(function (x) { tr.insertCell().textContent = String(x); }); tr.cells[4].style.color = r.g === r.a ? '#138a4b' : '#dc143c'; });
    var ok = log.filter(function (r) { return r.g === r.a; }).length; $('score').textContent = 'Correct: ' + ok + ' of ' + log.length;
  }
  $('record').addEventListener('click', function () {
    var it = ITEMS[order[idx % order.length]], g = +$('guess').value; log.push({ name: it[0], g: g, a: it[1] });
    $('feedback').textContent = g === it[1] ? 'Correct — ' + it[0] + ' is ' + (it[1] === 4 ? 'an ' : 'a ') + LV[it[1] - 1].toLowerCase() + '.' : 'Not quite: ' + it[0] + ' is ' + (it[1] === 4 || it[1] === 3 ? 'an ' : 'a ') + LV[it[1] - 1].toLowerCase() + '. ' + ['It is a single unit of life.', 'It is made of many similar cells.', 'It is made of several different tissues.', 'It is a group of organs working together.', 'It is a whole living thing.'][it[1] - 1];
    idx++; showItem(); render();
  });
  $('next').addEventListener('click', function () { idx++; showItem(); });
  $('clear').addEventListener('click', function () { log = []; shuffle(); showItem(); render(); $('feedback').textContent = 'Cleared. Start sorting again.'; });
  ['lvl', 'chain'].forEach(function (id) { $(id).addEventListener('input', update); $(id).addEventListener('change', update); });
  document.querySelectorAll('[data-page]').forEach(function (b) {
    b.addEventListener('click', function () {
      document.querySelectorAll('[data-page]').forEach(function (t) { t.setAttribute('aria-selected', t === b ? 'true' : 'false'); });
      document.querySelectorAll('.lab').forEach(function (p) { p.hidden = p.id !== b.dataset.page; });
    });
  });
  shuffle(); showItem(); render(); update();
  window.__lvlVal = function () { return { tab: tab(), level: level(), chain: chain() }; };

  // ================= 3D =================
  var G = {}, LBL = {}, FOOD, FLOW, FLOWC = [], T;
  var V = function (x, y, z) { return new T.Vector3(x, y, z); };
  function M(c, o) { return new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.55 }, o || {})); }
  function add(p, g, m) { var x = new T.Mesh(g, m); p.add(x); return x; }
  function curve(pts) { return new T.CatmullRomCurve3(pts.map(function (p) { return V(p[0], p[1], p[2]); })); }
  function tube(c, r, rf, seg) { // tube along curve c with radius r * rf(u)
    var g = new T.TubeGeometry(c, seg || 64, r, 16, false), P = g.attributes.position, n = 17, v = new T.Vector3();
    for (var k = 0; k < P.count; k++) { var i = Math.floor(k / n), u = i / (seg || 64), p = c.getPointAt(u); v.fromBufferAttribute(P, k).sub(p).multiplyScalar(rf ? rf(u) : 1).add(p); P.setXYZ(k, v.x, v.y, v.z); }
    g.computeVertexNormals(); return g;
  }
  function spindle(len, r) { var pts = []; for (var i = 0; i <= 20; i++) { var u = i / 20; pts.push(new T.Vector2(Math.max(0.002, r * Math.pow(Math.sin(u * Math.PI), 0.8)), (u - 0.5) * len)); } return new T.LatheGeometry(pts, 20); }
  var SPH;
  function lab(key, text, obj, info, off, side) { (LBL[key] = LBL[key] || []).push({ text: text, obj: obj, info: info, off: off, side: side }); }

  function buildDigCell(g) {
    var cell, nuc;
    if (window.SMC_BIN) { // downloaded model: "Smooth Muscle Cell" by _Bonehead14, CC-BY-4.0
      var bs = atob(window.SMC_BIN), buf = new Uint8Array(bs.length); for (var b = 0; b < bs.length; b++) buf[b] = bs.charCodeAt(b); buf = buf.buffer;
      var geo = function (po, no, cnt, io, icnt) { var q = new T.BufferGeometry(); q.setAttribute('position', new T.BufferAttribute(new Float32Array(buf, po, cnt * 3), 3)); q.setAttribute('normal', new T.BufferAttribute(new Float32Array(buf, no, cnt * 3), 3)); q.setIndex(new T.BufferAttribute(new Uint32Array(buf, io, icnt), 1)); return q; };
      var gN = geo(155880, 186876, 2583, 0, 12960), gB = geo(217872, 260640, 3564, 51840, 13716);
      gB.computeBoundingBox(); var bb = gB.boundingBox, c = bb.getCenter(new T.Vector3()), sz = bb.getSize(new T.Vector3()), k = 2.3 / Math.max(sz.x, sz.y, sz.z);
      var holder = new T.Group(); holder.rotation.y = Math.PI / 2; holder.scale.set(k * 2.4, k * 2.4, k); g.add(holder);
      var inner = new T.Group(); inner.position.copy(c).multiplyScalar(-1); holder.add(inner);
      cell = add(inner, gB, M(0xe0503a, { transparent: true, opacity: 0.4, depthWrite: false, side: T.DoubleSide, roughness: 0.2 }));
      add(inner, gN, M(0x7a1030, { side: T.DoubleSide, roughness: 0.3 })); gN.computeBoundingBox(); nuc = new T.Object3D(); gN.boundingBox.getCenter(nuc.position); inner.add(nuc); cell = holder;
    } else {
      cell = add(g, spindle(2.2, 0.32), M(0xe88a8a, { transparent: true, opacity: 0.55, depthWrite: false })); cell.rotation.z = Math.PI / 2;
      nuc = add(g, SPH, M(0x6a3fa0)); nuc.scale.set(0.32, 0.1, 0.1);
    }
    var mit = [];
    for (var i = 0; i < 7; i++) { var m = add(g, new T.CapsuleGeometry ? new T.CapsuleGeometry(0.025, 0.08, 4, 8) : SPH, M(0xf0a040)); m.position.set(-0.7 + i * 0.23, (i % 2 ? 0.1 : -0.11), (i % 3 - 1) * 0.06); m.rotation.z = 1.3 + i; mit.push(m); }
    lab('dig1', 'Cell membrane', cell, '<b>Cell membrane</b>: thin outer layer that controls what enters and leaves the cell.', V(0.3, 0.14, 0), 'R');
    lab('dig1', 'Nucleus', nuc, '<b>Nucleus</b>: controls the cell. A smooth muscle cell has one long nucleus in the middle.', null, 'L');
    lab('dig1', 'Cytoplasm', cell, '<b>Cytoplasm</b>: jelly-like part where the cell’s work happens.', V(-0.6, -0.12, 0.05), 'L');
    lab('dig1', 'Mitochondria', mit[5], '<b>Mitochondria</b>: release energy from food so the cell can contract.', null, 'R');
    return cell;
  }
  function buildTissue(g, circ) {
    var n = 0, mat = M(circ ? 0xc8434f : 0xe88a8a), geo = circ ? new T.BoxGeometry(0.5, 0.11, 0.11) : spindle(0.7, 0.07), IM = new T.InstancedMesh(geo, mat, 80), m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler();
    for (var r = 0; r < 9; r++) for (var c = 0; c < 6; c++) {
      var x = -1.3 + c * 0.5 + (r % 2) * 0.25, y = -1 + r * 0.24, z = Math.sin(r * 1.7 + c) * 0.05;
      e.set(0, 0, circ ? ((r + c) % 3 - 1) * 0.25 : Math.PI / 2 + Math.sin(r + c) * 0.08); q.setFromEuler(e); m.compose(V(x, y, z), q, V(1, 1, 1)); IM.setMatrixAt(n++, m);
    }
    if (circ) for (r = 0; r < 8; r++) { var k = 0; for (c = 0; c < 5; c++) { e.set(0, 0, 1.2); q.setFromEuler(e); m.compose(V(-1.05 + c * 0.5 + (r % 2) * 0.25, -0.88 + r * 0.24, 0), q, V(0.35, 0.8, 0.8)); if (n < 80) IM.setMatrixAt(n++, m); } }
    IM.count = n; g.add(IM);
    var one = add(g, circ ? new T.BoxGeometry(0.5, 0.11, 0.11) : spindle(0.7, 0.07), M(0xffd957, { emissive: 0x443300 })); one.position.set(0.95, 0.68, 0.12); one.rotation.z = circ ? 0 : Math.PI / 2;
    var nucs = new T.InstancedMesh(SPH, M(0x6a3fa0), 60), nn = 0;
    for (r = 0; r < 9; r++) for (c = 0; c < 6; c++) { m.compose(V(-1.3 + c * 0.5 + (r % 2) * 0.25, -1 + r * 0.24, 0.07), new T.Quaternion(), V(0.07, 0.03, 0.03)); nucs.setMatrixAt(nn++, m); }
    nucs.count = nn; g.add(nucs);
    var key = circ ? 'circ2' : 'dig2';
    lab(key, 'One ' + (circ ? 'heart muscle' : 'muscle') + ' cell', one, '<b>One cell</b> of the tissue (yellow). All the cells around it are the same kind.', null, 'R');
    lab(key, circ ? 'Cardiac muscle tissue' : 'Smooth muscle tissue', IM, '<b>Tissue</b>: a group of similar cells doing the same job. ' + (circ ? 'Heart cells are branched and joined so they beat together.' : 'These cells line up and contract together.'), V(-0.9, -0.6, 0.1), 'L');
    lab(key, 'Nuclei', nucs, '<b>Nuclei</b>: each cell keeps its own nucleus.', V(-0.8, 0.5, 0.1), 'L');
  }
  var stomachCurve, heartPos = null;
  function stomachMesh(p, s) {
    stomachCurve = curve([[-0.15, 0.55, 0], [-0.1, 0.3, 0.02], [-0.05, 0.05, 0.05], [0.15, -0.15, 0.05], [0.42, -0.12, 0.02], [0.55, 0.02, 0]]);
    var st = add(p, tube(stomachCurve, 0.22, function (u) { return 0.25 + 0.95 * Math.sin(Math.min(1, u * 1.25) * Math.PI) * (1 - 0.35 * u); }, 64), M(0xe58a8a, { roughness: 0.5 }));
    st.scale.setScalar(s); return st;
  }
  function heartMesh(p, s) {
    var h = new T.Group(); p.add(h); h.scale.setScalar(s);
    var mm = M(0xb3202f, { roughness: 0.45 });
    var lv = add(h, SPH, mm); lv.scale.set(0.42, 0.5, 0.4); lv.position.set(0.1, -0.05, 0);
    var rv = add(h, SPH, mm); rv.scale.set(0.38, 0.44, 0.36); rv.position.set(-0.18, 0.02, 0.06);
    var ap = add(h, new T.ConeGeometry(0.35, 0.6, 24), mm); ap.position.set(0, -0.42, 0); ap.rotation.set(Math.PI, 0, -0.35);
    var la = add(h, SPH, M(0xc0404a)); la.scale.setScalar(0.2); la.position.set(0.3, 0.42, -0.08);
    var ra = add(h, SPH, M(0x6070c0)); ra.scale.setScalar(0.22); ra.position.set(-0.32, 0.4, 0);
    var ao = add(h, tube(curve([[0.0, 0.3, 0], [0.02, 0.75, 0], [0.25, 0.85, -0.05], [0.4, 0.6, -0.1]]), 0.09, null, 32), M(0xd63a3a));
    var vc = add(h, new T.CylinderGeometry(0.08, 0.08, 0.6, 16), M(0x4a60c0)); vc.position.set(-0.45, 0.75, 0);
    h.parts = { lv: lv, rv: rv, ao: ao, vc: vc, la: la, ra: ra }; return h;
  }
  // ---- real organ meshes (Z-Anatomy, CC BY-SA 4.0), see js/anat_data.js. Model: metres, z up, -y = front.
  var AG = {};
  function anatGeo(n) {
    if (AG[n]) return AG[n]; var m = window.ANAT[n], dec = function (s) { var b = atob(s), u = new Uint8Array(b.length); for (var k = 0; k < b.length; k++) u[k] = b.charCodeAt(k); return u.buffer; };
    var q = new Int16Array(dec(m.p)), f = new Float32Array(q.length); for (var k = 0; k < q.length; k++) { var c = k % 3; f[k] = m.b[0][c] + (q[k] + 32767) / 65534 * (m.b[1][c] - m.b[0][c]); }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(f, 3)); g.setIndex(new T.BufferAttribute(m.w === 2 ? new Uint16Array(dec(m.i)) : new Uint32Array(dec(m.i)), 1)); g.computeVertexNormals(); g.computeBoundingBox();
    return (AG[n] = g);
  }
  // a group that turns model space (z up, metres) into lab space (y up); s = lab units per metre
  function anatSpace(p, s) { var o = new T.Group(); o.rotation.x = -Math.PI / 2; o.scale.setScalar(s); p.add(o); return o; }
  // anchor on the front surface of organ n, inside the model-space box f(x, y, z) (y < 0 is the front)
  function pin(sp, n, f) {
    var P = anatGeo(n).attributes.position, s = new T.Vector3(), k = 0, fy = 9;
    for (var i = 0; i < P.count; i++) { var x = P.getX(i), y = P.getY(i), z = P.getZ(i); if (f(x, y, z)) { s.x += x; s.z += z; k++; fy = Math.min(fy, y); } }
    var a = new T.Object3D(); a.position.set(s.x / k, fy, s.z / k); sp.add(a); return a;
  }
  // point on organ a that is closest to organ b (where they join)
  function touch(sp, a, b) {
    var A = anatGeo(a).attributes.position, B = anatGeo(b).attributes.position, best = 9, bi = 0, step = Math.max(1, Math.floor(B.count / 3000));
    for (var i = 0; i < A.count; i++) { for (var j = 0; j < B.count; j += step) { var dx = A.getX(i) - B.getX(j), dy = A.getY(i) - B.getY(j), dz = A.getZ(i) - B.getZ(j), d2 = dx * dx + dy * dy + dz * dz; if (d2 < best) { best = d2; bi = i; } } }
    var o = new T.Object3D(); o.position.set(A.getX(bi), A.getY(bi), A.getZ(bi)); sp.add(o); return o;
  }
  function organ(sp, n, mat) { var me = add(sp, anatGeo(n), mat), a = new T.Object3D(); anatGeo(n).boundingBox.getCenter(a.position); sp.add(a); me.anchor = a; return me; }
  // put model point (center of organ n) at lab position (x, y, z) inside space group sp
  function centerOn(sp, n, x, y, z) { var c = anatGeo(n).boundingBox.getCenter(new T.Vector3()), s = sp.scale.x; sp.position.set(x - c.x * s, y - c.z * s, z + c.y * s); }
  var ORG = { stomach: 0xd9776a, liver: 0x7a3326, oes: 0xe0897e, pancreas: 0xe8c07a, si: 0xf0a896, li: 0xc77a6a, heart: 0xb3202f };
  function OM(n) { return M(ORG[n], { roughness: 0.5, side: T.DoubleSide }); }
  function buildDigSystemAnat(g) {
    var sp = anatSpace(g, 1.77); sp.position.set(0, 0.6 - 1.77 * 1.29, 0);
    var oes = organ(sp, 'oes', OM('oes')), st = organ(sp, 'stomach', OM('stomach')), liver = organ(sp, 'liver', OM('liver')), pan = organ(sp, 'pancreas', OM('pancreas')), si = organ(sp, 'si', OM('si')), li = organ(sp, 'li', OM('li'));
    var top = anatGeo('oes').boundingBox.max.z * 1.77 + sp.position.y, pink = M(0xe58a8a);
    var mouth = add(g, new T.TorusGeometry(0.035, 0.012, 8, 20), pink); mouth.position.set(0, 1.025, 0.17);
    lab('dig4', 'Mouth', mouth, '<b>Mouth</b>: teeth chew food; saliva starts digesting starch.', null, 'L');
    lab('dig4', 'Oesophagus (food pipe)', pin(sp, 'oes', function (x, y, z) { return z > 1.33 && z < 1.40; }), '<b>Oesophagus</b>: muscular tube that squeezes food down to the stomach.', null, 'L');
    lab('dig4', 'Liver', pin(sp, 'liver', function (x) { return x < -0.06; }), '<b>Liver</b>: makes bile, which helps digest fats.', null, 'L');
    lab('dig4', 'Stomach', pin(sp, 'stomach', function (x, y, z) { return x > 0.04 && z > 1.12; }), '<b>Stomach</b>: churns food with acid and juices.', null, 'R');
    lab('dig4', 'Pancreas', pan.anchor, '<b>Pancreas</b>: makes juices that digest proteins, fats and starch.', null, 'R');
    lab('dig4', 'Small intestine', si.anchor, '<b>Small intestine</b>: finishes digestion; nutrients are absorbed into the blood.', null, 'R');
    lab('dig4', 'Large intestine', pin(sp, 'li', function (x, y, z) { return x < -0.08 && z > 0.96 && z < 1.06; }), '<b>Large intestine</b>: absorbs water from what is left.', null, 'L');
  }
  // body coordinates: head y 1.4, feet y -1.7
  function buildDigSystem(g) {
    if (window.ANAT) return buildDigSystemAnat(g);
    var pink = M(0xe58a8a), mouth = add(g, new T.TorusGeometry(0.06, 0.02, 8, 20), pink); mouth.position.set(0, 1.27, 0.18);
    var oc = curve([[0, 1.25, 0.12], [0, 1.1, 0.02], [0.0, 0.8, 0.0], [0.02, 0.55, 0.02], [0.04, 0.42, 0.04]]), oes = add(g, tube(oc, 0.028, null, 40), pink);
    var st = stomachMesh(g, 0.42); st.position.set(0.06, 0.2, 0.04);
    var liver = add(g, SPH, M(0x7a3b26)); liver.scale.set(0.24, 0.1, 0.12); liver.position.set(-0.12, 0.38, 0.06); liver.rotation.z = -0.2;
    var sp = []; for (var i = 0; i <= 140; i++) { var a = i * 0.42, r = 0.06 + 0.1 * (i % 35) / 35; sp.push([Math.cos(a) * r * 1.3 + 0.0, 0.02 - i * 0.0026, 0.08 + Math.sin(a) * r * 0.5]); }
    var siC = curve(sp), si = add(g, tube(siC, 0.022, null, 300), M(0xf2b0a0));
    var liC = curve([[-0.26, -0.33, 0.06], [-0.27, 0.12, 0.06], [0.0, 0.16, 0.08], [0.26, 0.12, 0.06], [0.27, -0.3, 0.06], [0.06, -0.38, 0.05], [0.02, -0.5, 0.03]]), li = add(g, tube(liC, 0.04, null, 80), M(0xc77a6a));
    lab('dig4', 'Mouth', mouth, '<b>Mouth</b>: teeth chew food; saliva starts digesting starch.', null, 'L');
    lab('dig4', 'Oesophagus (food pipe)', oes, '<b>Oesophagus</b>: muscular tube that squeezes food down to the stomach.', V(0, 0.15, 0), 'L');
    lab('dig4', 'Liver', liver, '<b>Liver</b>: makes bile, which helps digest fats.', null, 'L');
    lab('dig4', 'Stomach', st, '<b>Stomach</b>: churns food with acid and juices.', V(0.12, 0.12, 0), 'R');
    lab('dig4', 'Small intestine', si, '<b>Small intestine</b>: finishes digestion; nutrients are absorbed into the blood.', V(0.05, -0.15, 0.08), 'R');
    lab('dig4', 'Large intestine', li, '<b>Large intestine</b>: absorbs water from what is left.', V(0.26, -0.15, 0.06), 'R');
    var whole = curve([[0, 1.25, 0.12], [0, 0.8, 0], [0.04, 0.42, 0.04], [0.06, 0.27, 0.06], [0.15, 0.12, 0.06], [0.25, 0.18, 0.05], [0.05, 0.0, 0.1], [-0.1, -0.15, 0.1], [0.05, -0.3, 0.1], [-0.26, -0.33, 0.06], [-0.27, 0.12, 0.06], [0.26, 0.12, 0.06], [0.27, -0.3, 0.06], [0.02, -0.5, 0.03]]);
    FOOD = add(g, SPH, M(0x8fd14f, { emissive: 0x224400 })); FOOD.scale.setScalar(0.035); FOOD.path = whole;
  }
  function buildCircSystem(g) {
    var h; if (window.ANAT) { h = new T.Group(); h.position.set(0.05, 0.62, 0.06); g.add(h); centerOn(anatSpace(h, 1.77), 'heart', 0, 0, 0); organ(h.children[0], 'heart', OM('heart')); h.userData.bs = 1; } else h = heartMesh(g, 0.16); heartPos = h;
    var red = M(0xd63a3a), blue = M(0x4a60c0);
    var routes = [
      [[0.05, 0.7, 0.06], [0.04, 0.95, 0.05], [0.06, 1.2, 0.08], [0.1, 1.45, 0.05]],
      [[0.05, 0.7, 0.06], [0.25, 0.92, 0.04], [0.45, 0.85, 0.02], [0.5, 0.35, 0.03], [0.56, -0.22, 0.04]],
      [[0.05, 0.7, 0.06], [-0.2, 0.92, 0.04], [-0.45, 0.85, 0.02], [-0.5, 0.35, 0.03], [-0.56, -0.22, 0.04]],
      [[0.05, 0.6, 0.06], [0.06, 0.1, 0.03], [0.1, -0.45, 0.03], [0.17, -1.0, 0.04], [0.19, -1.6, 0.06]],
      [[0.05, 0.6, 0.06], [0.0, 0.1, 0.03], [-0.1, -0.45, 0.03], [-0.17, -1.0, 0.04], [-0.19, -1.6, 0.06]]
    ];
    routes.forEach(function (r, i) {
      var a = curve(r), b = curve(r.map(function (p) { return [p[0] + (p[0] >= 0.05 ? -0.035 : 0.035), p[1], p[2] - 0.04]; }));
      var ta = add(g, tube(a, 0.016, null, 48), red), tb = add(g, tube(b, 0.014, null, 48), blue); FLOWC.push(a);
      if (i === 1) { lab('circ4', 'Arteries (away from heart)', ta, '<b>Arteries</b> carry blood rich in oxygen away from the heart.', V(0.03, 0.1, 0.02), 'R'); lab('circ4', 'Veins (back to heart)', tb, '<b>Veins</b> bring blood back to the heart.', V(-0.02, -0.2, 0.0), 'R'); }
    });
    lab('circ4', 'Heart', h, '<b>Heart</b>: the pump of the system.', V(0.04, 0.02, 0.04), 'L');
    lab('circ4', 'Blood', g, '<b>Blood</b>: a liquid tissue that carries oxygen, food and waste.', V(-0.5, 0.1, 0.05), 'L');
    var IMf = new T.InstancedMesh(SPH, M(0xff5a5a, { emissive: 0x550000 }), 40); g.add(IMf); FLOW = IMf;
  }
  // human figure sized to the Z-Anatomy skeleton (lab y = 1.77 * model z - 1.683)
  function bodyAnat(g, key) {
    var sp = anatSpace(g, 1.77); sp.position.set(0, 0.6 - 1.77 * 1.29, 0);
    var skel = organ(sp, 'skel', M(0xeee3c8, { roughness: 0.7, side: T.DoubleSide }));
    var lungs = organ(sp, 'lungs', M(0xf09aa8, { roughness: 0.6, transparent: true, opacity: 0.75, side: T.DoubleSide }));
    var skin = M(0xf1c7a5, { transparent: true, opacity: 0.24, depthWrite: false, roughness: 0.6 });
    var tprof = [[0.001, -0.25], [0.16, -0.24], [0.27, -0.15], [0.3, 0.0], [0.27, 0.1], [0.23, 0.2], [0.25, 0.35], [0.3, 0.52], [0.33, 0.68], [0.33, 0.78], [0.27, 0.85], [0.13, 0.89], [0.001, 0.9]].map(function (p) { return new T.Vector2(p[0], p[1]); });
    var torso = add(g, new T.LatheGeometry(tprof, 40), skin); torso.scale.z = 0.6;
    var neck = add(g, new T.CylinderGeometry(0.075, 0.085, 0.2, 20), skin); neck.position.y = 0.95;
    var head = add(g, SPH, skin); head.scale.set(0.15, 0.2, 0.17); head.position.set(0, 1.16, 0.01);
    var taper = function (a, b) { return function (u) { return a + (b - a) * u; }; };
    [-1, 1].forEach(function (s) {
      add(g, SPH, skin).scale.setScalar(0.085);
      var sh = g.children[g.children.length - 1]; sh.position.set(s * 0.33, 0.76, 0);
      add(g, tube(curve([[s * 0.34, 0.76, 0], [s * 0.39, 0.45, -0.01], [s * 0.42, 0.22, 0.0], [s * 0.47, -0.05, 0.04], [s * 0.5, -0.3, 0.06]]), 0.075, taper(1, 0.55), 40), skin);
      var hand = add(g, SPH, skin); hand.scale.set(0.035, 0.08, 0.05); hand.position.set(s * 0.51, -0.4, 0.07);
      add(g, tube(curve([[s * 0.16, -0.12, 0], [s * 0.16, -0.5, 0.01], [s * 0.15, -0.83, 0.02], [s * 0.14, -1.2, -0.01], [s * 0.13, -1.55, 0]]), 0.13, taper(1, 0.45), 48), skin);
      var foot = add(g, SPH, skin); foot.scale.set(0.055, 0.04, 0.13); foot.position.set(s * 0.13, -1.62, 0.07);
    });
    lab(key, 'Whole organism', torso, '<b>Organism</b>: one complete living thing. All its organ systems work together.', V(-0.25, 0.55, 0.1), 'L');
    lab(key, 'Lungs (respiratory system)', lungs.anchor, '<b>Respiratory system</b>: lungs take in oxygen and remove carbon dioxide.', V(0.08, 0.05, 0.05), 'R');
    var bone = new T.Object3D(); bone.position.set(0.15, -0.6, 0); g.add(bone);
    lab(key, 'Skeleton (bones)', bone, '<b>Skeletal system</b>: bones support the body, protect organs and help us move. Nerves, kidneys and other systems fill the same body and depend on each other.', null, 'R');
  }
  function body(g, key) {
    if (window.ANAT) return bodyAnat(g, key);
    var mat = M(0xf1c7a5, { transparent: true, opacity: 0.22, depthWrite: false, side: T.DoubleSide });
    var hd = add(g, SPH, mat); hd.scale.set(0.2, 0.25, 0.21); hd.position.y = 1.4;
    add(g, new T.CylinderGeometry(0.08, 0.09, 0.15, 16), mat).position.y = 1.13;
    var to = add(g, SPH, mat); to.scale.set(0.42, 0.72, 0.24); to.position.y = 0.38;
    [-1, 1].forEach(function (s) { var a = add(g, new T.CylinderGeometry(0.06, 0.05, 1.15, 12), mat); a.position.set(s * 0.52, 0.35, 0); a.rotation.z = s * 0.1; var l = add(g, new T.CylinderGeometry(0.1, 0.07, 1.25, 12), mat); l.position.set(s * 0.17, -1.05, 0); });
    lab(key, 'Whole organism', to, '<b>Organism</b>: one complete living thing. All its organ systems work together.', V(-0.3, 0.55, 0), 'L');
    lab(key, 'Other systems: bones, lungs, nerves…', hd, 'Other organ systems — skeletal, respiratory, nervous, excretory — fill the same body and depend on each other.', V(0.12, 0.1, 0), 'R');
  }
  function buildCircCell(g) {
    var mm = M(0xc8434f, { transparent: true, opacity: 0.6, depthWrite: false });
    var b = add(g, new T.BoxGeometry(1.6, 0.45, 0.4), mm);
    var br1 = add(g, new T.BoxGeometry(0.7, 0.35, 0.35), mm); br1.position.set(1.0, 0.3, 0); br1.rotation.z = 0.6;
    var br2 = add(g, new T.BoxGeometry(0.7, 0.35, 0.35), mm); br2.position.set(-1.0, -0.3, 0); br2.rotation.z = 0.6;
    for (var i = 0; i < 9; i++) { var s = add(g, new T.BoxGeometry(0.02, 0.46, 0.41), M(0x8a1f2a)); s.position.x = -0.72 + i * 0.18; }
    var nuc = add(g, SPH, M(0x6a3fa0)); nuc.scale.set(0.2, 0.1, 0.1);
    var dsc = add(g, new T.BoxGeometry(0.04, 0.48, 0.43), M(0xffd957)); dsc.position.x = 0.8;
    lab('circ1', 'Cell membrane', b, '<b>Cell membrane</b>: outer layer of the cell.', V(-0.4, 0.23, 0), 'L');
    lab('circ1', 'Nucleus', nuc, '<b>Nucleus</b>: controls the cell.', null, 'L');
    lab('circ1', 'Stripes (muscle fibres)', b, 'Heart muscle cells are <b>striped</b> and <b>branched</b>.', V(0.35, -0.23, 0.2), 'R');
    lab('circ1', 'Joins to the next cell', dsc, 'Special joins let the signal to beat pass from cell to cell.', null, 'R');
  }
  // ---- cut-away stomach: front of the wall removed, muscle layers peeled back in steps, lining folds, vessels
  var CLIP = [];
  function canvasTex(draw, rep) { var c = document.createElement('canvas'); c.width = c.height = 256; draw(c.getContext('2d')); var t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep, rep); return t; }
  function stripes(bg, fg, rot) { var t = canvasTex(function (g) { g.fillStyle = bg; g.fillRect(0, 0, 256, 256); g.strokeStyle = fg; for (var i = 0; i < 256; i += 8) { g.lineWidth = 2 + (i % 24 === 0 ? 1 : 0); g.beginPath(); g.moveTo(i + 2, 0); g.bezierCurveTo(i + 5, 90, i - 1, 170, i + 2, 256); g.stroke(); } }, 6); t.center.set(0.5, 0.5); t.rotation = rot; return t; }
  function rugae() { return canvasTex(function (g) { g.fillStyle = '#df8b80'; g.fillRect(0, 0, 256, 256); g.lineCap = 'round'; for (var r = 0; r < 256; r += 18) { g.strokeStyle = '#b55c56'; g.lineWidth = 6; g.beginPath(); for (var x = 0; x <= 256; x += 8) { var y = r + 7 * Math.sin(x / 19 + r) + 3 * Math.sin(x / 7 + r * 0.3); if (x) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke(); g.strokeStyle = '#f6c2b8'; g.lineWidth = 2; g.stroke(); } }, 4); }
  function shellGeo(base, off, mm, bump) { // copy of base pushed along its normals by off (metres); planar uv from front
    var g = base.clone(), P = g.attributes.position, N = base.attributes.normal, uv = new Float32Array(P.count * 2);
    for (var i = 0; i < P.count; i++) { var o2 = off + (bump ? bump(P.getX(i), P.getY(i), P.getZ(i)) : 0); P.setXYZ(i, P.getX(i) + N.getX(i) * o2, P.getY(i) + N.getY(i) * o2, P.getZ(i) + N.getZ(i) * o2); uv[2 * i] = (P.getX(i) - mm.min.x) / 0.13; uv[2 * i + 1] = (P.getZ(i) - mm.min.z) / 0.13; }
    g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
  }
  var ZD = null;
  function clipMat(sp, mat, nx, ny, nz, c, xd) { var L = new T.Plane(new T.Vector3(nx, ny, nz), -c), W = L.clone(); mat.clippingPlanes = (mat.clippingPlanes || []).concat([W]); CLIP.push({ l: L, w: W, o: sp }); if (xd !== undefined) { var L2 = new T.Plane(new T.Vector3(-1, 0, 0), xd), W2 = L2.clone(); mat.clippingPlanes.push(W2); mat.clipIntersection = true; CLIP.push({ l: L2, w: W2, o: sp }); if (ZD !== null) { var L3 = new T.Plane(new T.Vector3(0, 0, -1), ZD), W3 = L3.clone(); mat.clippingPlanes.push(W3); CLIP.push({ l: L3, w: W3, o: sp }); } } return mat; }
  function ptOn(g, f, off) { var P = g.attributes.position, N = g.attributes.normal, s = new T.Vector3(), n = new T.Vector3(), k = 0; for (var i = 0; i < P.count; i += 3) { var x = P.getX(i), y = P.getY(i), z = P.getZ(i); if (f(x, y, z)) { s.x += x; s.y += y; s.z += z; n.x += N.getX(i); n.y += N.getY(i); n.z += N.getZ(i); k++; } } if (!k) return null; s.divideScalar(k); return s.add(n.normalize().multiplyScalar(off || 0)); }
  function buildStomachCutaway(g) {
    g.rotation.set(0.15, -0.5, 0); var ss = anatSpace(g, 9.5); centerOn(ss, 'stomach', -0.05, -0.05, 0);
    var base = anatGeo('stomach'), bb = base.boundingBox, yc = (bb.min.y + bb.max.y) / 2 - 0.024; ZD = bb.min.z + 0.08; var A = function (p) { var o = new T.Object3D(); o.position.copy(p); ss.add(o); return o; };
    // layers, outside -> inside. Each is cut a little further back, so they show as steps around the opening.
    var L = [
      { k: 'serosa', off: 0, cut: yc + 0.008, mat: M(0xdc9a90, { roughness: 0.55 }) },
      { k: 'long', off: -0.0025, cut: yc + 0.0055, mat: M(0xffffff, { map: stripes('#b5474a', '#8a2a31', 0), roughness: 0.6 }) },
      { k: 'circ', off: -0.005, cut: yc + 0.003, mat: M(0xffffff, { map: stripes('#c0504f', '#902f35', Math.PI / 2), roughness: 0.6 }) },
      { k: 'obl', off: -0.0075, cut: yc, mat: M(0xffffff, { map: stripes('#c95a57', '#99363b', Math.PI / 4), roughness: 0.6, side: T.DoubleSide }) },
      { k: 'sub', off: -0.0095, cut: yc, mat: M(0xf0d6c4, { roughness: 0.8, side: T.DoubleSide }) }
    ];
    var XD = 0.006; L.forEach(function (l) { l.geo = shellGeo(base, l.off, bb); add(ss, l.geo, clipMat(ss, l.mat, 0, 1, 0, l.cut, XD)); });
    var rt = rugae(), mucG = shellGeo(base, -0.011, bb, function (x, y, z) { var w = Math.sin(z * 260 + 2.2 * Math.sin(x * 140) + 1.3 * Math.sin(y * 170)); return -0.0022 * Math.pow(Math.max(0, w), 3); });
    add(ss, mucG, clipMat(ss, M(0xffffff, { map: rt, bumpMap: rt, bumpScale: 4, roughness: 0.55, side: T.BackSide }), 0, 1, 0, yc, XD));
    var lamp = new T.PointLight(0xffffff, 0.7, 0, 0); lamp.position.set(0, 0, 1.2); g.add(lamp);
    // short piece of oesophagus entering at the top
    var cp = touch(ss, 'stomach', 'oes').position, oc = new T.CatmullRomCurve3([cp.clone().add(new T.Vector3(0.002, 0, -0.004)), cp.clone().add(new T.Vector3(-0.004, 0, 0.02)), cp.clone().add(new T.Vector3(-0.004, 0.002, 0.05))]);
    var oesT = add(ss, tube(oc, 0.0075, function (u) { return 1 - 0.15 * u; }, 24), M(0xdc9a90, { roughness: 0.55 }));
    // vessels along the two curvatures, with branches over the back wall
    var mid = (bb.min.y + bb.max.y) / 2, P = base.attributes.position, gc = [], lc = [], N = base.attributes.normal;
    for (var z = bb.min.z + 0.004; z < bb.max.z - 0.004; z += 0.006) {
      var bx = -9, bi = -1, sx = 9, si = -1;
      for (var i = 0; i < P.count; i += 2) { if (Math.abs(P.getZ(i) - z) > 0.003 || Math.abs(P.getY(i) - (yc + 0.04)) > 0.005) continue; var x = P.getX(i); if (x > bx) { bx = x; bi = i; } if (x < sx && P.getX(i) > -0.03) { sx = x; si = i; } }
      if (bi >= 0 && z > bb.min.z + 0.02) gc.push(new T.Vector3(P.getX(bi) + N.getX(bi) * 0.002, P.getY(bi), P.getZ(bi) + N.getZ(bi) * 0.002));
      if (si >= 0 && z > bb.min.z + 0.045) lc.push(new T.Vector3(P.getX(si) + N.getX(si) * 0.002, P.getY(si), P.getZ(si) + N.getZ(si) * 0.002));
    }
    gc.sort(function (a, b) { return a.z - b.z; }); lc.sort(function (a, b) { return a.z - b.z; });
    var red = clipMat(ss, M(0xd8333a, { roughness: 0.4 }), 0, 1, 0, yc - 0.05, XD), blue = clipMat(ss, M(0x4a63c8, { roughness: 0.4 }), 0, 1, 0, yc - 0.05, XD), yel = clipMat(ss, M(0xffd34a, { emissive: 0x332800 }), 0, 1, 0, yc - 0.05, XD);
    var vt = function (pts, r, m, dy) { if (pts.length < 2) return null; var c = new T.CatmullRomCurve3(pts.map(function (p) { return p.clone().add(new T.Vector3(0, dy, 0)); })); return add(ss, new T.TubeGeometry(c, 80, r, 8, false), m); };
    var art = vt(gc, 0.0011, red, -0.002), vn = vt(gc, 0.0011, blue, 0.002); vt(lc, 0.0009, red, -0.002); vt(lc, 0.0009, blue, 0.002);
    var nerve = vt(lc, 0.0006, yel, 0.005);
    // branches: from each curvature point across the back wall (snapped to the outer surface)
    var back = []; for (i = 0; i < P.count; i += 7) if (P.getY(i) > yc + 0.04) back.push(i);
    var snap = function (p) { var best = 9, bj = 0; back.forEach(function (j) { var dx = P.getX(j) - p.x, dz = P.getZ(j) - p.z, d = dx * dx + dz * dz; if (d < best) { best = d; bj = j; } }); return new T.Vector3(P.getX(bj) + N.getX(bj) * 0.0015, P.getY(bj) + N.getY(bj) * 0.0015, P.getZ(bj) + N.getZ(bj) * 0.0015); };
    var ctr = ptOn(base, function (x, y, z) { return x > -0.005 && z > ZD; }, 0);
    var rim = function (l, ang) { var Pq = l.geo.attributes.position, dx = Math.cos(ang), dz = Math.sin(ang), best = -9, bi = 0; for (var q = 0; q < Pq.count; q++) { var y = Pq.getY(q); if (y < l.cut || y > l.cut + 0.003 || Pq.getZ(q) < ZD) continue; var s = (Pq.getX(q) - ctr.x) * dx + (Pq.getZ(q) - ctr.z) * dz; if (s > best) { best = s; bi = q; } } return A(new T.Vector3(Pq.getX(bi), Pq.getY(bi), Pq.getZ(bi))); };

    // labels
    var band = function (l, f) { return function (x, y, z) { return y > l.cut && y < l.cut + 0.004 && f(x - ctr.x, z - ctr.z); }; };
    var pt = function (l, f) { return A(ptOn(l.geo, band(l, f), 0) || ctr); };
    lab('dig3', 'Oesophagus', touch(ss, 'stomach', 'oes'), 'Food enters from the <b>oesophagus</b> through a ring of muscle at the top.', V(0, 0.15, 0), 'L');
    lab('dig3', 'Duodenum (to small intestine)', touch(ss, 'stomach', 'si'), 'The stomach empties through the <b>pylorus</b> into the <b>duodenum</b>, the first part of the <b>small intestine</b>.', null, 'L');
    lab('dig3', 'Outer muscle layer (lengthwise)', rim(L[1], 0.9), '<b>Smooth muscle tissue</b>: fibres run along the length of the stomach.', null, 'R');
    lab('dig3', 'Middle muscle layer (circular)', rim(L[2], 0.05), '<b>Smooth muscle tissue</b>: fibres run around the stomach and squeeze it narrower.', null, 'R');
    lab('dig3', 'Inner muscle layer (slanting)', rim(L[3], -0.6), '<b>Smooth muscle tissue</b>: slanting fibres. The three layers pulling different ways churn the food.', null, 'R');
    lab('dig3', 'Lining with folds (epithelial tissue)', A(ptOn(mucG, function (x, y, z) { return y > yc + 0.02 && Math.abs(x - ctr.x) < 0.02 && Math.abs(z - ctr.z) < 0.02; }, 0) || ctr), '<b>Mucosa</b>: <b>epithelial (lining) tissue</b> in deep folds (rugae). It makes acid, mucus and digestive juices.', null, 'L');
    if (art) lab('dig3', 'Blood vessels (blood tissue)', A(snap(gc[Math.floor(gc.length * 0.6)].clone().lerp(ctr, 0.5))), '<b>Arteries</b> (red) bring oxygen and food; <b>veins</b> (blue) take blood away. Blood is a <b>connective tissue</b>.', null, 'R');
    if (nerve) lab('dig3', 'Nerve (nerve tissue)', A(lc[Math.floor(lc.length * 0.5)].clone().add(new T.Vector3(0, 0.005, 0))), '<b>Nerve tissue</b> carries messages that control the muscles and the juices.', null, 'L');
  }
  var V3 = Viewer3D({
    aria: '3D model of the levels of organisation in the human body',
    scene: function (TH, root) {
      T = TH; SPH = new T.SphereGeometry(1, 24, 16);
      ['dig1', 'dig2', 'dig3', 'sysD', 'body', 'circ1', 'circ2', 'circ3', 'sysC'].forEach(function (k) { G[k] = new T.Group(); root.add(G[k]); });
      buildDigCell(G.dig1); buildTissue(G.dig2, false); buildTissue(G.circ2, true); buildCircCell(G.circ1);
      if (window.ANAT) {
        buildStomachCutaway(G.dig3);
        var hw = new T.Group(); hw.position.y = -0.1; G.circ3.add(hw); var hs = anatSpace(hw, 12); centerOn(hs, 'heart', 0, 0, 0); var hm = organ(hs, 'heart', OM('heart')).anchor;
        lab('circ3', 'Cardiac muscle (wall)', hm, '<b>Cardiac muscle tissue</b> forms the thick wall that pumps.', V(0.3, -0.25, 0.3), 'R');
        lab('circ3', 'Aorta (main artery)', hm, '<b>Aorta</b>: carries blood out to the body.', V(0.05, 0.55, 0), 'R');
        lab('circ3', 'Vein bringing blood back', hm, '<b>Vena cava</b>: brings blood back from the body.', V(-0.3, 0.45, 0), 'L');
        lab('circ3', 'Lining, valves, nerves', hm, 'Lining tissue, valves (made of connective tissue) and nerves also make up the heart.', V(-0.35, -0.1, 0.3), 'L');
      } else {
      var st = stomachMesh(G.dig3, 1.9); st.position.set(-0.2, -0.05, 0);
      lab('dig3', 'From oesophagus', st, 'Food enters from the <b>oesophagus</b>.', V(-0.28, 1.0, 0), 'L');
      lab('dig3', 'Muscle tissue (wall)', st, '<b>Muscle tissue</b> in the wall squeezes and churns the food.', V(-0.35, 0.2, 0.3), 'L');
      lab('dig3', 'Lining tissue (inside)', st, '<b>Epithelial (lining) tissue</b> makes acid and digestive juices.', V(0.25, -0.3, 0.3), 'R');
      lab('dig3', 'Nerve & blood tissues', st, '<b>Nerve tissue</b> controls the muscles; <b>blood</b> brings oxygen and food.', V(0.5, -0.05, 0.2), 'R');
      lab('dig3', 'To small intestine', st, 'Food leaves to the <b>small intestine</b>.', V(0.85, 0.05, 0), 'R');
      var h = heartMesh(G.circ3, 1.5); h.position.y = -0.15;
      lab('circ3', 'Cardiac muscle (wall)', h.parts.lv, '<b>Cardiac muscle tissue</b> forms the thick wall that pumps.', V(0.3, -0.1, 0.3), 'R');
      lab('circ3', 'Aorta (main artery)', h.parts.ao, '<b>Aorta</b>: carries blood out to the body.', V(0.2, 0.3, 0), 'R');
      lab('circ3', 'Vein bringing blood back', h.parts.vc, '<b>Vena cava</b>: brings blood back from the body.', V(0, 0.3, 0), 'L');
      lab('circ3', 'Lining, valves, nerves', h.parts.rv, 'Lining tissue, valves (made of connective tissue) and nerves also make up the heart.', V(-0.3, 0, 0.3), 'L');
      }
      buildDigSystem(G.sysD); buildCircSystem(G.sysC);
      body(G.body, 'body');
    },
    frame: function (t) {
      CLIP.forEach(function (c) { c.o.updateMatrixWorld(true); c.w.copy(c.l).applyMatrix4(c.o.matrixWorld); });
      var v = window.__lvlVal(), c = v.chain, l = v.level, show = {};
      if (l === 1) show[c + '1'] = 1; else if (l === 2) show[c + '2'] = 1; else if (l === 3) show[c + '3'] = 1;
      else { show[c === 'dig' ? 'sysD' : 'sysC'] = 1; if (l === 5) show.body = 1; }
      var key = c + l + '';
      if (G._k !== key) { G._k = key; G._t = t; }
      var grow = Math.min(1, (t - G._t) / 0.5 + 0.2); if (!(grow > 0)) grow = 1;
      Object.keys(G).forEach(function (k) { if (k[0] === '_') return; G[k].visible = !!show[k]; G[k].scale.setScalar(show[k] ? 0.6 + 0.4 * (1 - Math.pow(1 - grow, 3)) : 1); });
      var dz = c === "dig" && l === 4; G.sysD.position.y = dz ? (window.ANAT ? -0.36 : -0.38) : 0; G.sysC.position.y = 0; G.body.position.y = 0;
      // beating heart, moving food, flowing blood
      var beat = 1 + 0.06 * Math.max(0, Math.sin(t * 7.5));
      var c0 = G.circ3.children[0]; if (c0) { if (!c0.userData.bs) c0.userData.bs = c0.scale.x; c0.scale.setScalar(c0.userData.bs * beat); }
      if (heartPos) heartPos.scale.setScalar((heartPos.userData.bs || 0.16) * beat);
      if (FOOD) FOOD.position.copy(FOOD.path.getPointAt((t * 0.06) % 1));
      if (FLOW) { var m = new T.Matrix4(); for (var i = 0; i < 40; i++) { var cv = FLOWC[i % 5], u = ((t * 0.25) + i / 40 * 1.7) % 1; var p = cv.getPointAt(u); m.makeScale(0.018, 0.018, 0.018); m.setPosition(p.x, p.y, p.z); FLOW.setMatrixAt(i, m); } FLOW.instanceMatrix.needsUpdate = true; }
      var labels = l <= 3 ? LBL[c + l] : (LBL[c === 'dig' ? 'dig4' : 'circ4'] || []).concat(l === 5 ? LBL.body : []);
      var ex = D[c][l - 1].ex;
      return { title: 'Level ' + l + ': ' + LV[l - 1] + ' — ' + ex, size: dz ? (window.ANAT ? 1.6 : 2.0) : (window.ANAT && l === 3 && c === 'dig') ? 1.75 : [(l === 1 && $('chain').value === 'dig' && window.SMC_BIN ? 1.9 : 2.6), 3.0, 2.4, 3.5, (window.ANAT ? 3.3 : 3.7)][l - 1], labels: labels || [] };
    }
  });
})();
