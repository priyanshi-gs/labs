/* Activity 2: V–I graph of a mystery cell. The student changes R and records (I, V) readings;
   a least-squares line V = ε − rI gives ε (V-intercept), r (−slope) and the short-circuit current ε/r. */
(function () {
  var C = LAB.COLORS;
  var CELLS = [[6, 0.8], [1.5, 0.6], [2, 0.4], [3, 1.2], [4.5, 1.5], [9, 2.5], [1.5, 1.0], [12, 0.5]];
  var st, s = 1, ci = 0, E = 6, r = 0.8, R = 10, rows = [], reveal = false, phase = 0;

  function hash(n) { var x = Math.sin(n * 12.9898 + ci * 78.233) * 43758.5453; return x - Math.floor(x); }
  /** What the meters show: I to 0.01 A, V to 0.01 V, with a small fixed scatter for each setting. */
  function reading(Rv) {
    var I = E / (Rv + r), V = E - I * r + (hash(Rv * 7.3) - 0.5) * 0.008 * E;
    return { R: Rv, I: Math.round(I * 100) / 100, V: Math.round(V * 100) / 100 };
  }
  function fit() {
    var pts = rows, n = pts.length;
    if (n < 2) return null;
    var sx = 0, sy = 0, sxx = 0, sxy = 0;
    pts.forEach(function (p) { sx += p.I; sy += p.V; sxx += p.I * p.I; sxy += p.I * p.V; });
    var d = n * sxx - sx * sx;
    if (Math.abs(d) < 1e-9) return null;
    var b = (n * sxy - sx * sy) / d, a = (sy - b * sx) / n;
    return { E: a, r: -b, Isc: b < 0 ? -a / b : Infinity };
  }
  function niceStep(max, n) {
    var raw = max / (n || 4), mag = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / mag;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * mag;
  }
  function ticks(max, step) { var t = []; for (var v = 0; v <= max + 1e-9; v += step) t.push(+v.toFixed(3)); return t; }

  function update() {
    var m = reading(R), f = fit();
    LAB.$('i-I').textContent = m.I.toFixed(2) + ' A';
    LAB.$('i-V').textContent = m.V.toFixed(2) + ' V';
    LAB.$('i-E').innerHTML = (f ? f.E.toFixed(2) + ' V' : '—') + (reveal ? ' <small>(true ' + E + ' V)</small>' : '');
    LAB.$('i-r').innerHTML = (f ? f.r.toFixed(2) + ' Ω' : '—') + (reveal ? ' <small>(true ' + r + ' Ω)</small>' : '');
    var el = LAB.$('i-table');
    if (!rows.length) { el.className = 'sub'; el.innerHTML = 'No readings yet.'; }
    else {
      el.className = 'formula';
      el.innerHTML = '<table><tr><th>R (Ω)</th><th>I (A)</th><th>V (V)</th></tr>' + rows.slice().sort(function (a, b) { return b.R - a.R; }).map(function (p) {
        return '<tr><td>' + p.R + '</td><td>' + p.I.toFixed(2) + '</td><td>' + p.V.toFixed(2) + '</td></tr>';
      }).join('') + '</table>' + (f ? '<span class="eq">V = ε − rI</span>: best line V = ' + f.E.toFixed(2) + ' − ' + f.r.toFixed(2) + ' I<br>Short-circuit current <span class="eq">ε/r</span> = <b>' + (isFinite(f.Isc) ? f.Isc.toFixed(1) + ' A' : '∞') + '</b>' : '');
    }
    LAB.steps('i-steps', rows.length === 0 ? 0 : rows.length < 3 ? 1 : reveal ? 3 : 2);
    var t;
    if (!rows.length) t = 'This cell\'s emf and internal resistance are <b>hidden</b>. Whenever a current flows, the voltmeter reads the terminal voltage <b>V = ε − Ir</b>, not ε itself. Record readings of I and V for a few values of R and let the graph tell you ε and r.';
    else if (rows.length > 1 && !f) t = 'Your readings all have the same current, so they cannot fix a line. Record readings with <b>very different</b> values of R.';
    else if (rows.length === 1) t = 'One point cannot fix a line. Change R a lot (try a small and a large value) and record more readings. Notice that a <b>smaller R</b> gives a <b>bigger current</b> and a <b>lower</b> terminal voltage.';
    else {
      t = 'Your points lie on a straight line, <b>V = ε − rI</b>. Where it meets the V-axis (I = 0) the cell gives no current, so <b>V = ε ≈ ' + f.E.toFixed(2) + ' V</b>. The line falls by r volts for every ampere: <b>slope = −r</b>, so r ≈ ' + f.r.toFixed(2) + ' Ω. Where it meets the I-axis (V = 0) is the <b>short-circuit current ε/r ≈ ' + (isFinite(f.Isc) ? f.Isc.toFixed(1) : '∞') + ' A</b>.';
      if (rows.length === 2) t += ' Two points always fit a line exactly; record a third to check it.';
      if (reveal) {
        var eE = Math.abs(f.E - E) / E * 100, eR = Math.abs(f.r - r) / r * 100;
        t = 'Your graph gave ε = ' + f.E.toFixed(2) + ' V and r = ' + f.r.toFixed(2) + ' Ω. The true values are <b>ε = ' + E + ' V</b> and <b>r = ' + r + ' Ω</b> (within ' + Math.max(1, Math.ceil(eE)) + '% and ' + Math.max(1, Math.ceil(eR)) + '%). Real meters have limited precision, which is why we draw the <b>best straight line</b> through several points. Try a new mystery cell!';
      }
    }
    LAB.$('i-explain').innerHTML = t;
  }

  function record() {
    var m = reading(R);
    rows = rows.filter(function (p) { return p.R !== R; });
    rows.push(m);
    if (rows.length > 8) rows.shift();
    update();
  }
  function newCell() {
    var k = ci; while (k === ci) k = Math.floor(Math.random() * CELLS.length);
    ci = k; E = CELLS[k][0]; r = CELLS[k][1]; rows = []; reveal = false; LAB.$('i-show').checked = false; update();
  }

  function frame(dt) {
    var ctx = st.ctx, w = st.w, h = st.h; s = LAB.scale(st);
    ctx.clearRect(0, 0, w, h);
    var narrow = w < 600, m = reading(R), I = E / (R + r);
    var cx0 = narrow ? 34 : Math.max(36, w * 0.04), cx1 = narrow ? w - 34 : w * 0.42;
    var y0 = 150, y1 = narrow ? Math.max(y0 + 66, h * 0.46) : Math.min(h - 80, y0 + 240), ym = (y0 + y1) / 2, xc = (cx0 + cx1) / 2;
    var len = Math.min(210, (cx1 - cx0) * 0.62);
    var loop = CIRC.path([[cx0, y1], [cx0, y0], [cx1, y0], [cx1, y1]], true);
    CIRC.wire(ctx, loop.pts);
    phase += Math.min(260, 30 * I) * dt;
    CIRC.dots(ctx, loop, phase, 26);
    var T = CIRC.realCell(ctx, xc, y0, 0, len, { eLabel: reveal ? 'ε = ' + E + ' V' : 'ε = ?', rLabel: reveal ? 'r = ' + r + ' Ω' : 'r = ?' });
    var vy = y0 - 64, vr = 13;
    CIRC.wire(ctx, [T.neg, [T.neg[0], vy], [xc - vr, vy]], C.oxford, 1.8);
    CIRC.wire(ctx, [[xc + vr, vy], [T.pos[0], vy], T.pos], C.oxford, 1.8);
    CIRC.meter(ctx, xc, vy, 0, vr, 'V');
    LAB.pill(ctx, m.V.toFixed(2) + ' V', xc + vr + 8, vy - 22, { size: 12, align: 'left' });
    var rh = LAB.clamp((y1 - y0) * 0.3, 18, 34);
    CIRC.resistor(ctx, cx1, ym, Math.PI / 2, rh, { variable: true });
    LAB.pill(ctx, R + ' Ω', cx1 - rh - 12, ym, { bg: '#fff', color: C.oxford, size: 11.5, align: 'right' });
    CIRC.meter(ctx, xc, y1, 0, 12, 'A');
    LAB.pill(ctx, m.I.toFixed(2) + ' A', xc, y1 + 24, { size: 11.5 });
    // V–I graph
    var gx, gy, gw, gh;
    if (narrow) { gx = 56; gw = w - gx - 28; gy = y1 + 64; gh = h - gy - 44; }
    else { gx = w * 0.47 + 48; gw = w - gx - 36; gy = 92; gh = h - gy - 70; }
    if (gh < 60) return;
    var ys = niceStep(E * 1.15, 4), ymax = Math.ceil(E * 1.15 / ys) * ys;
    var xs = niceStep(E / r * 1.05, narrow ? 3 : 4), xmax = Math.ceil(E / r * 1.05 / xs) * xs;
    var g = LAB.graph(ctx, gx, gy, gw, gh, { x0: 0, x1: xmax, y0: 0, y1: ymax, xl: 'I (A)', yl: 'V (V)', xt: ticks(xmax, xs), yt: ticks(ymax, ys) });
    var f = fit(), box = [gx, gy, gw, gh];
    if (f && f.r > 0) {
      LAB.plot(ctx, g, function (x) { return f.E - f.r * x; }, 0, Math.min(xmax, f.Isc), C.oxford, 2, box);
      ctx.fillStyle = C.pos; ctx.beginPath(); ctx.arc(g.x(0), g.y(f.E), 5, 0, Math.PI * 2); ctx.fill();
      LAB.label(ctx, 'ε', g.x(0) + 9, g.y(f.E) - 11, { size: 12, align: 'left', color: C.pos, weight: 800 });
      if (f.Isc <= xmax) {
        ctx.beginPath(); ctx.arc(g.x(f.Isc), g.y(0), 5, 0, Math.PI * 2); ctx.fill();
        var right = g.x(f.Isc) + 92 < gx + gw;
        LAB.label(ctx, 'ε/r ≈ ' + f.Isc.toFixed(1) + ' A', g.x(f.Isc) + (right ? 9 : -9), g.y(0) - 13, { size: 11, align: right ? 'left' : 'right', color: C.pos, weight: 700 });
      }
      LAB.pill(ctx, 'ε ≈ ' + f.E.toFixed(2) + ' V · r = −slope ≈ ' + f.r.toFixed(2) + ' Ω', gx + gw, gy + 4, { size: 11, align: 'right', bg: '#fff', color: C.oxford });
    }
    if (reveal) LAB.plot(ctx, g, function (x) { return E - r * x; }, 0, Math.min(xmax, E / r), 'rgba(220,20,60,.45)', 1.5, box);
    rows.forEach(function (p) { ctx.fillStyle = C.oxford; ctx.beginPath(); ctx.arc(g.x(p.I), g.y(p.V), 4.5, 0, Math.PI * 2); ctx.fill(); });
    ctx.strokeStyle = C.oxford; ctx.fillStyle = C.yellow; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(g.x(m.I), g.y(m.V), 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  LAB.register('vi', {
    init: function () {
      st = LAB.canvas(LAB.$('c-vi'), function (x) { st = x; });
      LAB.range('i-R', function (v) { return v + ' Ω'; }, function (v) { R = v; update(); });
      LAB.$('i-rec').addEventListener('click', record);
      LAB.$('i-new').addEventListener('click', newCell);
      LAB.$('i-clear').addEventListener('click', function () { rows = []; update(); });
      LAB.$('i-show').addEventListener('change', function (e) { reveal = e.target.checked; update(); });
      update();
    },
    frame: function (dt) { if (st.w) frame(dt); },
    show: function () { st.resize(); },
  });
})();
