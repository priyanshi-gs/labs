/* Activity 1: a real cell = emf ε in series with internal resistance r. With an external resistance R,
   I = ε/(R + r) and the terminal voltage V = ε − Ir = IR. Open switch: I = 0, V = ε. */
(function () {
  var C = LAB.COLORS;
  var st, s = 1, E = 6, r = 1, R = 5, K = true, phase = 0, swPos = null;

  function amp(i) { return (i < 1 ? i.toFixed(3) : i.toFixed(2)) + ' A'; }
  function volt(v) { return v.toFixed(2) + ' V'; }
  function watt(p) { return (p < 1 ? p.toFixed(3) : p.toFixed(2)) + ' W'; }
  function solve() { var I = K ? E / (R + r) : 0; return { I: I, V: E - I * r, lost: I * r }; }

  function update() {
    var o = solve();
    LAB.$('t-I').textContent = amp(o.I);
    LAB.$('t-V').textContent = volt(o.V);
    LAB.$('t-Ir').textContent = volt(o.lost);
    LAB.$('t-PR').textContent = watt(o.I * o.I * R);
    LAB.$('t-Pr').textContent = watt(o.I * o.I * r);
    LAB.$('t-K').checked = K;
    LAB.$('t-formula').innerHTML = K
      ? '<span class="eq">I = ε/(R + r)</span> = ' + E + '/(' + R + ' + ' + r + ') = <b>' + amp(o.I) + '</b><br><span class="eq">V = ε − Ir</span> = ' + E + ' − ' + o.I.toFixed(3) + ' × ' + r + ' = <b>' + volt(o.V) + '</b><br>Check: <span class="eq">V = IR</span> = ' + o.I.toFixed(3) + ' × ' + R + ' = ' + volt(o.I * R)
      : 'Switch open: <span class="eq">I = 0</span>, so <span class="eq">V = ε − 0 × r = ε</span> = <b>' + volt(E) + '</b>';
    var t;
    if (!K) t = 'With the switch open <b>no current</b> flows, so nothing is lost across r and the voltmeter reads the <b>emf ε = ' + E + ' V</b>. The emf is the potential difference between the terminals of a cell when it gives <b>no current</b>.';
    else if (r === 0) t = 'This is an <b>ideal cell</b> (r = 0): no volts are lost inside, so V = ε = ' + E + ' V whatever R you choose. Real cells always have some internal resistance; raise r to see its effect.';
    else {
      t = 'The current also has to flow through the cell itself, whose electrolyte has <b>internal resistance r</b>. That uses up <b>Ir = ' + volt(o.lost) + '</b> inside the cell, so the terminals only get <b>V = ε − Ir = ' + volt(o.V) + '</b>.';
      if (R >= 10 * r) t += ' Here R is much bigger than r, so the current is small, the lost volts are small and <b>V ≈ ε</b>.';
      else if (Math.abs(R - r) < 0.05) t += ' Now <b>R = r</b>: the outside circuit gets the most power this cell can give (' + watt(o.I * o.I * R) + '), but an equal amount is wasted heating the cell.';
      else if (R < r) t += ' R is now <b>smaller than r</b>: more than half of the emf is lost inside the cell, which wastes ' + watt(o.I * o.I * r) + ' as heat. Make R tiny and V falls towards zero.';
      else t += ' Make R smaller: the current grows, Ir grows and the terminal voltage <b>drops</b>.';
    }
    LAB.$('t-explain').innerHTML = t;
  }

  function splitBar(ctx, x0, x1, y, o) {
    var bw = x1 - x0, fv = E ? o.V / E : 0;
    LAB.label(ctx, 'THE EMF ε = ' + E + ' V IS SHARED OUT', x0, y - 12, { size: 10.5, align: 'left', weight: 800, color: C.oxford });
    ctx.fillStyle = '#e6ebf2'; LAB.roundRect(ctx, x0, y, bw, 16, 8); ctx.fill();
    ctx.fillStyle = C.yellow; LAB.roundRect(ctx, x0, y, Math.max(8, bw * fv), 16, 8); ctx.fill();
    if (fv < 0.999) { ctx.fillStyle = C.pos; LAB.roundRect(ctx, x0 + bw * fv, y, Math.max(6, bw * (1 - fv)), 16, 8); ctx.fill(); }
    LAB.label(ctx, 'V = ' + volt(o.V) + ' across R', x0, y + 29, { size: 11, align: 'left', color: C.oxford, weight: 700 });
    LAB.label(ctx, 'Ir = ' + volt(o.lost) + ' inside', x1, y + 29, { size: 11, align: 'right', color: C.pos, weight: 700 });
  }

  function frame(dt) {
    var ctx = st.ctx, w = st.w, h = st.h; s = LAB.scale(st);
    ctx.clearRect(0, 0, w, h);
    var o = solve(), narrow = w < 600;
    var cx0 = narrow ? 34 : Math.max(44, w * 0.05), cx1 = narrow ? w - 34 : w * 0.56;
    var y0 = narrow ? 160 : 156, y1 = narrow ? Math.max(y0 + 130, h - 116) : Math.min(h - 70, y0 + 300), ym = (y0 + y1) / 2, xc = (cx0 + cx1) / 2;
    var len = Math.min(230, (cx1 - cx0) * 0.62);
    var loop = CIRC.path([[cx0, y1], [cx0, y0], [cx1, y0], [cx1, y1]], true);
    CIRC.wire(ctx, loop.pts);
    phase += Math.min(300, 45 * o.I) * dt;
    if (o.I > 0) CIRC.dots(ctx, loop, phase, 26);
    var T = CIRC.realCell(ctx, xc, y0, 0, len, { glow: K ? Math.min(1, o.I * o.I * r / 20) : 0, eLabel: 'ε = ' + E + ' V', rLabel: 'r = ' + r + ' Ω' });
    // voltmeter across the terminals
    var vy = y0 - 64, vr = 13;
    CIRC.wire(ctx, [T.neg, [T.neg[0], vy], [xc - vr, vy]], C.oxford, 1.8);
    CIRC.wire(ctx, [[xc + vr, vy], [T.pos[0], vy], T.pos], C.oxford, 1.8);
    CIRC.meter(ctx, xc, vy, 0, vr, 'V');
    LAB.pill(ctx, 'V = ' + volt(o.V), xc, vy - 28, { size: 12 });
    // rheostat, ammeter, switch
    var rh = LAB.clamp(30 * s, 22, 36);
    CIRC.resistor(ctx, cx1, ym, Math.PI / 2, rh, { variable: true });
    LAB.pill(ctx, 'R = ' + R + ' Ω', cx1 - rh - 14, ym, { bg: '#fff', color: C.oxford, size: 11.5, align: 'right' });
    var ax = cx0 + (cx1 - cx0) * 0.68, sx = cx0 + (cx1 - cx0) * 0.3;
    CIRC.meter(ctx, ax, y1, 0, 12, 'A');
    LAB.pill(ctx, 'I = ' + amp(o.I), ax, y1 + 25, { size: 11.5 });
    CIRC.sw(ctx, sx, y1, 0, 18, K);
    swPos = { x: sx, y: y1 };
    LAB.label(ctx, K ? 'K closed' : 'K open', sx, y1 + 25, { size: 11, color: C.oxford, weight: 700 });
    // emf shared out, and the V–R graph on wide stages
    if (narrow) splitBar(ctx, 18, w - 18, Math.min(h - 46, y1 + 62), o);
    else {
      var gx = w * 0.63 + 34, gw = w - gx - 34, gy = 96, gh = Math.min(190, h * 0.34);
      var yTop = Math.ceil((E + 0.5) / 2) * 2, yt = [];
      for (var v = 0; v <= yTop; v += yTop > 8 ? 4 : 2) yt.push(v);
      var g = LAB.graph(ctx, gx, gy, gw, gh, { x0: 0, x1: 40, y0: 0, y1: yTop, xl: 'R (Ω)', yl: 'V (V)', xt: [0, 10, 20, 30, 40], yt: yt });
      LAB.dashed(ctx, gx, g.y(E), gx + gw, g.y(E), 'rgba(220,20,60,.6)', 1.5);
      LAB.label(ctx, 'ε', gx + gw - 6, g.y(E) - 9, { size: 12, weight: 800, color: C.pos, align: 'right' });
      LAB.plot(ctx, g, function (x) { return E * x / (x + r); }, 0, 40, C.oxford, 2.5, [gx, gy, gw, gh]);
      if (K) { ctx.fillStyle = C.yellow; ctx.strokeStyle = C.oxford; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(g.x(R), g.y(o.V), 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
      LAB.label(ctx, 'V = εR/(R + r) rises towards ε as R grows', gx + gw / 2 - 12, gy + gh + 50, { size: 10.5 });
      splitBar(ctx, gx - 30, w - 24, Math.min(h - 46, gy + gh + 104), o);
    }
  }

  LAB.register('terminal', {
    init: function () {
      var canvas = LAB.$('c-terminal');
      st = LAB.canvas(canvas, function (x) { st = x; });
      LAB.drag(canvas, {
        hover: function (p) { return swPos && Math.hypot(p.x - swPos.x, p.y - swPos.y) < 28; },
        down: function (p) { if (!swPos || Math.hypot(p.x - swPos.x, p.y - swPos.y) > 28) return false; K = !K; update(); },
      });
      LAB.range('t-E', function (v) { return v + ' V'; }, function (v) { E = v; update(); });
      LAB.range('t-r', function (v) { return v.toFixed(1) + ' Ω'; }, function (v) { r = v; update(); });
      LAB.range('t-R', function (v) { return v + ' Ω'; }, function (v) { R = v; update(); });
      LAB.$('t-K').addEventListener('change', function (e) { K = e.target.checked; update(); });
      update();
    },
    frame: function (dt) { if (st.w) frame(dt); },
    show: function () { st.resize(); },
  });
})();
