(function(){var P=CanvasRenderingContext2D.prototype,a=P.arc,e=P.ellipse;if(P.__safeArc)return;P.__safeArc=1;P.arc=function(x,y,r,s,t,cc){return a.call(this,x,y,Math.max(0,r),s,t,cc)};P.ellipse=function(x,y,rx,ry,ro,s,t,cc){return e.call(this,x,y,Math.max(0,rx),Math.max(0,ry),ro,s,t,cc)};})();
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var GERM = 0.75;        // fraction of compatible pollen grains that germinate (model value)
  var RATE = 1.5;         // pollen tube growth, mm per hour (model value)
  var OVARY_MM = 2;       // extra distance inside the ovary to the ovules
  var POLLEN = '#e0a800', TUBE = '#c77700', PETAL = '#e85d8a', GREEN = '#2f8f4e';

  function model(pollen, ovules, style, t) {
    var tubes = Math.round(pollen * GERM);
    var dist = style + OVARY_MM;
    var grown = Math.min(dist, RATE * t);
    var reachT = dist / RATE;
    var reached = t >= reachT;
    var seeds = reached ? Math.min(tubes, ovules) : 0;
    return { pollen: pollen, ovules: ovules, style: style, t: t, tubes: tubes, dist: dist, grown: grown, reachT: reachT,
      reached: reached, seeds: seeds, unfert: ovules - seeds, possible: Math.min(tubes, ovules) };
  }
  function val() {
    var m = model(+$('x').value, +$('y').value, +$('sl').value, +$('t').value);
    m.type = $('ptype').value; m.after = $('after').checked; return m;
  }
  // read by the 3D view (flower3d.js)
  window.__flowerVal = function () { return val(); };
  function stage(v) {
    if (v.pollen === 0) return 'No pollination';
    if (v.after && v.reached && v.seeds > 0) return 'Fruit & seed formation';
    if (v.t === 0) return 'Pollination';
    if (!v.reached) return 'Pollen tube growing';
    return v.seeds > 0 ? 'Fertilisation done' : 'No pollen tubes';
  }
  function f(x, d) { return Number(x.toFixed(d)).toString(); }

  function resize(c) {
    var r = c.getBoundingClientRect(); if (!r.width || !r.height) return null;
    var d = Math.min(window.devicePixelRatio || 1, 2), w = r.width, h = r.height;
    if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
    var g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); return { g: g, w: w, h: h };
  }
  function text(g, s, x, y, col, size, align, bold) {
    g.font = (bold ? '700 ' : '600 ') + size + 'px system-ui'; g.textAlign = align || 'center'; g.fillStyle = col; g.fillText(s, x, y);
  }
  function label(g, s, x, y, tx, ty, fs) {
    g.strokeStyle = '#63758b'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(tx, ty); g.stroke();
    text(g, s, tx + (tx < x ? -4 : 4), ty + 4, '#182c46', fs, tx < x ? 'right' : 'left', true);
  }

  var clock = 0, last = 0;

  function geom(w, h) {
    var s = Math.min(w / 560, h / 520); s = Math.max(0.55, Math.min(1.25, s));
    var cx = w * 0.5, base = h * 0.9;
    var oy = h * 0.68, orx = 48 * s, ory = 60 * s;
    var stigY = h * 0.2;
    var ov = [], n = +$('y').value, rows = Math.ceil(n / 2);
    for (var i = 0; i < n; i++) {
      var side = i % 2 ? 1 : -1, row = Math.floor(i / 2);
      var yy = oy - ory * 0.6 + (rows > 1 ? row / (rows - 1) : 0.5) * ory * 1.2;
      ov.push([cx + side * orx * 0.45, yy]);
    }
    return { s: s, cx: cx, base: base, oy: oy, orx: orx, ory: ory, stigY: stigY, styleTop: stigY + 10 * s, ov: ov };
  }

  function drawModel(v) {
    var R = resize($('model')); if (!R) return;
    var g = R.g, w = R.w, h = R.h, G = geom(w, h), s = G.s, cx = G.cx;
    g.clearRect(0, 0, w, h);
    var fruit = v.after && v.reached && v.seeds > 0, fs = Math.max(10, Math.round(12 * s));
    // stalk and receptacle
    g.fillStyle = GREEN; g.fillRect(cx - 7 * s, G.oy + G.ory, 14 * s, h - (G.oy + G.ory));
    g.beginPath(); g.ellipse(cx, G.oy + G.ory + 4 * s, G.orx * 1.15, 12 * s, 0, 0, Math.PI * 2); g.fill();
    // sepals
    g.fillStyle = fruit ? '#8a9a5b' : '#4caf50';
    [-1, 1].forEach(function (d) { g.beginPath(); g.moveTo(cx + d * G.orx * 0.8, G.oy + G.ory); g.quadraticCurveTo(cx + d * G.orx * 2.2, G.oy + G.ory * 0.6, cx + d * G.orx * 2.4, G.oy + G.ory * 0.1); g.quadraticCurveTo(cx + d * G.orx * 1.6, G.oy + G.ory * 0.9, cx + d * G.orx * 0.8, G.oy + G.ory); g.fill(); });
    // petals (wither after fertilisation)
    if (!fruit) {
      g.fillStyle = PETAL;
      [-1, 1].forEach(function (d) { g.beginPath(); g.moveTo(cx + d * G.orx * 0.9, G.oy + G.ory * 0.8); g.quadraticCurveTo(cx + d * G.orx * 3.6, G.oy - G.ory * 0.6, cx + d * G.orx * 3.3, G.stigY + 30 * s); g.quadraticCurveTo(cx + d * G.orx * 2.2, G.oy - G.ory * 0.4, cx + d * G.orx * 0.9, G.oy + G.ory * 0.8); g.fill(); });
    } else {
      g.fillStyle = '#b98a7a';
      [-1, 1].forEach(function (d) { g.beginPath(); g.ellipse(cx + d * G.orx * 2.3, G.base - 6 * s, 26 * s, 7 * s, d * 0.3, 0, Math.PI * 2); g.fill(); });
      text(g, 'petals, sepals, stamens, style & stigma wither and fall', cx, Math.min(h - 30, G.base + 18 * s), '#63758b', fs, 'center');
    }
    // stamens
    var anth = [];
    if (!fruit) {
      [-1, 1].forEach(function (d) {
        var bx = cx + d * G.orx * 1.0, by = G.oy + G.ory * 0.7, tx = cx + d * G.orx * 2.0, ty = G.stigY + 70 * s;
        g.strokeStyle = '#9b7d3a'; g.lineWidth = 3 * s; g.beginPath(); g.moveTo(bx, by); g.quadraticCurveTo(cx + d * G.orx * 1.8, G.oy - 20 * s, tx, ty); g.stroke();
        g.fillStyle = '#d9a400'; g.beginPath(); g.ellipse(tx, ty - 10 * s, 7 * s, 14 * s, 0, 0, Math.PI * 2); g.fill();
        anth.push([tx, ty - 10 * s, d]);
      });
    }
    // ovary or fruit
    var orx = fruit ? G.orx * 1.45 : G.orx, ory = fruit ? G.ory * 1.15 : G.ory;
    g.fillStyle = fruit ? '#f28c28' : '#a7d7a0'; g.strokeStyle = fruit ? '#b85c00' : GREEN; g.lineWidth = 3 * s;
    g.beginPath(); g.ellipse(cx, G.oy, orx, ory, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    // style and stigma
    if (!fruit) {
      g.fillStyle = '#7fbf7a'; g.fillRect(cx - 6 * s, G.styleTop, 12 * s, G.oy - G.ory - G.styleTop + 4);
      g.fillStyle = '#5a9e55'; g.beginPath(); g.ellipse(cx, G.stigY, 20 * s, 10 * s, 0, 0, Math.PI * 2); g.fill();
    }
    // ovules / seeds
    var pathLen = G.oy - G.ory - G.styleTop;
    G.ov.forEach(function (o, i) {
      var ox = fruit ? cx + (o[0] - cx) * 1.3 : o[0], oy = o[1];
      var fert = v.reached && i < v.seeds;
      if (fruit) {
        if (!fert) { g.fillStyle = '#d6c7a1'; g.beginPath(); g.arc(ox, oy, 3 * s, 0, Math.PI * 2); g.fill(); return; }
        g.fillStyle = '#6b3f1d'; g.beginPath(); g.ellipse(ox, oy, 10 * s, 7 * s, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#e8d6a8'; g.beginPath(); g.arc(ox + 2 * s, oy, 3 * s, 0, Math.PI * 2); g.fill();
        return;
      }
      g.fillStyle = '#fff6d8'; g.strokeStyle = '#7a8f3a'; g.lineWidth = 1.5;
      g.beginPath(); g.ellipse(ox, oy, 9 * s, 7 * s, 0, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = fert ? '#dc143c' : '#2f5fb3'; g.beginPath(); g.arc(ox, oy, (fert ? 3.8 : 2.6) * s, 0, Math.PI * 2); g.fill();
    });
    // pollen grains and tubes
    if (!fruit && v.pollen > 0) {
      var frac = v.grown / v.dist, styleFrac = v.style / v.dist;
      for (var i = 0; i < v.pollen; i++) {
        var px = cx + ((i % 10) - 4.5) * 3.6 * s, py = G.stigY - 9 * s - Math.floor(i / 10) * 5 * s;
        var germ = i < v.tubes;
        if (germ && v.t > 0) {
          var target = i < G.ov.length ? G.ov[i] : [cx + ((i % 3) - 1) * 6 * s, G.oy - G.ory * 0.7];
          var sx = cx + ((i % 5) - 2) * 1.6 * s, tipx, tipy;
          g.strokeStyle = TUBE; g.lineWidth = 1.4; g.beginPath(); g.moveTo(px, py);
          if (frac <= styleFrac) { tipx = sx; tipy = G.styleTop + (frac / styleFrac) * pathLen; g.lineTo(sx, G.styleTop); g.lineTo(tipx, tipy); }
          else {
            var k = (frac - styleFrac) / (1 - styleFrac);
            g.lineTo(sx, G.styleTop); g.lineTo(sx, G.oy - G.ory);
            tipx = sx + (target[0] - sx) * k; tipy = (G.oy - G.ory) + (target[1] - (G.oy - G.ory)) * k; g.lineTo(tipx, tipy);
          }
          g.stroke();
          if (!v.reached) { var pulse = reduce ? 1 : 0.6 + 0.4 * Math.sin(clock * 6 + i); g.fillStyle = 'rgba(220,20,60,' + pulse.toFixed(2) + ')'; g.beginPath(); g.arc(tipx, tipy, 2.2 * s, 0, Math.PI * 2); g.fill(); }
        }
        g.fillStyle = germ ? POLLEN : '#b9a56a'; g.beginPath(); g.arc(px, py, 2.6 * s, 0, Math.PI * 2); g.fill();
      }
    }
    // pollen transfer (pollination)
    if (!fruit && v.pollen > 0 && v.t < 2) {
      var srcs = v.type === 'self' ? anth.map(function (q) { return [q[0], q[1]]; }) : [[w * 0.06, G.stigY - 10 * s], [w * 0.94, G.stigY + 10 * s]];
      srcs.forEach(function (src, j) {
        var mx = (src[0] + cx) / 2, my = G.stigY - 50 * s, ex = cx, ey = G.stigY - 12 * s;
        g.setLineDash([5, 5]); g.strokeStyle = v.type === 'self' ? '#b88600' : '#1f74d6'; g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(src[0], src[1]); g.quadraticCurveTo(mx, my, ex, ey); g.stroke(); g.setLineDash([]);
        for (var k = 0; k < 3; k++) {
          var p = reduce ? (k + 1) / 4 : ((clock * 0.4 + k / 3 + j * 0.17) % 1);
          var qx = (1 - p) * (1 - p) * src[0] + 2 * (1 - p) * p * mx + p * p * ex;
          var qy = (1 - p) * (1 - p) * src[1] + 2 * (1 - p) * p * my + p * p * ey;
          g.fillStyle = POLLEN; g.beginPath(); g.arc(qx, qy, 3 * s, 0, Math.PI * 2); g.fill();
        }
      });
      text(g, v.type === 'cross' ? 'pollen from another flower (insect / wind)' : 'pollen from this flower’s own anthers', 12, 22, v.type === 'cross' ? '#1f74d6' : '#b88600', fs, 'left', true);
    }
    // labels
    var lx = Math.min(w - 70, cx + G.orx * 3.0), llx = Math.max(110, cx - G.orx * 3.0);
    if (!fruit) {
      label(g, 'Stigma', cx + 20 * s, G.stigY, lx, G.stigY - 18 * s, fs);
      label(g, 'Style', cx + 6 * s, (G.styleTop + G.oy - G.ory) / 2, lx, (G.styleTop + G.oy - G.ory) / 2 + 10 * s, fs);
      label(g, 'Ovary', cx + G.orx, G.oy + G.ory * 0.3, lx, G.oy + G.ory * 0.6, fs);
      if (G.ov.length) label(g, 'Ovule (egg cell)', G.ov[0][0], G.ov[0][1], llx, G.oy - G.ory * 0.9, fs);
      if (anth[0]) label(g, 'Anther (pollen)', anth[0][0] - 6 * s, anth[0][1], llx, anth[0][1] - 30 * s, fs);
      label(g, 'Petal', cx - G.orx * 2.6, G.oy - G.ory * 0.2, Math.max(60, llx - 10), G.oy + G.ory * 0.4, fs);
    } else {
      label(g, 'Fruit (ripened ovary)', cx + orx, G.oy, Math.min(w - 140, cx + orx + 30 * s), G.oy - ory, fs);
      if (G.ov.length) label(g, 'Seed (ovule with embryo)', cx + (G.ov[0][0] - cx) * 1.3, G.ov[0][1], Math.max(150, cx - orx - 30 * s), G.oy - ory - 14 * s, fs);
    }
    text(g, '● egg cell', 12, h - 30, '#2f5fb3', fs, 'left');
    text(g, '● zygote (fertilised)', 12, h - 12, '#dc143c', fs, 'left');
  }

  // ---------- investigation graph ----------
  var trials = [];
  function drawInvestigation() {
    var R = resize($('investigation')); if (!R) return;
    var g = R.g, w = R.w, h = R.h;
    g.clearRect(0, 0, w, h);
    var L = 52, Rr = w - 18, T = 26, B = h - 52, ov = +$('iy').value;
    var X = function (p) { return L + p / 30 * (Rr - L); }, Y = function (sd) { return B - sd / 12 * (B - T); };
    g.strokeStyle = '#dce4ee'; g.lineWidth = 1; g.font = '11px system-ui'; g.fillStyle = '#63758b';
    for (var c = 0; c <= 12; c += 2) { g.beginPath(); g.moveTo(L, Y(c)); g.lineTo(Rr, Y(c)); g.stroke(); g.textAlign = 'right'; g.fillText(c, L - 6, Y(c) + 4); }
    for (var p = 0; p <= 30; p += 5) { g.textAlign = 'center'; g.fillText(p, X(p), B + 16); }
    text(g, 'Pollen grains on stigma', (L + Rr) / 2, B + 36, '#182c46', 12);
    g.save(); g.translate(16, (T + B) / 2); g.rotate(-Math.PI / 2); text(g, 'Seeds formed', 0, 0, '#182c46', 12); g.restore();
    g.strokeStyle = '#1f74d6'; g.setLineDash([6, 5]); g.lineWidth = 2; g.beginPath();
    for (var q = 0; q <= 30; q++) { var sd = Math.min(ov, Math.round(q * GERM)); if (q) g.lineTo(X(q), Y(sd)); else g.moveTo(X(q), Y(sd)); }
    g.stroke(); g.setLineDash([]);
    text(g, 'limit = ' + ov + ' ovules', Rr - 4, Y(ov) - 6, '#1f74d6', 11, 'right');
    trials.forEach(function (tr, i) {
      g.fillStyle = '#dc143c'; g.beginPath(); g.arc(X(tr.pollen), Y(tr.seeds), 6, 0, Math.PI * 2); g.fill();
      text(g, String(i + 1), X(tr.pollen), Y(tr.seeds) - 10, '#002147', 11, 'center', true);
    });
    var cur = model(+$('ix').value, ov, 10, 24);
    g.strokeStyle = '#002147'; g.lineWidth = 2; g.beginPath(); g.arc(X(cur.pollen), Y(cur.seeds), 8, 0, Math.PI * 2); g.stroke();
  }

  function update() {
    var v = val();
    $('xout').textContent = v.pollen + ' grains'; $('yout').textContent = v.ovules + ' ovules';
    $('slout').textContent = v.style + ' mm'; $('tout').textContent = f(v.t, 1) + ' h';
    $('ixout').textContent = $('ix').value + ' grains'; $('iyout').textContent = $('iy').value + ' ovules';
    $('r1').textContent = v.tubes + ' of ' + v.pollen;
    $('r2').textContent = f(v.grown, 1) + ' / ' + v.dist + ' mm';
    $('r3').textContent = f(v.reachT, 1) + ' h';
    $('r4').textContent = v.reached ? String(v.seeds) : '0 (tubes not there yet)';
    $('r5').textContent = String(v.reached ? v.unfert : v.ovules);
    $('state').textContent = stage(v);
    $('equation').innerHTML = 'Seeds = min(ovules, pollen tubes) = min(' + v.ovules + ', 0.75 × ' + v.pollen + ' ≈ ' + v.tubes + ') = ' + v.possible +
      '<br>Time to reach ovule = ' + v.dist + ' mm ÷ 1.5 mm/h = ' + f(v.reachT, 1) + ' h';
    $('caption').textContent = stage(v) + ' · ' + f(v.t, 1) + ' h after pollination';
    var ins;
    if (v.pollen === 0) ins = 'No pollen has reached the stigma, so <strong>no fertilisation</strong> can happen. Ovules stay unfertilised, no seeds form and the flower usually withers without making a fruit.';
    else if (v.t === 0) ins = '<strong>Pollination</strong> is the transfer of pollen grains from the anther (stamen) to the stigma (carpel). ' + (v.type === 'self' ? 'Here pollen comes from the <strong>same flower</strong> (self-pollination).' : 'Here pollen comes from <strong>another flower</strong>, carried by insects, wind or water (cross-pollination).') + ' Move the time slider to watch pollen tubes grow.';
    else if (!v.reached) ins = 'Each germinating pollen grain grows a <strong>pollen tube</strong> through the style towards an ovule, carrying the male germ cell. The tubes have grown ' + f(v.grown, 1) + ' of ' + v.dist + ' mm; a longer style means a longer wait (' + f(v.reachT, 1) + ' h here).';
    else if (v.after && v.seeds > 0) ins = 'After fertilisation the <strong>zygote divides to form the embryo</strong>, each fertilised ovule develops a tough coat and becomes a <strong>seed</strong>, and the <strong>ovary grows and ripens into a fruit</strong>. Petals, sepals, stamens, style and stigma shrivel and fall off. ' + (v.unfert ? v.unfert + ' unfertilised ovule(s) do not become seeds.' : 'Every ovule became a seed.');
    else if (v.seeds === 0) ins = 'None of the pollen grains germinated, so no pollen tube reached an ovule and no zygote formed.';
    else ins = '<strong>Fertilisation</strong>: the male germ cell from each pollen tube fuses with the female germ cell (egg) in an ovule to form a <strong>zygote</strong>. ' + v.seeds + ' of ' + v.ovules + ' ovules are fertilised. ' + (v.tubes > v.ovules ? 'Extra pollen tubes are wasted: each ovule is fertilised only once. ' : v.tubes < v.ovules ? 'Too few pollen tubes, so ' + v.unfert + ' ovule(s) stay unfertilised. ' : '') + 'Tick “Show changes after fertilisation” to see the fruit.';
    if (v.pollen > 0 && v.t > 0) ins += v.type === 'cross' ? ' Cross-pollination combines DNA from two parent plants, giving more <strong>variation</strong> in the offspring.' : ' Self-pollination uses germ cells from one plant, so the offspring show less variation.';
    $('insight').innerHTML = ins;
    if (!window.__r3ok) drawModel(v);
    drawInvestigation();
  }

  function frame(ts) {
    clock += Math.min(0.05, (ts - (last || ts)) / 1000); last = ts;
    if (!$('explore').hidden && !window.__r3ok) drawModel(val());
    requestAnimationFrame(frame);
  }

  ['x', 'y', 'sl', 't', 'ptype', 'after'].forEach(function (id) { $(id).addEventListener('input', update); $(id).addEventListener('change', update); });
  $('x').addEventListener('input', function () { $('ix').value = this.value; update(); });
  $('y').addEventListener('input', function () { $('iy').value = this.value; update(); });
  $('ix').addEventListener('input', function () { $('x').value = this.value; update(); });
  $('iy').addEventListener('input', function () { $('y').value = this.value; update(); });
  document.querySelectorAll('[data-page]').forEach(function (b) {
    b.addEventListener('click', function () {
      document.querySelectorAll('[data-page]').forEach(function (t) { t.setAttribute('aria-selected', t === b ? 'true' : 'false'); });
      document.querySelectorAll('.lab').forEach(function (p) { p.hidden = p.id !== b.dataset.page; });
      update();
    });
  });

  function render() {
    var body = $('trials'); body.textContent = '';
    if (!trials.length) { var td = body.insertRow().insertCell(); td.colSpan = 6; td.textContent = 'No readings yet'; return; }
    trials.forEach(function (t, i) {
      var tr = body.insertRow();
      [i + 1, t.pollen, t.ovules, t.tubes, t.seeds, t.unfert].forEach(function (c) { tr.insertCell().textContent = String(c); });
    });
  }
  $('record').addEventListener('click', function () {
    var v = model(+$('ix').value, +$('iy').value, 10, 24); trials.push(v); if (trials.length > 8) trials.shift(); render(); drawInvestigation();
    var pick = document.querySelector('input[name=pred]:checked'), msg = 'Trial recorded: ' + v.seeds + ' seed(s) from ' + v.pollen + ' pollen grains.';
    var a = trials.filter(function (t) { return t.pollen === 4 && t.ovules === 8; }).pop(), c = trials.filter(function (t) { return t.pollen === 24 && t.ovules === 8; }).pop();
    if (a && c) {
      msg = 'With 8 ovules: 4 grains → ' + a.seeds + ' seeds, 24 grains → ' + c.seeds + ' seeds. ' +
        (pick ? (pick.value === 'limit' ? 'Your prediction was correct: seeds level off because each ovule takes only one pollen tube.' : 'Check your prediction: seeds rise only until every ovule is fertilised, then stay at 8.') : 'Now choose a prediction to compare.');
    } else {
      if (trials.length > 1) {
        var p = trials[trials.length - 2];
        msg += (v.seeds === p.seeds && v.pollen > p.pollen && v.seeds === v.ovules) ? ' Seeds did not rise: every ovule is already fertilised, so ovules are the limit.' : ' Change from previous trial: ' + (v.seeds - p.seeds >= 0 ? '+' : '') + (v.seeds - p.seeds) + ' seeds.';
      }
      if (!pick) msg += ' Choose a prediction too.';
    }
    $('feedback').textContent = msg;
  });
  $('clear').addEventListener('click', function () { trials = []; render(); drawInvestigation(); $('feedback').textContent = 'Readings cleared. Start a new investigation.'; });

  window.addEventListener('resize', update);
  update();
  if (!reduce) requestAnimationFrame(frame);
})();
