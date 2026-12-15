(function(){var P=CanvasRenderingContext2D.prototype,a=P.arc,e=P.ellipse;if(P.__safeArc)return;P.__safeArc=1;P.arc=function(x,y,r,s,t,cc){return a.call(this,x,y,Math.max(0,r),s,t,cc)};P.ellipse=function(x,y,rx,ry,ro,s,t,cc){return e.call(this,x,y,Math.max(0,rx),Math.max(0,ry),ro,s,t,cc)};})();
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var SYN = 0.5; // ms delay per synapse

  // Brain parts (brain units; front of head faces left)
  var PART = {
    cerebrum: { name: 'Cerebrum', region: 'Forebrain', x: -0.2, y: -0.25, col: '#1f74d6' },
    hypothalamus: { name: 'Hypothalamus', region: 'Forebrain', x: -0.12, y: 0.36, col: '#7a4fc9' },
    midbrain: { name: 'Midbrain', region: 'Midbrain', x: 0.12, y: 0.42, col: '#13875b' },
    cerebellum: { name: 'Cerebellum', region: 'Hindbrain', x: 0.78, y: 0.56, col: '#d97a00' },
    medulla: { name: 'Medulla (oblongata)', region: 'Hindbrain', x: 0.3, y: 0.85, col: '#dc143c' }
  };
  var ACT = {
    read: { label: 'Reading / thinking', part: 'cerebrum', vol: true, rec: 'Eye', rp: [-1.2, 0.05], eff: 'Eye & speech muscles', ep: [-1.15, 0.2], syn: 6,
      note: 'Thinking, memory, reasoning and speaking are voluntary actions of the <strong>cerebrum</strong>, the largest, folded part of the forebrain. Association areas link information from the sensory areas with what is stored in memory.' },
    hot: { label: 'Feeling a hot object', part: 'cerebrum', vol: true, rec: 'Skin (hand)', rp: [-1.0, 1.5], eff: 'Arm muscles', ep: [-1.0, 1.5], syn: 4,
      note: 'Heat receptors in the skin send impulses to a <strong>sensory area of the cerebrum</strong>, where we become aware of the heat. (The quick pull-back itself is a spinal-cord reflex; the brain learns of it a moment later.)' },
    hunger: { label: 'Feeling hungry', part: 'hypothalamus', vol: false, rec: 'Stomach / blood sugar', rp: [0.3, 1.55], eff: 'Urge to eat (cerebrum)', ep: [-0.2, -0.25], syn: 3,
      note: 'The sensation of hunger comes from a centre in the <strong>forebrain</strong> (hypothalamus region), which also links the nervous system with hormones through the pituitary gland.' },
    walk: { label: 'Walking in a straight line', part: 'cerebellum', vol: true, rec: 'Inner ear & muscles', rp: [0.95, 0.2], eff: 'Leg muscles', ep: [0.3, 1.55], syn: 4,
      note: 'The <strong>cerebellum</strong> (hindbrain) makes voluntary movements precise and keeps posture and balance. Deciding to walk is the cerebrum; walking straight and steady is the cerebellum.' },
    cycle: { label: 'Riding a bicycle', part: 'cerebellum', vol: true, rec: 'Inner ear & muscles', rp: [0.95, 0.2], eff: 'Leg and arm muscles', ep: [0.3, 1.55], syn: 4,
      note: 'Balance and body posture while cycling are maintained by the <strong>cerebellum</strong>. If it is injured, movements become jerky and balance is lost.' },
    pick: { label: 'Picking up a pencil', part: 'cerebellum', vol: true, rec: 'Eye', rp: [-1.2, 0.05], eff: 'Hand muscles', ep: [-1.0, 1.5], syn: 5,
      note: 'The cerebrum decides to pick up the pencil; the <strong>cerebellum</strong> makes the hand movement precise (NCERT gives this as a cerebellum example).' },
    bp: { label: 'Blood pressure', part: 'medulla', vol: false, rec: 'Blood vessels', rp: [0.3, 1.55], eff: 'Heart & blood vessels', ep: [0.3, 1.55], syn: 2,
      note: 'Blood pressure is an <strong>involuntary</strong> action controlled by the <strong>medulla</strong> in the hindbrain. We cannot change it just by thinking about it.' },
    saliva: { label: 'Salivation', part: 'medulla', vol: false, rec: 'Tongue / smell', rp: [-0.95, 0.75], eff: 'Salivary glands', ep: [-0.95, 0.75], syn: 2,
      note: 'Salivation is an <strong>involuntary</strong> action of the <strong>medulla</strong> (hindbrain). Here the effector is a gland, not a muscle.' },
    vomit: { label: 'Vomiting', part: 'medulla', vol: false, rec: 'Stomach', rp: [0.3, 1.55], eff: 'Stomach & diaphragm', ep: [0.3, 1.55], syn: 2,
      note: 'Vomiting is controlled by the <strong>medulla</strong> in the hindbrain, along with other involuntary actions such as blood pressure and salivation.' },
    pupil: { label: 'Pupil size change', part: 'midbrain', vol: false, rec: 'Eye (retina)', rp: [-1.2, 0.05], eff: 'Iris muscles', ep: [-1.2, 0.05], syn: 2,
      note: 'Changing pupil size in bright light is an <strong>involuntary</strong> reflex handled by the <strong>midbrain</strong>. No thinking is needed, so it is fast.' }
  };

  function f(x, d) { return Number(x.toFixed(d)).toString(); }
  function calc(k, v, L) {
    var A = ACT[k], cond = 10 * L / v, syn = A.syn * SYN; // L cm -> m, /v s -> ms
    return { key: k, A: A, p: PART[A.part], v: v, L: L, cond: cond, syn: syn, t: cond + syn };
  }
  function val() { return calc($('act').value, +$('x').value, +$('y').value); }

  function resize(c) {
    var r = c.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2);
    if (!r.width || !r.height) return null;
    var w = r.width, h = r.height;
    if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
    var g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0);
    return { g: g, w: w, h: h };
  }
  function text(g, s, x, y, col, size, align, bold) {
    g.font = (bold ? '700 ' : '600 ') + size + 'px system-ui'; g.textAlign = align || 'center';
    g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.9)'; g.strokeText(s, x, y); g.fillStyle = col; g.fillText(s, x, y);
  }

  function drawBrain(g, w, h, hi, showLobes, marks) {
    var u = Math.min(w / 3.1, h / 2.6), cx = w * 0.5, cy = h * 0.4;
    var X = function (x) { return cx + x * u; }, Y = function (y) { return cy + y * u; };
    var bg = g.createLinearGradient(0, 0, w, h); bg.addColorStop(0, '#fff'); bg.addColorStop(1, '#eef3f9'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(31,116,214,.07)'; g.beginPath(); g.ellipse(X(0), Y(0.05), u * 1.2, u * 0.9, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#b8c4d3'; g.lineWidth = Math.max(4, u * 0.07); g.lineCap = 'round';
    g.beginPath(); g.ellipse(X(0), Y(0.05), u * 1.28, u * 0.98, 0, Math.PI * 0.95, Math.PI * 2.32); g.stroke();
    g.strokeStyle = hi === 'medulla' ? PART.medulla.col : '#e9a7a3'; g.lineWidth = u * 0.16;
    g.beginPath(); g.moveTo(X(0.15), Y(0.5)); g.quadraticCurveTo(X(0.3), Y(0.8), X(0.32), Y(1.6)); g.stroke();
    g.fillStyle = hi === 'cerebellum' ? '#f4b45c' : '#f2c9a0'; g.beginPath(); g.ellipse(X(0.78), Y(0.56), u * 0.36, u * 0.22, -0.2, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#b97a3c'; g.lineWidth = 1;
    for (var k = 1; k < 5; k++) { g.beginPath(); g.ellipse(X(0.78), Y(0.56), u * 0.36 * k / 5, u * 0.22 * k / 5, -0.2, Math.PI, Math.PI * 2); g.stroke(); }
    g.fillStyle = hi === 'cerebrum' ? '#a9cbf2' : '#f3cfd0'; g.strokeStyle = '#b3787a'; g.lineWidth = 2;
    g.beginPath(); g.ellipse(X(-0.05), Y(-0.05), u * 1.05, u * 0.66, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    g.strokeStyle = 'rgba(150,80,85,.35)'; g.lineWidth = 1.5;
    for (var i = 0; i < 7; i++) { var gx = -0.8 + i * 0.25; g.beginPath(); g.moveTo(X(gx), Y(-0.55 + Math.abs(gx) * 0.1)); g.bezierCurveTo(X(gx + 0.15), Y(-0.3), X(gx - 0.1), Y(-0.1), X(gx + 0.05), Y(0.2)); g.stroke(); }
    if (showLobes) {
      g.globalAlpha = 0.28;
      g.fillStyle = '#dc143c'; g.beginPath(); g.ellipse(X(-0.05), Y(-0.45), u * 0.12, u * 0.18, 0.3, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#1f74d6'; g.beginPath(); g.ellipse(X(0.22), Y(-0.42), u * 0.12, u * 0.18, 0.3, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#13875b'; g.beginPath(); g.ellipse(X(-0.65), Y(-0.1), u * 0.25, u * 0.25, 0, 0, Math.PI * 2); g.fill();
      g.globalAlpha = 1;
      var fsl = Math.max(10, Math.min(12, u * 0.09));
      text(g, 'Motor area', X(-0.12), Y(-0.68), '#a0102c', fsl, 'center', true);
      text(g, 'Sensory area', X(0.36), Y(-0.6), '#174f96', fsl, 'center', true);
      text(g, 'Association area', X(-0.65), Y(-0.08), '#0f6b48', fsl, 'center', true);
    }
    g.fillStyle = hi === 'hypothalamus' ? '#9b78e0' : '#d9cdee'; g.beginPath(); g.ellipse(X(-0.12), Y(0.36), u * 0.1, u * 0.07, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#c9b25a'; g.beginPath(); g.ellipse(X(-0.13), Y(0.5), u * 0.05, u * 0.05, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = hi === 'midbrain' ? '#3fb683' : '#bfe3d1'; g.beginPath(); g.ellipse(X(0.12), Y(0.42), u * 0.11, u * 0.09, 0.4, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#e2b2ae'; g.beginPath(); g.ellipse(X(0.22), Y(0.62), u * 0.11, u * 0.08, 0.3, 0, Math.PI * 2); g.fill();
    var fs = Math.max(11, Math.min(14, u * 0.1));
    var L = [['Cerebrum (forebrain)', 0.15, -0.86, 'cerebrum', 'center'], ['Hypothalamus', -0.3, 0.42, 'hypothalamus', 'right'], ['Pituitary', -0.22, 0.6, '', 'right'],
      ['Midbrain', 0.3, 0.34, 'midbrain', 'left'], ['Pons', 0.38, 0.68, '', 'left'], ['Cerebellum', 1.0, 0.86, 'cerebellum', 'center'], ['Medulla', 0.45, 0.98, 'medulla', 'left'], ['Spinal cord', 0.42, 1.45, '', 'left']];
    L.forEach(function (l) { text(g, l[0], X(l[1]), Y(l[2]), l[3] === hi ? PART[l[3]].col : '#182c46', fs, l[4], l[3] === hi); });
    text(g, 'Skull (cranium) with fluid cushion', X(0), Y(-1.06), '#63758b', Math.max(10, fs - 2), 'center', false);
    text(g, 'front', X(-1.35), Y(-0.6), '#63758b', Math.max(10, fs - 2), 'left', false);
    if (marks) marks.forEach(function (m, j) {
      g.fillStyle = m.ok ? '#13875b' : '#dc143c'; g.beginPath(); g.arc(X(m.x) + (j % 3) * 10 - 10, Y(m.y) + Math.floor(j / 3) * 10, 5, 0, Math.PI * 2); g.fill();
    });
    return { X: X, Y: Y, u: u };
  }

  function route(v) {
    var A = v.A, pts = [A.rp, [v.p.x, v.p.y]];
    if (A.ep[1] > 1 && A.part !== 'medulla') pts.push([PART.medulla.x, PART.medulla.y]);
    pts.push(A.ep);
    return pts;
  }
  function along(pts, s) {
    var L = [0], i;
    for (i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    var d = Math.min(1, s) * L[L.length - 1];
    for (i = 1; i < pts.length; i++) if (d <= L[i]) { var k = (d - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]); return { x: pts[i - 1][0] + k * (pts[i][0] - pts[i - 1][0]), y: pts[i - 1][1] + k * (pts[i][1] - pts[i - 1][1]), seg: i }; }
    return { x: pts[pts.length - 1][0], y: pts[pts.length - 1][1], seg: pts.length - 1 };
  }

  var pos = 0, last = 0, lastWhere = '';
  function drawModel(v) {
    var o = resize($('model')); if (!o) return '';
    var g = o.g, w = o.w, h = o.h; g.clearRect(0, 0, w, h);
    var M = drawBrain(g, w, h, v.A.part, $('lobes').checked);
    var pts = route(v), fs = Math.max(11, Math.min(13, M.u * 0.09));
    g.strokeStyle = 'rgba(0,33,71,.45)'; g.setLineDash([5, 5]); g.lineWidth = 2; g.beginPath();
    pts.forEach(function (q, i) { if (i) g.lineTo(M.X(q[0]), M.Y(q[1])); else g.moveTo(M.X(q[0]), M.Y(q[1])); }); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#ffc20e'; g.strokeStyle = '#002147'; g.lineWidth = 2;
    g.beginPath(); g.arc(M.X(v.A.rp[0]), M.Y(v.A.rp[1]), 7, 0, Math.PI * 2); g.fill(); g.stroke();
    var sideL = function (x) { return x < 0 ? 'left' : 'right'; };
    text(g, 'Receptor: ' + v.A.rec, Math.max(8, M.X(v.A.rp[0]) - (v.A.rp[0] < 0 ? 10 : -10)), M.Y(v.A.rp[1]) - 13, '#002147', fs, sideL(v.A.rp[0]), true);
    g.fillStyle = '#dc143c'; g.fillRect(M.X(v.A.ep[0]) - 6, M.Y(v.A.ep[1]) - 6, 12, 12);
    text(g, 'Effector: ' + v.A.eff, Math.max(8, M.X(v.A.ep[0]) - (v.A.ep[0] < 0 ? 10 : -10)), M.Y(v.A.ep[1]) + 22, '#a0102c', fs, sideL(v.A.ep[0]), true);
    var q = along(pts, pos), where;
    if (pos < 0.03) where = 'At receptor';
    else if (pos >= 1) where = 'Effector responds';
    else if (q.seg === 1) where = 'Sensory nerve → ' + v.p.name;
    else if (pts.length === 4 && q.seg === 2) where = 'Down through medulla';
    else where = 'Motor nerve → effector';
    for (var t = 0; t < 5; t++) { var r = along(pts, Math.max(0, pos - t * 0.02)); g.fillStyle = 'rgba(255,194,14,' + (1 - t * 0.18) + ')'; g.beginPath(); g.arc(M.X(r.x), M.Y(r.y), 7 - t, 0, Math.PI * 2); g.fill(); }
    g.strokeStyle = v.p.col; g.lineWidth = 3; g.beginPath(); g.arc(M.X(v.p.x), M.Y(v.p.y), M.u * 0.2 + Math.sin(pos * 12) * 2, 0, Math.PI * 2); g.stroke();
    return where;
  }

  var trials = [], NAMES = { cerebrum: 'Cerebrum', hypothalamus: 'Hypothalamus', midbrain: 'Midbrain', cerebellum: 'Cerebellum', medulla: 'Medulla' };
  function drawInvestigation() {
    var o = resize($('investigation')); if (!o) return;
    var marks = trials.map(function (t) { return { x: t.p.x, y: t.p.y, ok: t.pred === t.A.part }; });
    drawBrain(o.g, o.w, o.h, ACT[$('iact').value].part, false, marks);
    text(o.g, 'Dots: green = prediction correct, red = check again', 12, o.h - 12, '#182c46', 12, 'left', true);
  }

  function update() {
    var v = val();
    $('xout').textContent = v.v + ' m/s'; $('yout').textContent = v.L + ' cm';
    $('ix').value = v.v; $('ixout').textContent = v.v + ' m/s';
    $('r1').textContent = v.p.name; $('r2').textContent = v.p.region;
    $('r3').textContent = v.A.vol ? 'Voluntary' : 'Involuntary';
    $('r4').textContent = f(v.t, 1) + ' ms'; $('r5').textContent = v.A.eff;
    $('equation').textContent = 't = L ÷ v + synapses × 0.5 ms = ' + f(v.L / 100, 2) + ' m ÷ ' + v.v + ' m/s + ' + v.A.syn + ' × 0.5 ms = ' + f(v.cond, 1) + ' + ' + f(v.syn, 1) + ' = ' + f(v.t, 1) + ' ms';
    $('caption').textContent = v.A.label + ' → ' + v.p.name + ' (' + v.p.region + ')';
    $('insight').innerHTML = v.A.note + (v.v < 30 ? ' At only ' + v.v + ' m/s (a thin, slow fibre) the message takes ' + f(v.t, 0) + ' ms.' : ' Over ' + v.L + ' cm, a ' + v.v + ' m/s nerve delivers the message in about ' + f(v.t, 0) + ' ms, far faster than a hormone carried in blood.');
    if (reduce) { pos = 0.45; $('state').textContent = drawModel(v); }
    drawInvestigation();
  }

  function frame(ts) {
    var dt = Math.min(0.05, (ts - (last || ts)) / 1000); last = ts;
    var v = val();
    // slowed down roughly 100x+ so the impulse can be followed; longer t still animates slower
    pos += dt / Math.max(1.2, v.t * 0.08); if (pos > 1.25) pos = 0;
    if (!$('explore').hidden) { var wh = drawModel(v); if (wh && wh !== lastWhere) { lastWhere = wh; $('state').textContent = wh; } }
    requestAnimationFrame(frame);
  }

  ['x', 'y', 'act', 'lobes'].forEach(function (id) { $(id).addEventListener('input', update); $(id).addEventListener('change', update); });
  $('ix').addEventListener('input', function () { $('x').value = this.value; update(); });
  $('iact').addEventListener('change', function () { $('act').value = this.value; update(); });
  document.querySelectorAll('[data-page]').forEach(function (b) {
    b.addEventListener('click', function () {
      document.querySelectorAll('[data-page]').forEach(function (t) { t.setAttribute('aria-selected', t === b ? 'true' : 'false'); });
      document.querySelectorAll('.lab').forEach(function (p) { p.hidden = p.id !== b.dataset.page; });
      $('iact').value = $('act').value; update();
    });
  });

  function render() {
    var body = $('trials'); body.textContent = '';
    if (!trials.length) { var td = body.insertRow().insertCell(); td.colSpan = 7; td.textContent = 'No readings yet'; return; }
    trials.forEach(function (t, i) {
      var tr = body.insertRow();
      [i + 1, t.A.label, t.pred ? NAMES[t.pred] : '—', t.p.name, t.p.region, t.A.vol ? 'Yes' : 'No', f(t.t, 1)].forEach(function (c) { tr.insertCell().textContent = String(c); });
    });
  }
  $('record').addEventListener('click', function () {
    $('act').value = $('iact').value;
    var v = val(), pick = document.querySelector('input[name=pred]:checked');
    v.pred = pick ? pick.value : ''; trials.push(v); if (trials.length > 8) trials.shift(); render(); update();
    var right = trials.filter(function (t) { return t.pred === t.A.part; }).length;
    var msg = !pick ? 'Recorded: ' + v.A.label + ' is controlled by the ' + v.p.name + '. Choose a prediction next time.' :
      (v.pred === v.A.part ? 'Correct! ' : 'Not quite: ') + v.A.label + ' is controlled by the ' + v.p.name + ' (' + v.p.region + '), ' + (v.A.vol ? 'a voluntary' : 'an involuntary') + ' action.';
    var vol = trials.filter(function (t) { return t.A.vol; }), inv = trials.filter(function (t) { return !t.A.vol; });
    if (vol.length && inv.length) {
      var avg = function (a) { return a.reduce(function (s, t) { return s + t.t; }, 0) / a.length; };
      msg += ' Average time: voluntary ' + f(avg(vol), 1) + ' ms vs involuntary ' + f(avg(inv), 1) + ' ms (more synapses = more delay).';
    }
    $('feedback').textContent = msg + ' Score: ' + right + '/' + trials.length + '.';
  });
  $('clear').addEventListener('click', function () { trials = []; render(); drawInvestigation(); $('feedback').textContent = 'Readings cleared. Start a new investigation.'; });

  window.addEventListener('resize', update);
  update();
  if (reduce) $('state').textContent = 'Animation paused (reduced motion)';
  else requestAnimationFrame(frame);
})();
