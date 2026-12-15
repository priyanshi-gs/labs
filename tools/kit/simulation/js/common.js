/* Shared helpers. Classic script (no modules): the portal serves labs from a sandboxed origin. */
(function () {
  var LAB = (window.LAB = window.LAB || {});
  LAB.activities = {};
  LAB.register = function (id, act) { LAB.activities[id] = act; };

  LAB.COLORS = { pos: '#DC143C', neg: '#1f74d6', accent: '#FFC20E', yellow: '#FFC20E', oxford: '#002147', text: '#002147', muted: '#56677f', line: '#dbe2ec' };
  LAB.E = 1.602e-19;

  /** "+3e", "−2e", "0" */
  LAB.fmtE = function (n, unit) {
    unit = unit === undefined ? 'e' : unit;
    if (n === 0) return '0';
    return (n > 0 ? '+' : '−') + Math.abs(n) + unit;
  };
  /** HTML scientific notation of n·e coulombs, e.g. "+4.81 × 10<sup>−19</sup> C". */
  LAB.fmtC = function (coulombs, digits) {
    if (coulombs === 0) return '0 C';
    var exp = Math.floor(Math.log10(Math.abs(coulombs)));
    var m = coulombs / Math.pow(10, exp);
    if (Math.abs(m) >= 9.995) { m /= 10; exp += 1; }
    var s = (m > 0 ? '+' : '−') + Math.abs(m).toFixed(digits === undefined ? 2 : digits);
    return s + ' × 10<sup>' + (exp < 0 ? '−' + -exp : exp) + '</sup> C';
  };
  LAB.signClass = function (n) { return n > 0 ? 'pos' : n < 0 ? 'neg' : ''; };
  LAB.clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  /** Keeps a canvas sharp at any size. Calls onResize(state) after every resize. */
  LAB.canvas = function (canvas, onResize) {
    var ctx = canvas.getContext('2d');
    var st = { ctx: ctx, w: 0, h: 0 };
    function resize() {
      var r = canvas.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return; // hidden tab
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(r.width * dpr);
      canvas.height = Math.round(r.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var first = st.w === 0;
      st.w = r.width; st.h = r.height;
      // text drawn on this canvas grows a little on big stages (never shrinks below the given size)
      ctx.__ts = Math.max(1, Math.min(1.25, Math.min(r.width / 760, r.height / 560)));
      if (onResize) onResize(st, first);
    }
    if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas);
    else window.addEventListener('resize', resize);
    st.resize = resize;
    resize();
    return st;
  };

  /** Pointer drag helper with canvas-relative coordinates. */
  LAB.drag = function (canvas, h) {
    var active = false;
    function pos(ev) { var r = canvas.getBoundingClientRect(); return { x: ev.clientX - r.left, y: ev.clientY - r.top }; }
    canvas.addEventListener('pointerdown', function (ev) {
      var p = pos(ev);
      if (h.down && h.down(p) !== false) { active = true; canvas.setPointerCapture(ev.pointerId); ev.preventDefault(); }
    });
    canvas.addEventListener('pointermove', function (ev) {
      var p = pos(ev);
      if (active) { h.move && h.move(p); }
      else if (h.hover) { canvas.style.cursor = h.hover(p) ? 'grab' : 'default'; }
    });
    function up(ev) { if (!active) return; active = false; try { canvas.releasePointerCapture(ev.pointerId); } catch (e) {} h.up && h.up(pos(ev)); }
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
  };

  /** Draws one charge marker: a coloured disc with + or −. */
  LAB.charge = function (ctx, x, y, sign, r, alpha) {
    r = r || 7;
    ctx.save();
    ctx.globalAlpha = alpha === undefined ? 1 : alpha;
    ctx.fillStyle = sign > 0 ? LAB.COLORS.pos : LAB.COLORS.neg;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(1.5, r * 0.28); ctx.lineCap = 'round';
    var s = r * 0.5;
    ctx.beginPath(); ctx.moveTo(x - s, y); ctx.lineTo(x + s, y);
    if (sign > 0) { ctx.moveTo(x, y - s); ctx.lineTo(x, y + s); }
    ctx.stroke();
    ctx.restore();
  };

  LAB.roundRect = function (ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  };

  LAB.arrow = function (ctx, x, y, dx, dy, color, width) {
    var len = Math.hypot(dx, dy);
    if (len < 4) return;
    var ux = dx / len, uy = dy / len, head = Math.min(10, len * 0.45);
    ctx.save();
    ctx.strokeStyle = ctx.fillStyle = color; ctx.lineWidth = width || 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dx - ux * head * 0.8, y + dy - uy * head * 0.8); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + dx, y + dy);
    ctx.lineTo(x + dx - ux * head - uy * head * 0.6, y + dy - uy * head + ux * head * 0.6);
    ctx.lineTo(x + dx - ux * head + uy * head * 0.6, y + dy - uy * head - ux * head * 0.6);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  };

  LAB.label = function (ctx, text, x, y, opts) {
    opts = opts || {};
    ctx.save();
    var size = (opts.size || 13) * (ctx.__ts || 1);
    var font = function (sz) { return (opts.weight || 600) + ' ' + sz.toFixed(1) + 'px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'; };
    ctx.font = font(size);
    // Shrink text that would run past the canvas edge (long captions on phones).
    var W = ctx.canvas.clientWidth || 0, align = opts.align || 'center';
    if (W) {
      var room = align === 'left' ? W - x - 6 : align === 'right' ? x - 6 : 2 * Math.min(x, W - x) - 12;
      var tw = ctx.measureText(text).width;
      if (room > 0 && tw > room) ctx.font = font(Math.max(8, size * room / tw));
    }
    ctx.fillStyle = opts.color || LAB.COLORS.muted;
    ctx.textAlign = align;
    ctx.textBaseline = opts.baseline || 'middle';
    ctx.fillText(text, x, y);
    ctx.restore();
  };

  LAB.$ = function (id) { return document.getElementById(id); };

  // ───────────── Shared physics + UI helpers (kit) ─────────────

  LAB.K = 8.9875e9;      // Coulomb constant, N m² C⁻²
  LAB.EPS0 = 8.854e-12;  // permittivity of free space, C² N⁻¹ m⁻²

  var SUP = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
  /** Number in scientific notation. html=true → "1.23 × 10<sup>−5</sup>", else canvas text "1.23×10⁻⁵". Plain for 0.01–9999. */
  LAB.sci = function (v, digits, html) {
    digits = digits === undefined ? 2 : digits;
    if (!isFinite(v)) return '∞';
    if (v === 0) return '0';
    var a = Math.abs(v), sign = v < 0 ? '−' : '';
    if (a >= 0.01 && a < 10000) return sign + (+a.toPrecision(digits + 1)).toString();
    var exp = Math.floor(Math.log10(a)), m = a / Math.pow(10, exp);
    if (m >= 9.995) { m /= 10; exp += 1; }
    var ms = m.toFixed(digits);
    if (html === false) return sign + ms + '×10' + String(exp).split('').map(function (c) { return SUP[c] || c; }).join('');
    return sign + ms + ' × 10<sup>' + (exp < 0 ? '−' + -exp : exp) + '</sup>';
  };
  /** Size factor for drawing so pictures fit phones and laptops alike (1 = 720×520 stage). */
  LAB.scale = function (st) { return LAB.clamp(Math.min(st.w / 720, st.h / 520), 0.55, 1.3); };

  /**
   * Field of point charges in stage units: E = Σ q r̂ / r² (q in "units", r in px).
   * Inside a charge's radius the field is softened so lines and probes stay finite.
   */
  LAB.field = function (charges, x, y) {
    var ex = 0, ey = 0;
    for (var i = 0; i < charges.length; i++) {
      var c = charges[i], dx = x - c.x, dy = y - c.y, r2 = dx * dx + dy * dy, soft = 64;
      var r = Math.sqrt(r2 + soft), k = c.q / (r * r * r);
      ex += k * dx; ey += k * dy;
    }
    return { x: ex, y: ey, mag: Math.hypot(ex, ey) };
  };

  /**
   * Draws field lines for point charges. Lines start on positive charges (n ∝ q) and are traced
   * along E; if the total charge is negative they start on negative charges and run backwards.
   */
  LAB.fieldLines = function (ctx, charges, opts) {
    opts = opts || {};
    var per = opts.perUnit || 6, step = opts.step || 4, w = opts.w, h = opts.h, margin = 60;
    var color = opts.color || 'rgba(0,33,71,.55)', stopR = opts.stopR || 12;
    var pos = charges.filter(function (c) { return c.q > 0; }), neg = charges.filter(function (c) { return c.q < 0; });
    var qp = pos.reduce(function (s, c) { return s + c.q; }, 0), qn = neg.reduce(function (s, c) { return s - c.q; }, 0);
    var forward = qp >= qn, starts = forward ? pos : neg, ends = forward ? neg : pos, dir = forward ? 1 : -1;
    ctx.save();
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = opts.width || 1.6; ctx.lineJoin = 'round';
    starts.forEach(function (c) {
      var n = Math.max(2, Math.round(Math.abs(c.q) * per));
      for (var i = 0; i < n; i++) {
        var a = (i + 0.5) / n * Math.PI * 2 + (opts.rot || 0);
        var x = c.x + Math.cos(a) * stopR, y = c.y + Math.sin(a) * stopR, pts = [[x, y]];
        for (var s = 0; s < (opts.maxSteps || 900); s++) {
          var e1 = LAB.field(charges, x, y); if (e1.mag === 0) break;
          var mx = x + dir * e1.x / e1.mag * step / 2, my = y + dir * e1.y / e1.mag * step / 2;
          var e2 = LAB.field(charges, mx, my); if (e2.mag === 0) break;
          x += dir * e2.x / e2.mag * step; y += dir * e2.y / e2.mag * step;
          pts.push([x, y]);
          if (x < -margin || y < -margin || x > w + margin || y > h + margin) break;
          var hitEnd = ends.some(function (d) { return Math.hypot(x - d.x, y - d.y) < stopR; });
          var hitStart = s > 10 && starts.some(function (d) { return Math.hypot(x - d.x, y - d.y) < stopR - 2; });
          if (hitEnd || hitStart) break;
        }
        if (opts.collect) opts.collect.push({ pts: pts, dir: dir }); // dir 1: points run along E; −1: against E
        ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
        for (var k = 1; k < pts.length; k++) ctx.lineTo(pts[k][0], pts[k][1]);
        ctx.stroke();
        // arrowhead part-way along, pointing along E
        var ai = Math.min(pts.length - 2, Math.max(1, Math.round(Math.min(pts.length * 0.45, 46 / step * 2))));
        if (pts.length > 4) {
          var p0 = pts[ai], p1 = pts[ai + 1], ang = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]) + (dir < 0 ? Math.PI : 0), hs = 6;
          ctx.beginPath();
          ctx.moveTo(p0[0] + Math.cos(ang) * hs, p0[1] + Math.sin(ang) * hs);
          ctx.lineTo(p0[0] + Math.cos(ang + 2.5) * hs, p0[1] + Math.sin(ang + 2.5) * hs);
          ctx.lineTo(p0[0] + Math.cos(ang - 2.5) * hs, p0[1] + Math.sin(ang - 2.5) * hs);
          ctx.closePath(); ctx.fill();
        }
      }
    });
    ctx.restore();
  };

  /** A charge drawn as a glowing ball with its value written on it. */
  LAB.chargeBall = function (ctx, x, y, q, r, text) {
    r = r || 18;
    var base = q > 0 ? '#f08aa0' : q < 0 ? '#8cc2ff' : '#dfe5ee';
    var g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    g.addColorStop(0, '#ffffff'); g.addColorStop(1, base);
    ctx.save();
    if (q !== 0) { ctx.shadowColor = q > 0 ? LAB.COLORS.pos : LAB.COLORS.neg; ctx.shadowBlur = 12; }
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0; ctx.strokeStyle = q > 0 ? LAB.COLORS.pos : q < 0 ? LAB.COLORS.neg : 'rgba(0,33,71,.3)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
    LAB.label(ctx, text !== undefined ? text : (q > 0 ? '+' : q < 0 ? '−' : '0'), x, y + 1,
      { color: q > 0 ? '#a00f2d' : q < 0 ? '#0b4c94' : '#3d4a5c', size: Math.max(11, Math.round(r * 0.62)), weight: 800 });
  };

  /**
   * Small chart. Returns {x(v), y(v)} mappers. opts: x0,x1,y0,y1,xl,yl (axis labels), xt,yt (tick values).
   */
  LAB.graph = function (ctx, bx, by, bw, bh, o) {
    var map = {
      x: function (v) { return bx + (v - o.x0) / (o.x1 - o.x0) * bw; },
      y: function (v) { return by + bh - (v - o.y0) / (o.y1 - o.y0) * bh; },
    };
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,.92)'; LAB.roundRect(ctx, bx - 40, by - 14, bw + 56, bh + 52, 12); ctx.fill();
    ctx.strokeStyle = LAB.COLORS.line; ctx.lineWidth = 1; ctx.stroke();
    ctx.strokeStyle = '#e8edf4';
    (o.yt || []).forEach(function (t) { ctx.beginPath(); ctx.moveTo(bx, map.y(t)); ctx.lineTo(bx + bw, map.y(t)); ctx.stroke(); });
    ctx.strokeStyle = LAB.COLORS.oxford; ctx.lineWidth = 1.5;
    var y0 = o.y0 <= 0 && o.y1 >= 0 ? map.y(0) : by + bh;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx, by + bh); ctx.moveTo(bx, y0); ctx.lineTo(bx + bw, y0); ctx.stroke();
    (o.xt || []).forEach(function (t) { LAB.label(ctx, String(t), map.x(t), by + bh + 11, { size: 10.5 }); });
    (o.yt || []).forEach(function (t) { LAB.label(ctx, String(t), bx - 6, map.y(t), { size: 10.5, align: 'right' }); });
    if (o.xl) LAB.label(ctx, o.xl, bx + bw, by + bh + 27, { size: 11.5, align: 'right', color: LAB.COLORS.oxford });
    if (o.yl) LAB.label(ctx, o.yl, bx + 4, by - 3, { size: 11.5, align: 'left', color: LAB.COLORS.oxford });
    ctx.restore();
    return map;
  };
  /** Plots y=f(x) on a graph from LAB.graph, clipped to its box. */
  LAB.plot = function (ctx, g, f, x0, x1, color, width, box) {
    ctx.save();
    if (box) { ctx.beginPath(); ctx.rect(box[0], box[1] - 2, box[2], box[3] + 4); ctx.clip(); }
    ctx.strokeStyle = color; ctx.lineWidth = width || 2.5; ctx.beginPath();
    var n = 160, started = false;
    for (var i = 0; i <= n; i++) {
      var xv = x0 + (x1 - x0) * i / n, yv = f(xv);
      if (!isFinite(yv)) { started = false; continue; }
      if (!started) { ctx.moveTo(g.x(xv), g.y(yv)); started = true; } else ctx.lineTo(g.x(xv), g.y(yv));
    }
    ctx.stroke(); ctx.restore();
  };

  /** Range slider with an <output id="<id>-out">. cb(value) runs now and on every change. Returns a setter. */
  LAB.range = function (id, fmt, cb) {
    var el = LAB.$(id), out = LAB.$(id + '-out');
    function apply() { var v = +el.value; if (out) out.innerHTML = fmt ? fmt(v) : v; cb && cb(v); }
    el.addEventListener('input', apply);
    apply();
    return function (v) { el.value = v; apply(); };
  };
  /** Segmented buttons (children with data-v). cb(value) on press. Returns a setter. */
  LAB.seg = function (id, cb) {
    var box = LAB.$(id), btns = box.querySelectorAll('[data-v]');
    function set(v, silent) {
      btns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === String(v))); });
      if (!silent) cb && cb(v);
    }
    btns.forEach(function (b) { b.addEventListener('click', function () { set(b.dataset.v); }); });
    var first = box.querySelector('[aria-pressed="true"]') || btns[0];
    set(first.dataset.v, true);
    return set;
  };
  /** Marks steps in an <ol class="steps"> as done / current. */
  LAB.steps = function (id, current) {
    LAB.$(id).querySelectorAll('li').forEach(function (li, i) {
      li.className = i < current ? 'done' : i === current ? 'now' : '';
    });
  };
  LAB.dashed = function (ctx, x1, y1, x2, y2, color, w) {
    ctx.save(); ctx.setLineDash([5, 6]); ctx.strokeStyle = color || 'rgba(0,33,71,.35)'; ctx.lineWidth = w || 1.5;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.restore();
  };
  /** Rounded "pill" label with a background, for readings drawn on the canvas. */
  LAB.pill = function (ctx, text, x, y, opts) {
    opts = opts || {};
    ctx.save();
    var fs = (opts.size || 12) * (ctx.__ts || 1);
    ctx.font = (opts.weight || 700) + ' ' + fs.toFixed(1) + 'px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
    var w = ctx.measureText(text).width + 16, h = fs + 12;
    ctx.shadowColor = 'rgba(0,33,71,.25)'; ctx.shadowBlur = opts.bg === '#fff' ? 6 : 8; ctx.shadowOffsetY = 2;
    var x0 = opts.align === 'left' ? x : opts.align === 'right' ? x - w : x - w / 2;
    ctx.fillStyle = opts.bg || LAB.COLORS.oxford; LAB.roundRect(ctx, x0, y - h / 2, w, h, h / 2); ctx.fill();
    ctx.shadowColor = 'transparent';
    if (opts.bg === '#fff') { ctx.strokeStyle = 'rgba(0,33,71,.12)'; ctx.lineWidth = 1; ctx.stroke(); }
    ctx.fillStyle = opts.color || '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(text, x0 + 8, y + 0.5);
    ctx.restore();
  };
})();
