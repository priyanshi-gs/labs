/* Activity 3: one cell (ε, r) in three situations, all on the line V = ε − Ir:
   a load R (I = ε/(R + r), V < ε), a short circuit (R = 0, I = ε/r, V = 0) and a charger of emf Ec
   that drives current into the + terminal (I = (Ec − ε)/(R + r), V = ε + Ir). */
(function () {
  var C = LAB.COLORS;
  var st, s = 1, E = 6, r = 1, R = 5, Ec = 9, mode = 'load', phase = 0, setE, setR;

  function amp(i) { var a = Math.abs(i); return (a < 1 ? a.toFixed(3) : a < 100 ? a.toFixed(2) : a.toFixed(0)) + ' A'; }
  function volt(v) { return v.toFixed(2) + ' V'; }
  function watt(p) { return (p < 1 ? p.toFixed(3) : p < 100 ? p.toFixed(2) : p.toFixed(0)) + ' W'; }
  /** I > 0: out of the + terminal (discharging). I < 0: into the + terminal (charging). */
  function solve() {
    var I = mode === 'short' ? E / r : mode === 'load' ? E / (R + r) : (E - Ec) / (R + r);
    return { I: I, V: E - I * r, H: I * I * r, Isc: E / r };
  }

  function update() {
    var o = solve();
    LAB.$('s-R-box').style.display = mode === 'short' ? 'none' : '';
    LAB.$('s-C-box').style.display = mode === 'charge' ? '' : 'none';
    LAB.$('s-I').textContent = o.I === 0 ? '0 A' : amp(o.I) + (o.I > 0 ? ' out of +' : ' into +');
    LAB.$('s-V').textContent = volt(o.V);
    LAB.$('s-H').textContent = watt(o.H);
    var f;
    if (mode === 'load') f = '<span class="eq">I = ε/(R + r)</span> = ' + E + '/(' + R + ' + ' + r + ') = <b>' + amp(o.I) + '</b><br><span class="eq">V = ε − Ir</span> = ' + E + ' − ' + o.I.toFixed(3) + ' × ' + r + ' = <b>' + volt(o.V) + '</b>';
    else if (mode === 'short') f = '<span class="eq">I<sub>sc</sub> = ε/r</span> = ' + E + '/' + r + ' = <b>' + amp(o.I) + '</b><br><span class="eq">V = ε − Ir</span> = ' + E + ' − ' + E + ' = <b>0 V</b><br>Heat in the cell <span class="eq">ε²/r</span> = <b>' + watt(o.H) + '</b>';
    else {
      var Ic = -o.I;
      f = '<span class="eq">I = (E<sub>c</sub> − ε)/(R + r)</span> = (' + Ec + ' − ' + E + ')/(' + R + ' + ' + r + ') = <b>' + (Ic >= 0 ? '' : '−') + amp(Ic) + '</b> into +<br>';
      f += Ic >= 0 ? '<span class="eq">V = ε + Ir</span> = ' + E + ' + ' + Ic.toFixed(3) + ' × ' + r + ' = <b>' + volt(o.V) + '</b>' : 'Negative: the current really flows <b>out of</b> +, so <span class="eq">V = ε − Ir</span> = <b>' + volt(o.V) + '</b>';
    }
    LAB.$('s-formula').innerHTML = f;
    var t;
    if (mode === 'load') t = 'In normal use the cell drives current <b>out of its + terminal</b> through the load. Some of the emf is used up inside the cell, so the terminal voltage <b>V = ε − Ir = ' + volt(o.V) + '</b> is less than ε. On the graph the cell sits on the line V = ε − Ir, between I = 0 and the short-circuit point.';
    else if (mode === 'short') {
      t = 'A thick wire joins the terminals, so <b>R = 0</b> and only the internal resistance limits the current: <b>I = ε/r = ' + amp(o.I) + '</b>, the largest current this cell can give. All the emf is used inside, so <b>V = 0</b>, and the cell heats up at I²r = ε²/r = ' + watt(o.H) + '.';
      t += r <= 0.2 ? ' With such a small r the current is huge: a car battery can give hundreds of amperes, which is why it can turn a starter motor, and why a short circuit can melt wires and start a fire.' : ' A larger internal resistance limits the current, but the cell still drains fast and gets hot. <b>Never short-circuit a cell.</b>';
    } else if (o.I < 0) t = 'The charger\'s emf (' + Ec + ' V) is bigger than the cell\'s, so it pushes current <b>backwards</b> through the cell, into its + terminal. It has to overcome ε and also drive current through r, so the terminal voltage is <b>V = ε + Ir = ' + volt(o.V) + '</b>, more than ε. The energy is stored as chemical energy, with ' + watt(o.H) + ' lost as heat in r.';
    else if (o.I > 0) t = 'The charger\'s emf (' + Ec + ' V) is <b>less than ε</b>, so the cell wins: current flows out of its + terminal and the cell is <b>discharging</b> into the charger, with V = ε − Ir. Raise E<sub>c</sub> above ' + E + ' V to charge it.';
    else t = 'The two emfs are equal and opposite, so <b>no current</b> flows and V = ε. Raise E<sub>c</sub> a little to start charging.';
    LAB.$('s-explain').innerHTML = t;
  }

  function niceTicks(a, b, n) {
    var raw = (b - a) / n, mag = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / mag;
    var step = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * mag, out = [];
    for (var v = Math.ceil(a / step) * step; v <= b + 1e-9; v += step) out.push(+v.toFixed(3));
    return out;
  }

  function frame(dt) {
    var ctx = st.ctx, w = st.w, h = st.h; s = LAB.scale(st);
    ctx.clearRect(0, 0, w, h);
    var o = solve(), narrow = w < 600, heat = Math.min(1, o.H / (E * E / r));
    var cx0 = narrow ? 34 : Math.max(36, w * 0.04), cx1 = narrow ? w - 34 : w * 0.44;
    var y0 = 150, y1 = narrow ? Math.max(y0 + 70, h * 0.47) : Math.min(h - 80, y0 + 240), ym = (y0 + y1) / 2, xc = (cx0 + cx1) / 2;
    var len = Math.min(210, (cx1 - cx0) * 0.62);
    var loop = CIRC.path([[cx0, y1], [cx0, y0], [cx1, y0], [cx1, y1]], true);
    CIRC.wire(ctx, loop.pts);
    if (mode === 'short') CIRC.wire(ctx, [[cx1, y0], [cx1, y1]], 'rgba(255,90,0,.45)', 9);
    phase += LAB.clamp(28 * o.I, -280, 280) * dt;
    if (o.I !== 0) CIRC.dots(ctx, loop, phase, 26);
    var T = CIRC.realCell(ctx, xc, y0, 0, len, { glow: heat, eLabel: 'ε = ' + E + ' V', rLabel: 'r = ' + r + ' Ω' });
    if (heat > 0.02) {
      ctx.save(); ctx.strokeStyle = 'rgba(220,20,60,' + (0.25 + 0.6 * heat).toFixed(2) + ')'; ctx.lineWidth = 2; ctx.lineCap = 'round';
      var tnow = performance.now() / 300;
      for (var k = -1; k <= 1; k++) {
        var hx = xc + k * len * 0.28; ctx.beginPath();
        for (var j = 0; j <= 8; j++) { var yy = y0 + 30 + j * 3.2, xx = hx + Math.sin(tnow + j * 0.8 + k) * 3; if (j) ctx.lineTo(xx, yy); else ctx.moveTo(xx, yy); }
        ctx.stroke();
      }
      ctx.restore();
    }
    var vy = y0 - 64, vr = 13;
    CIRC.wire(ctx, [T.neg, [T.neg[0], vy], [xc - vr, vy]], C.oxford, 1.8);
    CIRC.wire(ctx, [[xc + vr, vy], [T.pos[0], vy], T.pos], C.oxford, 1.8);
    CIRC.meter(ctx, xc, vy, 0, vr, 'V');
    LAB.pill(ctx, volt(o.V), xc + vr + 8, vy - 22, { size: 12, align: 'left' });
    var ax = cx0 + (cx1 - cx0) * 0.7;
    if (mode === 'load') {
      var rh = LAB.clamp((y1 - y0) * 0.3, 18, 34);
      CIRC.resistor(ctx, cx1, ym, Math.PI / 2, rh);
      LAB.pill(ctx, 'R = ' + R + ' Ω', cx1 - rh - 12, ym, { bg: '#fff', color: C.oxford, size: 11.5, align: 'right' });
    } else if (mode === 'short') {
      CIRC.wire(ctx, [[cx1, y0], [cx1, y1]], C.oxford, 5);
      LAB.pill(ctx, 'R = 0', cx1 - 14, ym, { bg: '#fff', color: C.pos, size: 11.5, align: 'right' });
    } else {
      CIRC.cell(ctx, cx1, ym, -Math.PI / 2, 1.35);
      LAB.pill(ctx, 'charger ' + Ec + ' V', cx1 - 40, ym, { bg: '#fff', color: C.oxford, size: 11.5, align: 'right' });
      var rx = cx0 + (cx1 - cx0) * 0.3;
      CIRC.resistor(ctx, rx, y1, 0, LAB.clamp(26 * s, 18, 30));
      LAB.label(ctx, 'R = ' + R + ' Ω', rx, y1 + 24, { size: 11, color: C.oxford, weight: 700 });
    }
    CIRC.meter(ctx, ax, y1, 0, 12, 'A');
    LAB.pill(ctx, (o.I < 0 ? '−' : '') + amp(o.I), ax, y1 + 24, { size: 11.5 });
    // graph: the cell's line V = ε − Ir, from charging (I < 0) through to short circuit
    var gx, gy, gw, gh;
    if (narrow) { gx = 52; gw = w - gx - 26; gy = y1 + 64; gh = h - gy - 44; }
    else { gx = w * 0.5 + 44; gw = w - gx - 34; gy = 92; gh = h - gy - 70; }
    if (gh < 60) return;
    var xa = -0.6 * o.Isc, xb = 1.1 * o.Isc, ya = 0, yb = 1.6 * E;
    var g = LAB.graph(ctx, gx, gy, gw, gh, { x0: xa, x1: xb, y0: ya, y1: yb, xl: 'I (A)', yl: 'V (V)', xt: niceTicks(xa, xb, narrow ? 3 : 5), yt: niceTicks(0, yb, 4) });
    ctx.fillStyle = 'rgba(31,116,214,.08)'; ctx.fillRect(gx, gy, g.x(0) - gx, gh);
    ctx.strokeStyle = C.oxford; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(g.x(0), gy); ctx.lineTo(g.x(0), gy + gh); ctx.stroke();
    LAB.dashed(ctx, gx, g.y(E), gx + gw, g.y(E), 'rgba(220,20,60,.55)', 1.4);
    LAB.label(ctx, 'ε', gx + gw - 4, g.y(E) - 9, { size: 12, weight: 800, color: C.pos, align: 'right' });
    LAB.plot(ctx, g, function (x) { return E - r * x; }, xa, o.Isc, C.oxford, 2.5, [gx, gy, gw, gh]);
    LAB.label(ctx, 'charging', gx + 6, gy + gh - 12, { size: 10.5, align: 'left', color: C.neg, weight: 700 });
    LAB.pill(ctx, 'short circuit', g.x(o.Isc) - 6, g.y(0) - 16, { size: 10.5, align: 'right', bg: '#fff', color: C.pos });
    var px = LAB.clamp(o.I, xa, xb), py = LAB.clamp(o.V, ya, yb);
    ctx.fillStyle = C.yellow; ctx.strokeStyle = C.oxford; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(g.x(px), g.y(py), 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (px !== o.I) LAB.label(ctx, 'off the scale', g.x(px) + 10, g.y(py) - 14, { size: 10.5, align: 'left', color: C.oxford });
  }

  LAB.register('short', {
    init: function () {
      st = LAB.canvas(LAB.$('c-short'), function (x) { st = x; });
      setE = LAB.range('s-E', function (v) { return v + ' V'; }, function (v) { E = v; update(); });
      setR = LAB.range('s-r', function (v) { return v.toFixed(2) + ' Ω'; }, function (v) { r = v; update(); });
      LAB.range('s-R', function (v) { return v + ' Ω'; }, function (v) { R = v; update(); });
      LAB.range('s-C', function (v) { return v + ' V'; }, function (v) { Ec = v; update(); });
      LAB.seg('s-mode', function (v) { mode = v; update(); });
      LAB.$('s-pre').querySelectorAll('button').forEach(function (b) {
        b.addEventListener('click', function () { setE(+b.dataset.e); setR(+b.dataset.r); });
      });
      update();
    },
    frame: function (dt) { if (st.w) frame(dt); },
    show: function () { st.resize(); },
  });
})();
