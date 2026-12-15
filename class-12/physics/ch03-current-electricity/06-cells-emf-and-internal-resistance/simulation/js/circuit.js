/* Circuit drawing helpers used by this lab's activities (classic script, loaded after common.js):
   wires, cells, resistors, bulbs, meters, switches, junction dots and moving charges along a path.
   Components are drawn centred on a point along a direction a (radians, 0 = left to right);
   each one first cuts the wire under it, so draw the wires first and the components on top. */
(function () {
  var C = LAB.COLORS;
  var CIRC = (window.CIRC = {});
  var WIRE = C.oxford;

  /** Polyline path with distance lookup. at(d) → {x, y, a}. */
  CIRC.path = function (pts, closed) {
    var p = pts.slice(); if (closed) p.push(pts[0]);
    var segs = [], L = 0;
    for (var i = 0; i < p.length - 1; i++) {
      var l = Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]);
      segs.push({ a: p[i], b: p[i + 1], l: l, s: L }); L += l;
    }
    return {
      pts: p, len: L, closed: !!closed,
      at: function (d) {
        if (!segs.length) return { x: p[0][0], y: p[0][1], a: 0 };
        d = closed ? ((d % L) + L) % L : LAB.clamp(d, 0, L);
        for (var i = 0; i < segs.length; i++) {
          var g = segs[i];
          if (d <= g.s + g.l || i === segs.length - 1) {
            var k = g.l ? (d - g.s) / g.l : 0;
            return { x: g.a[0] + (g.b[0] - g.a[0]) * k, y: g.a[1] + (g.b[1] - g.a[1]) * k, a: Math.atan2(g.b[1] - g.a[1], g.b[0] - g.a[0]) };
          }
        }
      },
      /** Distance along the path of the point nearest to (x, y). */
      nearest: function (x, y) {
        var best = 0, bd = Infinity;
        segs.forEach(function (g) {
          var dx = g.b[0] - g.a[0], dy = g.b[1] - g.a[1], l2 = dx * dx + dy * dy;
          var k = l2 ? LAB.clamp(((x - g.a[0]) * dx + (y - g.a[1]) * dy) / l2, 0, 1) : 0;
          var px = g.a[0] + dx * k, py = g.a[1] + dy * k, dd = Math.hypot(x - px, y - py);
          if (dd < bd) { bd = dd; best = g.s + k * g.l; }
        });
        return { d: best, dist: bd };
      },
    };
  };

  CIRC.wire = function (ctx, pts, color, w) {
    ctx.save();
    ctx.strokeStyle = color || WIRE; ctx.lineWidth = w || 2.5; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.stroke(); ctx.restore();
  };

  /** Moving charges (conventional current) along a path. phase grows with the current; negative runs backwards. */
  CIRC.dots = function (ctx, path, phase, gap, color, r) {
    if (!path.len) return;
    if (path.closed) gap = path.len / Math.max(1, Math.round(path.len / gap));
    var off = ((phase % gap) + gap) % gap;
    ctx.save(); ctx.fillStyle = color || C.pos;
    for (var d = off; d < path.len - 0.5; d += gap) {
      var q = path.at(d);
      ctx.beginPath(); ctx.arc(q.x, q.y, r || 3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  };

  /** Erases the wire (and any charges) under a component of half-length h. */
  function cut(ctx, h, w) {
    ctx.strokeStyle = '#fff'; ctx.lineWidth = w || 9; ctx.lineCap = 'butt';
    ctx.beginPath(); ctx.moveTo(-h, 0); ctx.lineTo(h, 0); ctx.stroke();
  }
  function lead(ctx, x1, x2) {
    ctx.strokeStyle = WIRE; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x1, 0); ctx.lineTo(x2, 0); ctx.stroke();
  }
  function local(ctx, x, y, a) { ctx.save(); ctx.translate(x, y); ctx.rotate(a || 0); }

  /**
   * Cell symbol. The long (+) plate faces direction a. sz ≈ 1 for a normal size.
   * opts.signs: draw small + and − marks; opts.dim: draw faded.
   */
  CIRC.cell = function (ctx, x, y, a, sz, opts) {
    opts = opts || {}; sz = sz || 1;
    var g = 5 * sz, hl = 15 * sz, hs = 8 * sz, h = 12 * sz;
    local(ctx, x, y, a);
    if (opts.dim) ctx.globalAlpha = 0.35;
    cut(ctx, h + 1, 10);
    lead(ctx, -h, -g); lead(ctx, g, h);
    ctx.lineCap = 'butt';
    ctx.strokeStyle = WIRE; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(g, -hl); ctx.lineTo(g, hl); ctx.stroke();
    ctx.lineWidth = 5.5;
    ctx.beginPath(); ctx.moveTo(-g, -hs); ctx.lineTo(-g, hs); ctx.stroke();
    ctx.restore();
    if (opts.signs !== false) {
      // + and − beside the plates, kept upright
      var ux = Math.cos(a || 0), uy = Math.sin(a || 0), nx = -uy, ny = ux, off = hl + 7 * sz;
      var side = opts.side || -1;
      LAB.label(ctx, '+', x + ux * (g + 4 * sz) + nx * off * side, y + uy * (g + 4 * sz) + ny * off * side, { size: 12, weight: 800, color: C.pos });
      LAB.label(ctx, '−', x - ux * (g + 4 * sz) + nx * off * side, y - uy * (g + 4 * sz) + ny * off * side, { size: 12, weight: 800, color: C.neg });
    }
    return h;
  };

  /** Zigzag resistor of half-length h (default 26). opts.variable adds the rheostat arrow; opts.glow (0–1) warms it. */
  CIRC.resistor = function (ctx, x, y, a, h, opts) {
    opts = opts || {}; h = h || 26;
    var zl = h * 0.78, amp = Math.max(5, h * 0.26), n = 6;
    local(ctx, x, y, a);
    cut(ctx, h + 1, 10);
    lead(ctx, -h, -zl); lead(ctx, zl, h);
    if (opts.glow > 0.02) {
      ctx.save(); ctx.shadowColor = 'rgba(255,120,0,' + Math.min(1, opts.glow) + ')'; ctx.shadowBlur = 6 + 16 * opts.glow;
    }
    ctx.strokeStyle = opts.glow > 0.02 ? mix('#002147', '#e0461a', Math.min(1, opts.glow)) : (opts.color || WIRE);
    ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-zl, 0);
    for (var i = 0; i < n; i++) ctx.lineTo(-zl + (i + 0.5) * 2 * zl / n, (i % 2 ? amp : -amp));
    ctx.lineTo(zl, 0); ctx.stroke();
    if (opts.glow > 0.02) ctx.restore();
    ctx.restore();
    if (opts.variable) {
      var ux = Math.cos(a || 0), uy = Math.sin(a || 0), nx = -uy, ny = ux, k = h * 0.75;
      LAB.arrow(ctx, x - ux * k * 0.7 - nx * k * 0.75, y - uy * k * 0.7 - ny * k * 0.75, ux * k * 1.4 + nx * k * 1.5, uy * k * 1.4 + ny * k * 1.5, C.oxford, 1.8);
    }
    return h;
  };

  /** Light bulb of radius r on a wire; glow 0–1. */
  CIRC.bulb = function (ctx, x, y, a, r, glow) {
    glow = LAB.clamp(glow || 0, 0, 1);
    local(ctx, x, y, a);
    cut(ctx, r + 1, 10);
    ctx.restore();
    ctx.save();
    if (glow > 0.01) {
      var g = ctx.createRadialGradient(x, y, r * 0.3, x, y, r * (1.4 + 2.4 * glow));
      g.addColorStop(0, 'rgba(255,194,14,' + (0.75 * glow).toFixed(3) + ')');
      g.addColorStop(1, 'rgba(255,194,14,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * (1.4 + 2.4 * glow), 0, Math.PI * 2); ctx.fill();
    }
    var gl = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r);
    gl.addColorStop(0, '#ffffff'); gl.addColorStop(1, mix('#eef2f8', '#ffd84d', glow));
    ctx.fillStyle = gl; ctx.strokeStyle = C.oxford; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // filament: a loop joining the two leads, hot colour with glow
    var ux = Math.cos(a || 0), uy = Math.sin(a || 0), nx = -uy, ny = ux;
    ctx.strokeStyle = glow > 0.02 ? mix('#b0461a', '#ff9d00', glow) : '#7c8aa0'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - ux * r, y - uy * r);
    ctx.lineTo(x - ux * r * 0.45 - nx * r * 0.1, y - uy * r * 0.45 - ny * r * 0.1);
    for (var i = 0; i <= 8; i++) {
      var t = i / 8, px = -0.45 + 0.9 * t, py = -0.1 - 0.32 * Math.sin(t * Math.PI) - 0.1 * Math.sin(t * Math.PI * 6);
      ctx.lineTo(x + ux * r * px + nx * r * py, y + uy * r * px + ny * r * py);
    }
    ctx.lineTo(x + ux * r, y + uy * r);
    ctx.stroke();
    ctx.restore();
    return r;
  };

  /** Meter: a circle with a letter (A or V). */
  CIRC.meter = function (ctx, x, y, a, r, letter) {
    local(ctx, x, y, a);
    cut(ctx, r + 1, 10);
    ctx.restore();
    ctx.save();
    ctx.fillStyle = '#fff'; ctx.strokeStyle = C.oxford; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
    LAB.label(ctx, letter, x, y + 1, { size: Math.max(10, r * 0.95), weight: 800, color: C.oxford });
    return r;
  };

  /** Switch of half-length h; closed or open (lever lifted). */
  CIRC.sw = function (ctx, x, y, a, h, closed) {
    local(ctx, x, y, a);
    cut(ctx, h + 1, 10);
    lead(ctx, -h, -h * 0.6); lead(ctx, h * 0.6, h);
    ctx.fillStyle = '#fff'; ctx.strokeStyle = C.oxford; ctx.lineWidth = 2;
    [-h * 0.6, h * 0.6].forEach(function (px) { ctx.beginPath(); ctx.arc(px, 0, 3.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); });
    ctx.lineWidth = 3; ctx.lineCap = 'round';
    var ang = closed ? 0 : -0.55;
    ctx.beginPath(); ctx.moveTo(-h * 0.6, 0); ctx.lineTo(-h * 0.6 + Math.cos(ang) * h * 1.2, Math.sin(ang) * h * 1.2); ctx.stroke();
    ctx.restore();
    return h;
  };

  CIRC.node = function (ctx, x, y, r) {
    ctx.save(); ctx.fillStyle = C.oxford; ctx.beginPath(); ctx.arc(x, y, r || 4.5, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  };

  /** Dashed outline of a real cell (emf + internal resistance inside). */
  CIRC.box = function (ctx, x, y, w, h, label) {
    ctx.save();
    ctx.fillStyle = 'rgba(238,242,248,.75)'; LAB.roundRect(ctx, x, y, w, h, 10); ctx.fill();
    ctx.setLineDash([5, 5]); ctx.strokeStyle = 'rgba(0,33,71,.45)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.restore();
    if (label) LAB.label(ctx, label, x + 8, y + 11, { size: 10.5, align: 'left', color: C.muted });
  };

  /**
   * A real cell centred at (x, y) along direction a, length len: dashed box with an emf symbol and its
   * internal resistance r in series, and a terminal at each end; the + terminal is at the end a points to.
   * opts: bh (half-height of the box), side (−1/+1: which side the ε and r labels go), eLabel, rLabel,
   * glow (heats r), noR (no resistor). Returns the two terminal points {neg, pos}.
   */
  CIRC.realCell = function (ctx, x, y, a, len, opts) {
    opts = opts || {};
    var ux = Math.cos(a), uy = Math.sin(a), nx = -uy, ny = ux, bh = opts.bh || 24, side = opts.side || -1;
    var hw = Math.abs(ux) * len / 2 + Math.abs(nx) * bh, hh = Math.abs(uy) * len / 2 + Math.abs(ny) * bh;
    CIRC.box(ctx, x - hw, y - hh, 2 * hw, 2 * hh);
    var neg = [x - ux * len / 2, y - uy * len / 2], pos = [x + ux * len / 2, y + uy * len / 2];
    var ke = opts.noR ? 0 : -0.22, pe = [x + ux * len * ke, y + uy * len * ke], pr = [x + ux * len * 0.18, y + uy * len * 0.18];
    CIRC.wire(ctx, [neg, pos]);
    CIRC.cell(ctx, pe[0], pe[1], a, opts.sz || 1, { signs: false });
    if (!opts.noR) CIRC.resistor(ctx, pr[0], pr[1], a, Math.min(26, len * 0.16), { glow: opts.glow });
    [neg, pos].forEach(function (p) {
      ctx.save(); ctx.fillStyle = '#fff'; ctx.strokeStyle = C.oxford; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(p[0], p[1], 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore();
    });
    // labels beside the box: centred above/below a horizontal cell, aligned away from a vertical one
    // opts.stack: both labels in a column beside the middle of the box (for short boxes)
    var vert = Math.abs(nx) > 0.5, off = vert ? bh + 6 : bh + 11, al = vert ? (nx * side > 0 ? 'left' : 'right') : 'center';
    if (opts.stack && !vert) {
      LAB.label(ctx, opts.eLabel || 'ε', x + nx * (bh + 25) * side, y + ny * (bh + 25) * side, { size: 11.5, weight: 800, color: C.oxford });
      if (!opts.noR) LAB.label(ctx, opts.rLabel || 'r', x + nx * (bh + 10) * side, y + ny * (bh + 10) * side, { size: 11.5, weight: 800, color: C.oxford });
    } else {
      LAB.label(ctx, opts.eLabel || 'ε', pe[0] + nx * off * side, pe[1] + ny * off * side, { size: 12, weight: 800, color: C.oxford, align: al });
      if (!opts.noR) LAB.label(ctx, opts.rLabel || 'r', pr[0] + nx * off * side, pr[1] + ny * off * side, { size: 12, weight: 800, color: C.oxford, align: al });
    }
    var so = 13;
    LAB.label(ctx, '+', pos[0] - ux * 9 + nx * so * side, pos[1] - uy * 9 + ny * so * side, { size: 13, weight: 800, color: C.pos });
    LAB.label(ctx, '−', neg[0] + ux * 9 + nx * so * side, neg[1] + uy * 9 + ny * so * side, { size: 13, weight: 800, color: C.neg });
    return { neg: neg, pos: pos };
  };

  /** Mixes two #rrggbb colours, t in 0–1. */
  function mix(c1, c2, t) {
    var a = parseInt(c1.slice(1), 16), b = parseInt(c2.slice(1), 16);
    var r = Math.round(((a >> 16) & 255) * (1 - t) + ((b >> 16) & 255) * t);
    var g = Math.round(((a >> 8) & 255) * (1 - t) + ((b >> 8) & 255) * t);
    var bl = Math.round((a & 255) * (1 - t) + (b & 255) * t);
    return 'rgb(' + r + ',' + g + ',' + bl + ')';
  }
  CIRC.mix = mix;

  /** Number to a few significant figures, no trailing zeros noise: 0.1705 → "0.171". */
  CIRC.f = function (v, sig) {
    if (!isFinite(v)) return '∞';
    if (v === 0) return '0';
    var a = Math.abs(v), s = v < 0 ? '−' : '';
    if (a >= 1000) return s + Math.round(a).toString();
    return s + (+a.toPrecision(sig || 3)).toString();
  };
})();
