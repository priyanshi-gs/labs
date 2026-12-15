(function(){var P=CanvasRenderingContext2D.prototype,a=P.arc,e=P.ellipse;if(P.__safeArc)return;P.__safeArc=1;P.arc=function(x,y,r,s,t,cc){return a.call(this,x,y,Math.max(0,r),s,t,cc)};P.ellipse=function(x,y,rx,ry,ro,s,t,cc){return e.call(this,x,y,Math.max(0,rx),Math.max(0,ry),ro,s,t,cc)};})();
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var N = 60, OPT = 30, N_CHR = 46;           // population size, usual temperature (°C), human diploid number
  // fixed standard-normal scores so the same population is redrawn every time
  var Z = (function () {
    var s = 12345, out = [];
    function r() { s = (s * 16807) % 2147483647; return s / 2147483647; }
    for (var i = 0; i < N; i++) { var u = Math.max(1e-9, r()), v = r(); out.push(Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)); }
    return out;
  })();

  function model(mode, err, temp) {
    var copySD = 0.15 + 0.35 * err;               // variation from DNA-copying errors alone (°C)
    var sd = mode === 'sexual' ? Math.sqrt(copySD * copySD + 2.2 * 2.2) : copySD; // new combinations from two parents add much more
    var tol = Z.map(function (z) { return OPT + sd * z; });
    var alive = tol.filter(function (t) { return t >= temp; }).length;
    return { mode: mode, err: err, temp: temp, sd: sd, tol: tol, alive: alive, pct: alive / N * 100,
      gamete: mode === 'sexual' ? N_CHR / 2 : null, offspring: N_CHR };
  }
  function val() { return model($('mode').value, +$('x').value, +$('y').value); }
  // read by the 3D view (sexual3d.js)
  window.__sexVal = function () { var v = val(); v.z = Z; return v; };
  function f(x, d) { return Number(x.toFixed(d)).toString(); }
  function resize(c) {
    var r = c.getBoundingClientRect(); if (!r.width || !r.height) return null;
    var d = Math.min(window.devicePixelRatio || 1, 2), w = r.width, h = r.height;
    if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
    var g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); return { g: g, w: w, h: h };
  }
  function text(g, s, x, y, col, size, align, bold) {
    g.font = (bold ? '700 ' : '600 ') + size + 'px system-ui'; g.textAlign = align || 'center';
    g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.9)'; g.strokeText(s, x, y); g.fillStyle = col; g.fillText(s, x, y);
  }
  function cell(g, x, y, r, fill, label) {
    g.fillStyle = fill; g.strokeStyle = '#002147'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); g.stroke();
    if (label) text(g, label, x, y + 4, '#002147', Math.max(9, r * 0.55), 'center', true);
  }
  function arrow(g, x1, y1, x2, y2, col) {
    g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 2; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
    var a = Math.atan2(y2 - y1, x2 - x1); g.beginPath(); g.moveTo(x2, y2);
    g.lineTo(x2 - 8 * Math.cos(a - 0.5), y2 - 8 * Math.sin(a - 0.5)); g.lineTo(x2 - 8 * Math.cos(a + 0.5), y2 - 8 * Math.sin(a + 0.5)); g.fill();
  }
  function tolColor(t) { var k = Math.max(0, Math.min(1, (t - 24) / 14)); return 'hsl(' + (210 - 200 * k) + ',70%,58%)'; }

  var tick = 0, last = 0, trials = [];
  function drawModel(v) {
    var o = resize($('model')); if (!o) return; var g = o.g, w = o.w, h = o.h;
    var fs = Math.max(10, Math.min(13, w * 0.022));
    g.clearRect(0, 0, w, h); g.fillStyle = '#f8fafd'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#002147'; g.font = '700 ' + Math.max(14, Math.min(19, w * 0.034)) + 'px system-ui'; g.textAlign = 'left';
    g.fillText(v.mode === 'sexual' ? 'Sexual reproduction: DNA from two parents' : 'Asexual reproduction: copies of one parent', 16, 28, w - 32);
    // ---- top: how the offspring's DNA is made ----
    var top = 50, sh = h * 0.34, r = Math.max(12, Math.min(24, w * 0.04)), cy = top + sh * 0.5;
    var pulse = reduce ? 1 : 0.5 + 0.5 * Math.sin(tick * 2);
    if (v.mode === 'sexual') {
      var xs = [w * 0.1, w * 0.32, w * 0.55, w * 0.82];
      cell(g, xs[0], cy - sh * 0.25, r, '#9cc3f0', '2n'); cell(g, xs[0], cy + sh * 0.25, r, '#f3a3b5', '2n');
      text(g, 'Parent 1', xs[0], cy - sh * 0.25 - r - 5, '#182c46', fs); text(g, 'Parent 2', xs[0], cy + sh * 0.25 + r + 15, '#182c46', fs);
      cell(g, xs[1], cy - sh * 0.25, r * 0.7, '#9cc3f0', 'n'); cell(g, xs[1], cy + sh * 0.25, r * 0.7, '#f3a3b5', 'n');
      arrow(g, xs[0] + r + 3, cy - sh * 0.25, xs[1] - r * 0.7 - 4, cy - sh * 0.25, '#1f74d6');
      arrow(g, xs[0] + r + 3, cy + sh * 0.25, xs[1] - r * 0.7 - 4, cy + sh * 0.25, '#dc143c');
      text(g, 'gametes: ' + v.gamete + ' each', xs[1], cy + 4, '#63758b', fs - 1);
      var m = xs[2] - r * 1.1 - 6 - (1 - pulse) * r * 0.6;
      arrow(g, xs[1] + r * 0.7, cy - sh * 0.2, m, cy - 4, '#1f74d6'); arrow(g, xs[1] + r * 0.7, cy + sh * 0.2, m, cy + 4, '#dc143c');
      g.save(); g.beginPath(); g.arc(xs[2], cy, r * 1.1, 0, Math.PI * 2); g.clip();
      g.fillStyle = '#9cc3f0'; g.fillRect(xs[2] - r * 1.1, cy - r * 1.1, r * 1.1, r * 2.2);
      g.fillStyle = '#f3a3b5'; g.fillRect(xs[2], cy - r * 1.1, r * 1.1, r * 2.2); g.restore();
      g.strokeStyle = '#002147'; g.lineWidth = 1.5; g.beginPath(); g.arc(xs[2], cy, r * 1.1, 0, Math.PI * 2); g.stroke();
      text(g, '2n=' + v.offspring, xs[2], cy + 4, '#002147', fs, 'center', true); text(g, 'Zygote', xs[2], cy + r * 1.1 + 15, '#182c46', fs);
      arrow(g, xs[2] + r * 1.2, cy, xs[3] - r - 4, cy, '#63758b');
      for (var k = 0; k < 3; k++) cell(g, xs[3] + (k - 1) * r * 0.9, cy + (k - 1) * r * 1.15, r * 0.5, tolColor(OPT + v.sd * Z[k * 7]), '');
      text(g, 'new mixes', xs[3], cy + r * 2.3, '#182c46', fs);
    } else {
      var xp = w * 0.14, xd = w * 0.5, xo = w * 0.82;
      cell(g, xp, cy, r, '#9cc3f0', '2n'); text(g, 'One parent', xp, cy + r + 15, '#182c46', fs);
      arrow(g, xp + r + 3, cy, xd - r * 1.8, cy, '#1f74d6');
      text(g, 'DNA copied (' + v.err + '% errors)', xd, cy - r - 8, '#63758b', fs - 1);
      cell(g, xd - r * 0.75 * pulse, cy, r * 0.8, '#9cc3f0', ''); cell(g, xd + r * 0.75 * pulse, cy, r * 0.8, '#9cc3f0', '');
      arrow(g, xd + r * 1.8, cy, xo - r - 4, cy, '#63758b');
      for (var j = 0; j < 3; j++) cell(g, xo + (j - 1) * r * 0.9, cy + (j - 1) * r * 1.15, r * 0.5, tolColor(OPT + v.sd * Z[j * 7]), '');
      text(g, 'near-identical copies', xo, cy + r * 2.3, '#182c46', fs);
    }
    // ---- bottom: heat tolerance of the population ----
    var L = 24, R = w - 18, B = h - 38, T = top + sh + 34, tmin = 22, tmax = 40;
    var X = function (t) { return L + (t - tmin) / (tmax - tmin) * (R - L); };
    g.strokeStyle = '#c4d0de'; g.lineWidth = 1; g.beginPath(); g.moveTo(L, B); g.lineTo(R, B); g.stroke();
    g.fillStyle = '#63758b'; g.font = '11px system-ui'; g.textAlign = 'center';
    for (var t = tmin; t <= tmax; t += 2) g.fillText(t, X(t), B + 15);
    g.fillText('Highest temperature each offspring can survive (°C)', (L + R) / 2, B + 30, R - L);
    text(g, 'Population of ' + N + ' offspring', L, T - 12, '#002147', fs, 'left', true);
    var xT = X(v.temp); g.fillStyle = 'rgba(220,20,60,.08)'; g.fillRect(L, T, Math.max(0, xT - L), B - T);
    g.strokeStyle = '#dc143c'; g.lineWidth = 2; g.setLineDash([6, 4]); g.beginPath(); g.moveTo(xT, T); g.lineTo(xT, B); g.stroke(); g.setLineDash([]);
    text(g, ' Water ' + v.temp + ' °C ', xT, T + 12, '#dc143c', fs, xT > w * 0.65 ? 'right' : 'left', true);
    var dr = Math.max(3, Math.min(6, (R - L) / 110)), step = dr * 2.2 / (R - L) * (tmax - tmin), bins = {};
    v.tol.forEach(function (tv, i) {
      var b = Math.round((tv - tmin) / step); bins[b] = (bins[b] || 0) + 1;
      var x = Math.max(L + dr, Math.min(R - dr, X(b * step + tmin))), y = Math.max(T + 22, B - dr - 2 - (bins[b] - 1) * dr * 2.2);
      var dead = tv < v.temp, wob = reduce ? 0 : Math.sin(tick * 3 + i) * 0.8;
      g.globalAlpha = dead ? 0.35 : 1; g.fillStyle = dead ? '#9aa6b5' : tolColor(tv);
      g.beginPath(); g.arc(x + wob, y, dr, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
    });
    text(g, v.alive + ' survive · ' + (N - v.alive) + ' die', R, T - 12, v.alive ? '#13875b' : '#dc143c', fs, 'right', true);
  }

  function drawInvestigation() {
    var o = resize($('investigation')); if (!o) return; var g = o.g, w = o.w, h = o.h;
    g.clearRect(0, 0, w, h); g.fillStyle = '#f8fafd'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#002147'; g.font = '700 16px system-ui'; g.textAlign = 'left'; g.fillText('Offspring surviving in each trial', 16, 28, w - 32);
    g.font = '11px system-ui'; g.fillStyle = '#1f74d6'; g.fillText('■ asexual', 16, 46); g.fillStyle = '#dc143c'; g.fillText('■ sexual', 90, 46);
    var L = 54, R = w - 18, T = 62, B = h - 50, Y = function (p) { return B - p / 100 * (B - T); };
    g.strokeStyle = '#dce4ee'; g.lineWidth = 1; g.fillStyle = '#63758b';
    for (var p = 0; p <= 100; p += 25) { g.beginPath(); g.moveTo(L, Y(p)); g.lineTo(R, Y(p)); g.stroke(); g.textAlign = 'right'; g.fillText(p + '%', L - 6, Y(p) + 4); }
    if (!trials.length) { g.textAlign = 'center'; g.fillText('Record trials to plot survival', (L + R) / 2, (T + B) / 2); return; }
    var bw = (R - L) / Math.max(trials.length, 4);
    trials.forEach(function (tr, i) {
      var x = L + i * bw + bw * 0.15, ww = bw * 0.7;
      g.fillStyle = tr.mode === 'sexual' ? '#dc143c' : '#1f74d6'; g.fillRect(x, Y(tr.pct), ww, B - Y(tr.pct));
      g.fillStyle = '#002147'; g.textAlign = 'center'; g.font = '700 11px system-ui';
      g.fillText(f(tr.pct, 0) + '%', x + ww / 2, Y(tr.pct) - 5);
      g.font = '11px system-ui'; g.fillText('#' + (i + 1), x + ww / 2, B + 15); g.fillText(tr.temp + ' °C', x + ww / 2, B + 29);
    });
  }

  function update() {
    var v = val();
    $('xout').textContent = v.err + ' %'; $('yout').textContent = v.temp + ' °C';
    $('imode').value = v.mode; $('ix').value = v.err; $('iy').value = v.temp; $('ixout').textContent = v.err + ' %'; $('iyout').textContent = v.temp + ' °C';
    $('r1').textContent = '± ' + f(v.sd, 1) + ' °C';
    $('r2').textContent = v.alive + ' / ' + N + ' (' + f(v.pct, 0) + '%)';
    $('r3').textContent = v.mode === 'sexual' ? v.gamete + ' (n)' : 'no gametes';
    $('r4').textContent = v.offspring + ' (2n)';
    $('state').textContent = v.alive === 0 ? 'Population wiped out' : v.temp <= OPT ? 'Environment unchanged' : v.pct < 25 ? 'A few variants survive' : 'Population survives';
    $('equation').textContent = (v.mode === 'sexual'
      ? 'Gamete (23) + gamete (23) → zygote (46)'
      : 'Parent (46) → copy (46) + copy (46)') + ' · spread ± ' + f(v.sd, 1) + ' °C → ' + v.alive + '/' + N + ' survive ' + v.temp + ' °C';
    $('caption').textContent = 'Usual water temperature ' + OPT + ' °C · now ' + v.temp + ' °C';
    var s;
    if (v.mode === 'asexual') s = 'DNA copying is never perfectly accurate, but with <strong>' + v.err + '% copying errors</strong> the offspring are almost identical to the parent (spread ± ' + f(v.sd, 1) + ' °C). ';
    else s = 'Each gamete carries <strong>half</strong> the chromosomes (23), so fusion restores 46 and the number stays constant every generation. Combining DNA from <strong>two individuals</strong> makes new combinations and far more variation (± ' + f(v.sd, 1) + ' °C). ';
    if (v.temp <= OPT) s += 'In a stable environment most offspring survive whichever way they are made.';
    else if (v.alive === 0) s += 'When the water warms to ' + v.temp + ' °C, <strong>no offspring</strong> can tolerate it, so the whole population dies out.';
    else s += 'At ' + v.temp + ' °C only the <strong>' + v.alive + '</strong> variants with higher heat tolerance survive and carry the population forward. Variation helps a species survive changes in its niche and is the basis of evolution.';
    $('insight').innerHTML = s;
    if (reduce && !window.__r3ok) drawModel(v);
    drawInvestigation();
  }
  function frame(ts) {
    var dt = Math.min(0.05, (ts - (last || ts)) / 1000); last = ts; tick += dt;
    if (!$('explore').hidden && !window.__r3ok) drawModel(val());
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
    if (!trials.length) { var td = body.insertRow().insertCell(); td.colSpan = 6; td.textContent = 'No readings yet'; return; }
    trials.forEach(function (t, i) {
      var tr = body.insertRow();
      [i + 1, t.mode === 'sexual' ? 'Sexual' : 'Asexual', t.err, t.temp, f(t.sd, 1), t.alive + ' (' + f(t.pct, 0) + '%)'].forEach(function (c) { tr.insertCell().textContent = String(c); });
    });
  }
  $('record').addEventListener('click', function () {
    var v = val(); trials.push(v); if (trials.length > 8) trials.shift(); render(); drawInvestigation();
    var pick = document.querySelector('input[name=pred]:checked'), msg = 'Trial recorded: ' + v.alive + ' of ' + N + ' survive at ' + v.temp + ' °C.';
    var a = trials.filter(function (t) { return t.mode === 'asexual' && t.temp > OPT; }).pop();
    var s = a && trials.filter(function (t) { return t.mode === 'sexual' && t.temp === a.temp; }).pop();
    if (a && s) {
      msg = 'At ' + a.temp + ' °C: asexual ' + f(a.pct, 0) + '% survive, sexual ' + f(s.pct, 0) + '% survive. ' +
        (pick ? (pick.value === 'sexual' ? 'Your prediction was correct: more variation means some offspring can cope.' : 'Check your prediction: the more varied (sexual) population keeps survivors.') : 'Now choose a prediction to compare.');
    } else if (!pick) msg += ' Choose a prediction too.';
    else msg += ' Record both modes at the same raised temperature.';
    $('feedback').textContent = msg;
  });
  $('clear').addEventListener('click', function () { trials = []; render(); drawInvestigation(); $('feedback').textContent = 'Readings cleared. Start a new investigation.'; });

  window.addEventListener('resize', update);
  update();
  if (!reduce) requestAnimationFrame(frame);
})();
