(function(){var P=CanvasRenderingContext2D.prototype,a=P.arc,e=P.ellipse;if(P.__safeArc)return;P.__safeArc=1;P.arc=function(x,y,r,s,t,cc){return a.call(this,x,y,Math.max(0,r),s,t,cc)};P.ellipse=function(x,y,rx,ry,ro,s,t,cc){return e.call(this,x,y,Math.max(0,rx),Math.max(0,ry),ro,s,t,cc)};})();
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var L = 40;              // bases in the model gene
  var PARENT_DIFF = 10;    // sites where the two sexual parents differ
  var BASES = 'ATGC', PAIR = { A: 'T', T: 'A', G: 'C', C: 'G' };
  var COL = { A: '#2e9d5b', T: '#dc143c', G: '#d9a400', C: '#1f74d6' };
  var PARENT = 'ATGCGTACCTAGGATCCATGGCTAACGTTAGCCATGCAGT';
  var PARENT_B = (function () { var s = PARENT.split(''); for (var i = 0; i < PARENT_DIFF; i++) { var k = 2 + i * 4; s[k] = BASES[(BASES.indexOf(s[k]) + 1) % 4]; } return s.join(''); })();

  function rng(seed) { var s = (seed >>> 0) || 1; return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  function f(x, d) { return Number(x.toFixed(d)).toString(); }
  function pct(x) { return x >= 0.001 ? f(x * 100, 1) + ' %' : x > 0 ? f(x * 100, 3) + ' %' : '0 %'; }

  // p = error chance per base copied; one division = one copy of L bases
  function model(rate, n, mode) {
    var p = rate / 100, exact1 = Math.pow(1 - p, L), cells = Math.pow(2, n);
    var exact = Math.pow(1 - p, L * n), changes = n * L * p;
    if (mode === 'sexual') { exact *= 2 * Math.pow(0.5, PARENT_DIFF); changes += PARENT_DIFF / 2; }
    return { rate: rate, p: p, n: n, mode: mode, perCopy: L * p, exact1: exact1, cells: Math.round(cells), exact: exact, expExact: exact * cells, changes: changes };
  }
  function val() { return model(+$('x').value, +$('y').value, $('mode').value); }
  // read by the 3D view (dna3d.js)
  window.__dnaVal = function () { var v = val(); return { v: v, prog: prog, err: copyErrors(v), tree: tree(v), src: v.mode === 'sexual' ? PARENT_B : PARENT }; };

  // sample lineage (deterministic per setting); value = number of differences from the original parent
  function tree(v) {
    var r = rng(1000 + Math.round(v.rate * 10) * 13 + v.n * 7 + (v.mode === 'sexual' ? 5 : 0));
    var gens = [[v.mode === 'sexual' ? -1 : 0]];
    for (var g = 1; g <= v.n; g++) {
      var row = [];
      gens[g - 1].forEach(function (m) {
        for (var c = 0; c < 2; c++) {
          var k = m;
          if (m < 0) { // zygote from two parents: count sites inherited from parent B
            k = 0; for (var s = 0; s < PARENT_DIFF; s++) if (r() < 0.5) k++;
            k = (k === 0 || k === PARENT_DIFF) ? 0 : Math.min(k, PARENT_DIFF - k);
          }
          for (var i = 0; i < L; i++) if (r() < v.p) k++;
          row.push(k);
        }
      });
      gens.push(row);
    }
    return gens;
  }

  function resize(c) {
    var r = c.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2);
    if (!r.width || !r.height) return null;
    var w = Math.max(280, r.width), h = Math.max(280, r.height);
    if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
    var g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0);
    return { g: g, w: w, h: h };
  }
  function bg(g, w, h) { var b = g.createLinearGradient(0, 0, w, h); b.addColorStop(0, '#fff'); b.addColorStop(1, '#eef3f9'); g.fillStyle = b; g.fillRect(0, 0, w, h); }
  function text(g, s, x, y, col, size, align, bold) {
    g.font = (bold ? '700 ' : '600 ') + size + 'px system-ui'; g.textAlign = align || 'center';
    g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.9)'; g.strokeText(s, x, y); g.fillStyle = col; g.fillText(s, x, y);
  }

  var prog = 0, copyNo = 0, last = 0, lastStep = '';
  function copyErrors(v) {
    var r = rng(77 + copyNo * 31 + Math.round(v.rate * 10)), err = [];
    for (var i = 0; i < L; i++) {
      var hit = r() < v.p, shift = 1 + Math.floor(r() * 3);
      err.push(hit ? BASES[(BASES.indexOf(PAIR[PARENT[i]]) + shift) % 4] : null);
    }
    return err;
  }

  function drawModel(v) {
    var o = resize($('model')); if (!o) return 'Hidden';
    var g = o.g, w = o.w, h = o.h; g.clearRect(0, 0, w, h); bg(g, w, h);
    g.fillStyle = '#002147'; g.font = '700 ' + Math.max(14, Math.min(19, w * 0.034)) + 'px system-ui'; g.textAlign = 'left';
    g.fillText('DNA copying before cell division', 16, 28, w - 32);
    g.fillStyle = '#63758b'; g.font = '12px system-ui'; g.fillText('Top: template strand. Below: new strand built by pairing A–T and G–C', 16, 46, w - 32);
    var fs = Math.max(10, Math.min(13, w * 0.022));
    var perRow = w < 560 ? 20 : 40, rows = L / perRow, mx = 22, bw = (w - 2 * mx) / perRow, bh = Math.min(22, bw * 1.1);
    var done = Math.min(L, Math.floor(prog * L)), err = copyErrors(v), y0 = 92, nErr = 0;
    var src = v.mode === 'sexual' ? PARENT_B : PARENT;
    for (var i = 0; i < L; i++) {
      var row = Math.floor(i / perRow), col = i % perRow, x = mx + col * bw, y = y0 + row * (bh * 2 + 30);
      var b = src[i]; g.fillStyle = COL[b]; g.fillRect(x + 1, y, bw - 2, bh);
      g.textAlign = 'center';
      if (bw > 11) { g.fillStyle = '#fff'; g.font = '700 ' + Math.min(12, bw * 0.6) + 'px system-ui'; g.fillText(b, x + bw / 2, y + bh * 0.72); }
      g.strokeStyle = '#9aa9bb'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + bw / 2, y + bh); g.lineTo(x + bw / 2, y + bh + 6); g.stroke();
      if (i < done) {
        var e2 = err[i] && err[i] !== PAIR[b] ? err[i] : null, nb = e2 || PAIR[b]; if (e2) nErr++;
        g.fillStyle = COL[nb]; g.fillRect(x + 1, y + bh + 6, bw - 2, bh);
        if (bw > 11) { g.fillStyle = '#fff'; g.font = '700 ' + Math.min(12, bw * 0.6) + 'px system-ui'; g.fillText(nb, x + bw / 2, y + bh * 1.72 + 6); }
        if (e2) { g.strokeStyle = '#002147'; g.lineWidth = 2.5; g.strokeRect(x, y + bh + 5, bw, bh + 2); text(g, '✗', x + bw / 2, y + 2 * bh + 22, '#dc143c', fs + 2, 'center', true); }
      }
      if (i === done && prog < 1) { g.fillStyle = 'rgba(0,33,71,.25)'; g.beginPath(); g.arc(x + bw / 2, y + bh + 6 + bh / 2, Math.max(4, bw * 0.55), 0, Math.PI * 2); g.fill(); }
    }
    text(g, 'Parent' + (v.mode === 'sexual' ? ' (gamete DNA)' : '') + ' strand', mx, y0 - 8, '#002147', fs - 1, 'left', true);
    var yAfter = y0 + rows * (bh * 2 + 30) + 8;
    text(g, prog >= 1 ? (nErr ? 'Copy finished: ' + nErr + ' base' + (nErr > 1 ? 's' : '') + ' changed (variation)' : 'Copy finished: exact copy') : 'Copying… base ' + (done + 1) + ' of ' + L, w / 2, yAfter, nErr ? '#dc143c' : '#13875b', fs, 'center', true);

    var gens = tree(v), top = yAfter + 28, bottom = h - 34, gh = (bottom - top - 8) / Math.max(1, v.n);
    text(g, v.mode === 'sexual' ? 'Zygote from two parents, then cell divisions' : 'Family tree of cells (each division = one DNA copy)', w / 2, top - 6, '#002147', fs, 'center', true);
    var exactCount = 0;
    for (var gi = 0; gi < gens.length; gi++) {
      var arr = gens[gi], yy = top + 8 + gi * gh, step = (w - 40) / arr.length, rad = Math.max(2, Math.min(9, step * 0.38, gh * 0.3));
      if (gi > 0) {
        var pstep = (w - 40) / gens[gi - 1].length;
        g.strokeStyle = '#c3cfdc'; g.lineWidth = 1;
        for (var k = 0; k < arr.length; k++) { g.beginPath(); g.moveTo(20 + pstep * (Math.floor(k / 2) + 0.5), yy - gh); g.lineTo(20 + step * (k + 0.5), yy); g.stroke(); }
      }
      for (var k2 = 0; k2 < arr.length; k2++) {
        var m = arr[k2];
        g.fillStyle = m < 0 ? '#8e44ad' : m === 0 ? '#13875b' : m === 1 ? '#f0a020' : m === 2 ? '#e0602a' : '#dc143c';
        g.beginPath(); g.arc(20 + step * (k2 + 0.5), yy, rad, 0, Math.PI * 2); g.fill();
        if (gi === gens.length - 1 && m === 0) exactCount++;
      }
    }
    var lg = [['#13875b', 'exact'], ['#f0a020', '1 change'], ['#e0602a', '2'], ['#dc143c', '3+']], lx = 16;
    lg.forEach(function (l) { g.fillStyle = l[0]; g.beginPath(); g.arc(lx + 5, h - 14, 5, 0, Math.PI * 2); g.fill(); g.fillStyle = '#182c46'; g.font = '11px system-ui'; g.textAlign = 'left'; g.fillText(l[1], lx + 13, h - 10); lx += g.measureText(l[1]).width + 30; });
    if (w > 420) { g.textAlign = 'right'; g.fillStyle = '#002147'; g.font = '700 11px system-ui'; g.fillText('This sample: ' + exactCount + ' of ' + gens[gens.length - 1].length + ' exact', w - 14, h - 10); }
    return prog >= 1 ? 'Copy complete — cell divides' : 'Pairing base ' + (done + 1) + ' of ' + L;
  }

  var trials = [];
  function drawInvestigation() {
    var o = resize($('investigation')); if (!o) return;
    var g = o.g, w = o.w, h = o.h, v = val(); g.clearRect(0, 0, w, h); bg(g, w, h);
    g.fillStyle = '#002147'; g.font = '700 ' + Math.max(14, Math.min(18, w * 0.033)) + 'px system-ui'; g.textAlign = 'left';
    g.fillText('Exact copies of the original vs generations', 16, 28, w - 32);
    var Lx = 58, R = w - 22, T = 64, B = h - 52;
    var X = function (n) { return Lx + n / 6 * (R - Lx); }, Y = function (q) { return B - q * (B - T); };
    g.strokeStyle = '#dce4ee'; g.lineWidth = 1; g.fillStyle = '#63758b'; g.font = '11px system-ui';
    for (var q = 0; q <= 100; q += 20) { g.beginPath(); g.moveTo(Lx, Y(q / 100)); g.lineTo(R, Y(q / 100)); g.stroke(); g.textAlign = 'right'; g.fillText(q, Lx - 6, Y(q / 100) + 4); }
    for (var n = 0; n <= 6; n++) { g.textAlign = 'center'; g.fillText(n, X(n), B + 16); }
    g.fillStyle = '#182c46'; g.font = '600 12px system-ui'; g.fillText('Generations of division', (Lx + R) / 2, B + 36);
    g.save(); g.translate(16, (T + B) / 2); g.rotate(-Math.PI / 2); g.fillText('Exact copies (%)', 0, 0); g.restore();
    g.strokeStyle = '#1f74d6'; g.setLineDash([6, 5]); g.lineWidth = 2; g.beginPath();
    for (var k = 0; k <= 60; k++) { var nn = k / 10, m = model(v.rate, nn, v.mode); if (k) g.lineTo(X(nn), Y(m.exact)); else g.moveTo(X(nn), Y(m.exact)); }
    g.stroke(); g.setLineDash([]);
    g.fillStyle = '#1f74d6'; g.textAlign = 'right'; g.font = '11px system-ui'; g.fillText('curve: ' + f(v.rate, 1) + ' errors/100 bases, ' + v.mode, R, T - 10);
    trials.forEach(function (tr, i) {
      g.fillStyle = tr.mode === 'sexual' ? '#8e44ad' : '#dc143c'; g.beginPath(); g.arc(X(tr.n), Y(tr.exact), 6, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#002147'; g.textAlign = 'center'; g.font = '700 11px system-ui'; g.fillText(String(i + 1), X(tr.n), Y(tr.exact) - 10);
    });
    g.strokeStyle = '#002147'; g.lineWidth = 2; g.beginPath(); g.arc(X(v.n), Y(v.exact), 8, 0, Math.PI * 2); g.stroke();
  }

  function stateOf(v) {
    if (v.mode === 'sexual') return 'Every offspring a new mix';
    if (v.rate === 0) return 'Clones (no variation)';
    if (v.exact > 0.8) return 'Mostly identical';
    if (v.exact > 0.3) return 'Similar, but varied';
    return 'Highly varied';
  }

  function update() {
    var v = val();
    var rt = f(v.rate, 1) + ' per 100 bases', gn = v.n + (v.n > 1 ? ' generations' : ' generation');
    $('xout').textContent = rt; $('yout').textContent = gn;
    $('ix').value = v.rate; $('iy').value = v.n; $('imode').value = v.mode; $('ixout').textContent = rt; $('iyout').textContent = gn;
    $('r1').textContent = f(v.perCopy, 2);
    $('r2').textContent = pct(v.exact1);
    $('r3').textContent = '2^' + v.n + ' = ' + v.cells;
    $('r4').textContent = f(v.expExact, 2) + ' (' + pct(v.exact) + ')';
    $('state').textContent = stateOf(v);
    $('equation').textContent = v.mode === 'sexual'
      ? 'Exact = 2 × (½)^' + PARENT_DIFF + ' × (1 − ' + f(v.p, 3) + ')^(' + L + '×' + v.n + ') = ' + pct(v.exact)
      : 'Exact = (1 − p)^(L×n) = (1 − ' + f(v.p, 3) + ')^(' + L + '×' + v.n + ') = ' + pct(v.exact);
    $('caption').textContent = 'Average changes per cell after ' + gn + ': ' + f(v.changes, 2);
    var ins;
    if (v.mode === 'sexual') ins = 'In sexual reproduction each offspring gets half its DNA from each parent. The parents here differ at ' + PARENT_DIFF + ' sites, so almost every offspring is a <strong>new combination</strong> (only ' + pct(2 * Math.pow(0.5, PARENT_DIFF)) + ' match a parent even with perfect copying). Copying errors add more on top, so sexual reproduction produces <strong>much more variation</strong> than asexual reproduction.';
    else if (v.rate === 0) ins = 'With perfect copying every daughter cell is an <strong>exact copy</strong>. Real cells never achieve this: the biochemical reactions that copy DNA always make a few errors, so offspring are similar but never absolutely identical.';
    else ins = 'Each DNA copy has about <strong>' + f(v.perCopy, 2) + ' changes</strong> in this 40-base gene, so only ' + pct(v.exact1) + ' of copies are exact. Errors are inherited and <strong>accumulate</strong>: after ' + gn + ' only ' + pct(v.exact) + ' of the ' + v.cells + ' cells still match the original. Offspring are <strong>similar but not identical</strong> — the basis of variation.';
    ins += v.rate >= 3 ? ' Too many changes can make the DNA unworkable and such a cell may die — the body design depends on reasonably accurate DNA copying.' : ' Some variation is useful: if the environment changes (for example water temperature rises), a few variants may survive where others die, helping the species last over time.';
    $('insight').innerHTML = ins;
    if (reduce) { prog = 1; if (!window.__r3ok) drawModel(v); $('phase').textContent = 'Animation paused (reduced motion)'; }
    drawInvestigation();
  }

  function frame(ts) {
    var dt = Math.min(0.05, (ts - (last || ts)) / 1000); last = ts;
    prog += dt / 4; // about 4 s per copy
    if (prog > 1.35) { prog = 0; copyNo++; }
    if (!$('explore').hidden) {
      var s = window.__r3ok ? (prog >= 1 ? 'Copy complete — cell divides' : 'Pairing base ' + (Math.min(L, Math.floor(prog * L)) + 1) + ' of ' + L) : drawModel(val());
      if (s !== lastStep) { lastStep = s; $('phase').textContent = s; }
    }
    requestAnimationFrame(frame);
  }

  ['x', 'y', 'mode'].forEach(function (id) { $(id).addEventListener('input', update); $(id).addEventListener('change', update); });
  $('ix').addEventListener('input', function () { $('x').value = this.value; update(); });
  $('iy').addEventListener('input', function () { $('y').value = this.value; update(); });
  $('imode').addEventListener('change', function () { $('mode').value = this.value; update(); });
  document.querySelectorAll('[data-page]').forEach(function (b) {
    b.addEventListener('click', function () {
      document.querySelectorAll('[data-page]').forEach(function (t) { t.setAttribute('aria-selected', t === b ? 'true' : 'false'); });
      document.querySelectorAll('.lab').forEach(function (p) { p.hidden = p.id !== b.dataset.page; });
      update();
    });
  });

  function render() {
    var body = $('trials'); body.textContent = '';
    if (!trials.length) { var td = body.insertRow().insertCell(); td.colSpan = 7; td.textContent = 'No readings yet'; return; }
    trials.forEach(function (t, i) {
      var tr = body.insertRow();
      [i + 1, t.mode === 'sexual' ? 'Sexual' : 'Asexual', f(t.rate, 1), t.n, t.cells, f(t.exact * 100, 2), f(t.changes, 2)].forEach(function (c) { tr.insertCell().textContent = String(c); });
    });
  }
  $('record').addEventListener('click', function () {
    var v = val(); trials.push(v); if (trials.length > 8) trials.shift(); render(); drawInvestigation();
    var pick = document.querySelector('input[name=pred]:checked'), msg = 'Trial recorded: ' + f(v.exact * 100, 2) + ' % exact copies.';
    var asx = trials.filter(function (t) { return t.mode === 'asexual' && t.rate > 0; });
    var lo = asx.filter(function (t) { return t.n === 1; }).pop(), hi = lo && asx.filter(function (t) { return t.n === 6 && t.rate === lo.rate; }).pop();
    var sx = trials.filter(function (t) { return t.mode === 'sexual'; }).pop(), ax = sx && trials.filter(function (t) { return t.mode === 'asexual' && t.n === sx.n && t.rate === sx.rate; }).pop();
    if (lo && hi) {
      msg = 'At ' + f(lo.rate, 1) + ' errors/100 bases, exact copies fell from ' + f(lo.exact * 100, 1) + ' % (1 gen) to ' + f(hi.exact * 100, 1) + ' % (6 gen). ' +
        (pick ? (pick.value === 'falls' ? 'Your prediction was correct: copying errors are inherited and accumulate.' : 'Check your prediction: errors are passed on, so variation builds up every generation.') : 'Now choose a prediction to compare.');
      if (ax) msg += ' Sexual vs asexual at ' + sx.n + ' gen: ' + f(sx.exact * 100, 2) + ' % vs ' + f(ax.exact * 100, 2) + ' % exact.';
    } else if (ax) msg = 'Same settings: sexual gives ' + f(sx.exact * 100, 2) + ' % exact vs asexual ' + f(ax.exact * 100, 2) + ' % — sexual reproduction makes far more variation.';
    else if (!pick) msg += ' Choose a prediction too.';
    $('feedback').textContent = msg;
  });
  $('clear').addEventListener('click', function () { trials = []; render(); drawInvestigation(); $('feedback').textContent = 'Readings cleared. Start a new investigation.'; });

  window.addEventListener('resize', update);
  update();
  if (!reduce) requestAnimationFrame(frame);
})();
