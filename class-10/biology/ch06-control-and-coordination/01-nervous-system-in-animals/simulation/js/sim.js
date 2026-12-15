(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------------------------------------------------------------------------
  // Model constants (approximate textbook-level values, ms and m)
  // ---------------------------------------------------------------------------
  var T_RECEPTOR = 1, T_SYN = 1, T_MUSCLE = 10, T_BRAIN = 150, CORD_BRAIN = 0.5, EYE_NERVE = 0.05;
  var SENS = '#1f74d6', MOT = '#dc143c', RELAY = '#7a3db8', CNS = '#13875b';
  var STIM = {
    heat: { name: 'heat', receptor: 'Heat receptors in skin', reflexResp: 'Hand jerks away', volResp: 'Hand moved away after thinking' },
    pin: { name: 'pain', receptor: 'Pain receptors in skin', reflexResp: 'Finger withdrawn', volResp: 'Finger moved after thinking' },
    sight: { name: 'light', receptor: 'Photoreceptors in eye', reflexResp: 'Eye blinks', volResp: 'Hands raised to catch ball' }
  };
  function f(x, d) { return Number(x.toFixed(d)).toString(); }
  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }

  // Pathway as timed segments: nerves (length / speed) and stations (fixed delay)
  function build(path, stim, v, d) {
    var s = [], eye = stim === 'sight';
    function nerve(k, len, lab, col) { s.push({ k: k, len: len, ms: len / v * 1000, lab: lab, col: col }); }
    function stn(k, ms, lab) { s.push({ k: k, ms: ms, lab: lab }); }
    stn('rec', T_RECEPTOR, 'Receptor converts stimulus to impulse');
    if (eye) {
      nerve('opt', EYE_NERVE, 'Sensory (optic) nerve to brain', SENS);
      stn('syn1', T_SYN, 'Synapse in brain');
      if (path === 'reflex') {
        stn('relay', T_SYN, 'Reflex centre in brain stem'); stn('syn2', T_SYN, 'Synapse');
        nerve('eyelid', EYE_NERVE, 'Motor nerve to eyelid muscle', MOT);
      } else {
        stn('brain', T_BRAIN, 'Forebrain thinks and decides');
        nerve('down', CORD_BRAIN, 'Down the spinal cord', CNS); stn('syn2', T_SYN, 'Synapse');
        nerve('motor', d, 'Motor neuron to arm muscle', MOT);
      }
    } else {
      nerve('sens', d, 'Sensory neuron to spinal cord', SENS);
      stn('syn1', T_SYN, 'Synapse in spinal cord');
      if (path === 'reflex') {
        stn('relay', T_SYN, 'Relay neuron in spinal cord'); stn('syn2', T_SYN, 'Synapse');
      } else {
        nerve('up', CORD_BRAIN, 'Up the spinal cord to brain', CNS);
        stn('brain', T_BRAIN, 'Forebrain thinks and decides');
        nerve('down', CORD_BRAIN, 'Down the spinal cord', CNS); stn('syn2', T_SYN, 'Synapse');
      }
      nerve('motor', d, 'Motor neuron to muscle', MOT);
    }
    stn('mus', T_MUSCLE, 'Muscle (effector) contracts');
    var t = 0; s.forEach(function (x) { x.t0 = t; t += x.ms; x.t1 = t; });
    return s;
  }
  function calc(path, stim, v, d) {
    var seg = build(path, stim, v, d), tot = seg[seg.length - 1].t1, nerveMs = 0, syn = 0, len = 0;
    seg.forEach(function (x) { if (x.len) { nerveMs += x.ms; len += x.len; } if (/^syn/.test(x.k)) syn++; });
    var eye = stim === 'sight';
    return { path: path, stim: stim, v: v, d: d, seg: seg, total: tot, nerveMs: nerveMs, syn: syn, len: len,
      centre: path === 'reflex' ? (eye ? 'Brain stem (reflex)' : 'Spinal cord') : 'Brain (forebrain)',
      resp: path === 'reflex' ? STIM[stim].reflexResp : STIM[stim].volResp };
  }
  function val() { return calc($('path').value, $('stim').value, +$('x').value, +$('y').value); }
  function ival() { return calc($('ipath').value, 'heat', +$('ix').value, +$('iy').value); }

  var simT = 0, last = 0, SCALE = 12, PAUSE = 900; // 1 ms of nerve time shown over 12 ms
  var trials = [];

  // ---------------------------------------------------------------------------
  // 3D helpers
  // ---------------------------------------------------------------------------
  var T3 = window.THREE;
  var LIGHT_K = (T3 && parseInt(T3.REVISION, 10) >= 155) ? Math.PI : 1; // r155+ uses physical light units
  function hex(c) { return new T3.Color(c); }
  function V3(p) { return new T3.Vector3(p[0], p[1], p[2]); }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function ease(x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }

  function setSRGB(tex) {
    if ('colorSpace' in tex && T3.SRGBColorSpace) tex.colorSpace = T3.SRGBColorSpace;
    else if (T3.sRGBEncoding) tex.encoding = T3.sRGBEncoding;
  }

  // Text sprite (always faces the camera)
  function labelSet(sp, str) {
    var u = sp.userData; if (u.s === str) return; u.s = str;
    var c = document.createElement('canvas'), g = c.getContext('2d'), fpx = 64;
    var font = (u.bold ? '700 ' : '600 ') + fpx + 'px system-ui, -apple-system, "Segoe UI", sans-serif';
    g.font = font;
    var w = Math.ceil(g.measureText(str).width) + 28, h = fpx + 28;
    c.width = w; c.height = h;
    g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.lineWidth = 14; g.strokeStyle = 'rgba(255,255,255,.95)'; g.strokeText(str, w / 2, h / 2 + 2);
    g.fillStyle = u.col; g.fillText(str, w / 2, h / 2 + 2);
    var tex = new T3.CanvasTexture(c); setSRGB(tex); tex.anisotropy = 4;
    if (sp.material.map) sp.material.map.dispose();
    sp.material.map = tex; sp.material.needsUpdate = true;
    sp.scale.set(u.h * w / h, u.h, 1);
  }
  function mkLabel(str, col, h, bold) {
    var sp = new T3.Sprite(new T3.SpriteMaterial({ transparent: true, depthTest: false, depthWrite: false }));
    sp.userData = { col: col, h: h, bold: bold !== false, s: null };
    sp.renderOrder = 20; labelSet(sp, str); return sp;
  }
  function glowTexture() {
    var c = document.createElement('canvas'); c.width = c.height = 128; var g = c.getContext('2d');
    var gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,230,120,1)'); gr.addColorStop(0.35, 'rgba(255,194,14,.55)'); gr.addColorStop(1, 'rgba(255,194,14,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    var t = new T3.CanvasTexture(c); setSRGB(t); return t;
  }
  function disposeTree(o) {
    o.traverse(function (n) {
      if (n.geometry) n.geometry.dispose();
      if (n.material) { var m = n.material; if (m.map) m.map.dispose(); m.dispose(); }
    });
  }
  function clearGroup(g) { while (g.children.length) { var o = g.children[g.children.length - 1]; g.remove(o); disposeTree(o); } }

  // View = renderer + camera + drag-to-rotate controller
  function makeView(canvas, o) {
    var renderer;
    try { renderer = new T3.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true }); }
    catch (e) { return null; }
    renderer.setClearColor(0x000000, 0);
    var scene = new T3.Scene(), cam = new T3.PerspectiveCamera(36, 1, 0.1, 200);
    var st = { theta: o.theta, phi: o.phi, zoom: 1, hw: o.hw, hh: o.hh, depth: o.depth || 3, target: V3(o.target), touched: false };
    scene.add(new T3.HemisphereLight(0xffffff, 0xa9bad0, 0.95 * LIGHT_K));
    var sun = new T3.DirectionalLight(0xffffff, 1.0 * LIGHT_K); sun.position.set(4, 9, 7); scene.add(sun);
    var fill = new T3.DirectionalLight(0xbfd4ff, 0.35 * LIGHT_K); fill.position.set(-6, 3, -5); scene.add(fill);

    function size() {
      var r = canvas.getBoundingClientRect(); if (!r.width || !r.height) return false;
      var dp = Math.min(window.devicePixelRatio || 1, 2), w = Math.round(r.width * dp), h = Math.round(r.height * dp);
      if (canvas.width !== w || canvas.height !== h) { renderer.setPixelRatio(1); renderer.setSize(w, h, false); }
      var a = r.width / r.height; if (Math.abs(cam.aspect - a) > 1e-4) { cam.aspect = a; cam.updateProjectionMatrix(); }
      return true;
    }
    function place(now) {
      var th = st.theta;
      if (!st.touched && o.sway && !reduce) th += o.sway * Math.sin(now / 2400);
      var tf = Math.tan(cam.fov * Math.PI / 360);
      var d = (Math.max(st.hh / tf, st.hw / (tf * cam.aspect)) + st.depth) / st.zoom;
      cam.position.set(st.target.x + d * Math.sin(st.phi) * Math.sin(th), st.target.y + d * Math.cos(st.phi), st.target.z + d * Math.sin(st.phi) * Math.cos(th));
      cam.lookAt(st.target);
    }
    var drag = null;
    canvas.style.cursor = 'grab';
    canvas.addEventListener('pointerdown', function (e) {
      drag = { x: e.clientX, y: e.clientY }; st.touched = true; canvas.style.cursor = 'grabbing';
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    });
    canvas.addEventListener('pointermove', function (e) {
      if (!drag) return;
      st.theta -= (e.clientX - drag.x) * 0.008; st.phi = clamp(st.phi - (e.clientY - drag.y) * 0.006, 0.35, 1.8);
      drag.x = e.clientX; drag.y = e.clientY;
    });
    function end() { drag = null; canvas.style.cursor = 'grab'; }
    canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end); canvas.addEventListener('pointerleave', end);
    canvas.addEventListener('wheel', function (e) { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); st.zoom = clamp(st.zoom * (e.deltaY > 0 ? 0.92 : 1.08), 0.6, 2.5); }, { passive: false });
    function reset() { st.theta = o.theta; st.phi = o.phi; st.zoom = 1; st.touched = false; }
    canvas.addEventListener('dblclick', reset);
    canvas.addEventListener('keydown', function (e) {
      var k = e.key; if (k === 'ArrowLeft') st.theta += 0.12; else if (k === 'ArrowRight') st.theta -= 0.12;
      else if (k === 'ArrowUp') st.phi = clamp(st.phi - 0.08, 0.35, 1.8); else if (k === 'ArrowDown') st.phi = clamp(st.phi + 0.08, 0.35, 1.8);
      else if (k === '+' || k === '=') st.zoom = clamp(st.zoom * 1.1, 0.6, 2.5); else if (k === '-') st.zoom = clamp(st.zoom / 1.1, 0.6, 2.5);
      else if (k === '0' || k === 'Home') reset(); else return;
      st.touched = true; e.preventDefault();
    });
    canvas.tabIndex = 0;
    return {
      scene: scene, cam: cam, st: st, reset: reset,
      fit: function (hw, hh, target) { st.hw = hw; st.hh = hh; st.target.set(target[0], target[1], target[2]); },
      render: function (now) { if (!size()) return false; place(now); renderer.render(scene, cam); return true; }
    };
  }

  // ---------------------------------------------------------------------------
  // Explore model (3D scene)
  // ---------------------------------------------------------------------------
  var PT = {
    skin: [-4.19, 0.28, 0.05], muscle: [-4.0, -1.95, 0.7], dorsal: [2.82, 0.2, 0.12], ventral: [2.82, -1.5, 0.12],
    brain: [3.0, 3.15, 0.35], eye: [0.9, 3.3, 0.9], lid: [0.9, 3.75, 0.95], optEnd: [2.2, 3.1, 0.25],
    eyeSyn2: [2.3, 3.35, 0.2], eyeRelay: [3.0, 2.75, 0.2]
  };
  var LINES = {
    sens: { pts: [PT.skin, [-2.8, 0.75, 0.45], [-0.9, 1.05, 0.65], [1.2, 0.65, 0.4], PT.dorsal], col: SENS, r: 0.06 },
    motor: { pts: [PT.ventral, [1.0, -1.95, 0.5], [-1.5, -2.05, 0.65], [-3.1, -1.95, 0.72], PT.muscle], col: MOT, r: 0.06 },
    up: { pts: [PT.dorsal, [3.52, 0.7, 0.3], [3.55, 1.6, 0.3], [3.35, 2.5, 0.3]], col: CNS, r: 0.065 },
    down: { pts: [[3.1, 2.5, 0.3], [2.85, 1.5, 0.3], [2.8, 0.3, 0.28], PT.ventral], col: CNS, r: 0.065 },
    opt: { pts: [PT.eye, [1.5, 3.45, 0.8], [2.0, 3.2, 0.4], PT.optEnd], col: SENS, r: 0.07 },
    eyelid: { pts: [PT.eyeSyn2, [1.7, 3.95, 0.6], [1.2, 4.05, 0.9], PT.lid], col: MOT, r: 0.07 },
    relay: { pts: [[2.95, 0.2, 0.12], [3.06, -0.65, 0.02], [2.95, -1.5, 0.12]], col: RELAY, r: 0.085 }
  };
  var TUBE_SEG = 56, TUBE_RAD = 10;
  var SKIN = 0xf1c9a5;

  function std(col, extra) {
    var p = { color: hex(col), roughness: 0.55, metalness: 0.05 };
    for (var k in extra) p[k] = extra[k];
    return new T3.MeshStandardMaterial(p);
  }
  function rng(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

  // Brain-like folded surface (gyri and sulci) from a sphere
  function foldGeo(mode, shift) {
    var g = new T3.SphereGeometry(1, mode === 'cere' ? 64 : 110, mode === 'cere' ? 40 : 74), pos = g.attributes.position, n = pos.count;
    var col = new Float32Array(n * 3), v = new T3.Vector3(), c = new T3.Color();
    var tints = [0xf0b4ae, 0xf0c3a2, 0xe9aebf, 0xdba39d]; // frontal, parietal, occipital, temporal
    function sm(a, b, x) { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
    for (var i = 0; i < n; i++) {
      v.fromBufferAttribute(pos, i);
      var r, ridge, x = v.x + shift, y = v.y, z = v.z;
      if (mode === 'cere') {
        ridge = 0.5 + 0.5 * Math.sin(y * 46 + Math.sin(x * 5) * 0.6); r = 1 - 0.05 * (1 - ridge);
        c.set(0xd8a095);
      } else {
        var a = Math.sin(x * 6.5 + Math.sin(y * 5 + z * 3) * 1.8), b = Math.sin(y * 7.5 + Math.sin(z * 6 + x * 4) * 1.6), d = Math.sin(z * 6.5 + Math.sin(x * 4.5) * 2);
        var f = Math.min(Math.abs(a), Math.abs(b) * 0.9 + 0.1, Math.abs(d) * 0.9 + 0.1);
        ridge = Math.pow(f, 0.45); r = 1 - 0.1 * (1 - ridge);
        var wF = 1 - sm(-0.55, -0.15, v.x), wO = sm(0.35, 0.75, v.x), wT = sm(-0.05, -0.45, v.y) * (1 - wO), wP = Math.max(0, 1 - wF - wO - wT);
        var tc = new T3.Color(), s = wF + wO + wT + wP + 1e-6;
        c.set(0); [[wF, tints[0]], [wP, tints[1]], [wO, tints[2]], [wT, tints[3]]].forEach(function (w) { tc.set(w[1]); c.r += tc.r * w[0] / s; c.g += tc.g * w[0] / s; c.b += tc.b * w[0] / s; });
      }
      pos.setXYZ(i, v.x * r, v.y * r, v.z * r);
      var shade = 0.7 + 0.3 * ridge; col[i * 3] = c.r * shade; col[i * 3 + 1] = c.g * shade; col[i * 3 + 2] = c.b * shade;
    }
    g.setAttribute('color', new T3.BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
  }

  function tube(S, pts, r, mat, seg) {
    var m = new T3.Mesh(new T3.TubeGeometry(new T3.CatmullRomCurve3(pts.map(function (p) { return p.isVector3 ? p : V3(p); })), seg || 16, r, 6, false), mat); S.add(m); return m;
  }
  // dendrite-like branching tree with optional terminal bulbs
  function branchy(S, c, dirs, len, col, r, bulbCol) {
    var mat = std(col, { roughness: 0.5 }), cc = V3(c);
    dirs.forEach(function (d) {
      var d1 = V3(d).normalize(), p1 = cc.clone().add(d1.clone().multiplyScalar(len * 0.55)), p2 = cc.clone().add(d1.clone().multiplyScalar(len));
      p1.y += 0.03; tube(S, [cc, p1, p2], r, mat, 10);
      var ax = d1.clone().cross(new T3.Vector3(0, 0, 1)); if (ax.length() < 0.1) ax.set(0, 1, 0); ax.normalize();
      [-1, 1].forEach(function (sg) {
        var d2 = d1.clone().applyAxisAngle(ax, sg * 0.75), p3 = p2.clone().add(d2.multiplyScalar(len * 0.42));
        tube(S, [p2, p2.clone().lerp(p3, 0.5).add(new T3.Vector3(0, 0.02, 0.02)), p3], r * 0.75, mat, 8);
        if (bulbCol) { var b = new T3.Mesh(new T3.SphereGeometry(r * 2.4, 12, 8), std(bulbCol, { emissive: hex(bulbCol), emissiveIntensity: 0.25 })); b.position.copy(p3); S.add(b); }
      });
      if (bulbCol) { var b2 = new T3.Mesh(new T3.SphereGeometry(r * 2.6, 12, 8), std(bulbCol, { emissive: hex(bulbCol), emissiveIntensity: 0.25 })); b2.position.copy(p2); S.add(b2); }
    });
  }
  function mkSyn() {
    var g = new T3.Group(), gold = std(0xffc20e, { emissive: hex(0xffc20e), emissiveIntensity: 0.25 }), pale = std(0xffe6a0, { emissive: hex(0xffc20e), emissiveIntensity: 0.1 });
    var pre = new T3.Mesh(new T3.SphereGeometry(0.15, 22, 16), gold); pre.scale.set(1.05, 1, 0.85); pre.position.x = -0.17; g.add(pre);
    var post = new T3.Mesh(new T3.SphereGeometry(0.15, 22, 16), pale); post.scale.set(0.95, 1, 0.85); post.position.x = 0.17; g.add(post);
    var ves = [], vm = std(0x002147, { roughness: 0.3 });
    [[-0.04, 0.05, 0.03], [-0.05, -0.05, 0.02], [-0.07, 0.0, -0.05], [-0.03, -0.01, 0.07]].forEach(function (p) { var v = new T3.Mesh(new T3.SphereGeometry(0.03, 10, 8), vm); v.position.set(-0.17 + p[0] + 0.1, p[1], p[2]); g.add(v); ves.push(v); });
    for (var i = 0; i < 3; i++) { var rc = new T3.Mesh(new T3.BoxGeometry(0.025, 0.045, 0.045), vm); rc.position.set(0.04, (i - 1) * 0.07, 0); g.add(rc); }
    g.userData = { pre: pre, post: post, ves: ves, gold: gold, pale: pale }; return g;
  }

  var M = null; // model scene objects
  function buildModel(view) {
    var S = view.scene, m = { lines: {}, beads: { sens: [], motor: [] }, syn: {}, lab: {}, det: [] };

    // ---- floor ----
    var floor = new T3.Mesh(new T3.CircleGeometry(9.5, 64), new T3.MeshBasicMaterial({ color: 0xdfe8f3, transparent: true, opacity: 0.75 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -3.3; S.add(floor);
    var grid = new T3.GridHelper(18, 18, 0xb9c7d9, 0xcfd9e6); grid.position.y = -3.29; grid.material.transparent = true; grid.material.opacity = 0.55; S.add(grid);

    // ---- spinal cord: white matter, grey matter (butterfly), end cone, vertebrae ----
    var cord = new T3.Mesh(new T3.CylinderGeometry(0.38, 0.38, 4.9, 40, 1, true), std(0xf1ead8, { transparent: true, opacity: 0.38, side: T3.DoubleSide, depthWrite: false, roughness: 0.4 }));
    cord.position.set(3.2, -0.15, 0); S.add(cord);
    var cone = new T3.Mesh(new T3.ConeGeometry(0.38, 0.45, 32, 1, true), cord.material); cone.rotation.x = Math.PI; cone.position.set(3.2, -2.83, 0); S.add(cone);
    var grey = std(0xb9b2c1, { roughness: 0.6 });
    [[0, 0, 0, 0.11, 0.11], [-0.15, -0.13, 0, 0.05, 0.1], [0.15, -0.13, 0, 0.05, 0.1], [-0.17, 0.1, 0, 0.1, 0.09], [0.17, 0.1, 0, 0.1, 0.09]].forEach(function (p) {
      var h = new T3.Mesh(new T3.CylinderGeometry(1, 1, 4.6, 16), grey); h.scale.set(p[3], 1, p[4]); h.position.set(3.2 + p[0], -0.15, p[1]); S.add(h);
    });
    var bone = std(0xe9e0cb, { roughness: 0.75 });
    for (var i = 0; i < 8; i++) {
      var y = -2.35 + i * 0.62, vg = new T3.Group(); vg.position.set(3.2, y, 0);
      var ring = new T3.Mesh(new T3.TorusGeometry(0.52, 0.055, 10, 36), bone); ring.rotation.x = Math.PI / 2; ring.scale.set(1, 1, 1.15); vg.add(ring);
      var sp = new T3.Mesh(new T3.ConeGeometry(0.08, 0.55, 12), bone); sp.rotation.x = -Math.PI / 2; sp.position.z = -0.85; vg.add(sp);
      [-1, 1].forEach(function (sg) { var tp = new T3.Mesh(new T3.CylinderGeometry(0.035, 0.05, 0.26, 10), bone); tp.rotation.z = Math.PI / 2; tp.position.x = sg * 0.62; vg.add(tp); });
      var disc = new T3.Mesh(new T3.CylinderGeometry(0.46, 0.46, 0.05, 28), std(0x9fb1c6, { roughness: 0.9, transparent: true, opacity: 0.8 })); disc.position.set(0, -0.31, 0.2); disc.scale.z = 0.6; vg.add(disc);
      S.add(vg);
    }

    // ---- brain (side view: front = -x, back = +x) ----
    var bg = new T3.Group(); bg.position.set(3.0, 3.15, 0); S.add(bg);
    var brainMat = std(0xffffff, { vertexColors: true, roughness: 0.5, emissive: hex(0xffb300), emissiveIntensity: 0 });
    [1, -1].forEach(function (sd) {
      var hemi = new T3.Mesh(foldGeo('cerebrum', sd > 0 ? 0 : 3.1), brainMat); hemi.scale.set(1.3, 0.95, 0.6); hemi.position.set(0, 0, sd * 0.42); bg.add(hemi);
      var temp = new T3.Mesh(foldGeo('cerebrum', sd > 0 ? 1.7 : 4.6), brainMat); temp.scale.set(0.72, 0.34, 0.4); temp.position.set(-0.25, -0.58, sd * 0.5); temp.rotation.z = -0.12; bg.add(temp);
    });
    var cereMat = std(0xffffff, { vertexColors: true, roughness: 0.6, emissive: hex(0xffb300), emissiveIntensity: 0 });
    var cere = new T3.Mesh(foldGeo('cere', 0), cereMat); cere.scale.set(0.62, 0.4, 0.74); cere.position.set(0.85, -0.78, 0); bg.add(cere);
    var stemMat = std(0xe6bba8, { roughness: 0.55, emissive: hex(0xffb300), emissiveIntensity: 0 });
    var pons = new T3.Mesh(new T3.SphereGeometry(1, 24, 18), stemMat); pons.scale.set(0.32, 0.24, 0.3); pons.position.set(0.2, -0.62, 0.02); bg.add(pons);
    var med = new T3.Mesh(new T3.CylinderGeometry(0.26, 0.2, 0.62, 24), stemMat); med.position.set(0.2, -0.98, 0); bg.add(med);
    m.brainMat = brainMat; m.cereMat = cereMat; m.stemMat = stemMat;
    // neural "sparks" that flash while the brain is working
    var NS = 260, sp = new Float32Array(NS * 3), sc = new Float32Array(NS * 4), ph = [], R = rng(7);
    for (var q = 0; q < NS; q++) {
      var u = new T3.Vector3(R() * 2 - 1, R() * 2 - 1, R() * 2 - 1).normalize(), sd2 = R() < 0.5 ? 1 : -1; if (sd2 * u.z < 0) u.z = -u.z;
      sp[q * 3] = u.x * 1.33; sp[q * 3 + 1] = u.y * 0.98; sp[q * 3 + 2] = sd2 * 0.42 + u.z * 0.63; ph.push(R());
    }
    var sg = new T3.BufferGeometry(); sg.setAttribute('position', new T3.BufferAttribute(sp, 3)); sg.setAttribute('color', new T3.BufferAttribute(sc, 4));
    var sparks = new T3.Points(sg, new T3.PointsMaterial({ size: 0.2, map: glowTexture(), vertexColors: true, transparent: true, depthWrite: false }));
    bg.add(sparks); m.sparks = { geo: sg, ph: ph, n: NS, pts: sparks };

    // ---- arm: fixed upper arm + biceps, elbow, rotating forearm and hand ----
    var skin = std(SKIN, { roughness: 0.7 }), nailM = std(0xf6d9e2, { roughness: 0.25 });
    var upper = new T3.Mesh(new T3.CylinderGeometry(0.46, 0.42, 1.6, 32), skin); upper.position.set(-4.0, -2.1, 0); S.add(upper);
    var cap = new T3.Mesh(new T3.SphereGeometry(0.42, 24, 16), skin); cap.position.set(-4.0, -2.9, 0); S.add(cap);
    var elbow = new T3.Mesh(new T3.SphereGeometry(0.47, 28, 20), skin); elbow.position.set(-4.0, -1.3, 0); S.add(elbow);
    var fore = new T3.Group(); fore.position.set(-4.0, -1.3, 0); S.add(fore); m.arm = fore;
    var fa = new T3.Mesh(new T3.CylinderGeometry(0.27, 0.44, 1.25, 32), skin); fa.position.y = 0.62; fore.add(fa);
    var wrist = new T3.Mesh(new T3.SphereGeometry(0.27, 20, 14), skin); wrist.position.y = 1.25; fore.add(wrist);
    var palm = new T3.Mesh(new T3.SphereGeometry(1, 28, 20), skin); palm.scale.set(0.19, 0.36, 0.36); palm.position.set(0, 1.58, 0); fore.add(palm);
    function finger(z, segs, r0) {
      var fg = new T3.Group(); fg.position.set(0, 1.86, z); var y0 = 0, r = r0;
      segs.forEach(function (L, i) {
        var seg = new T3.Mesh(new T3.CapsuleGeometry(r, L, 6, 12), skin); seg.position.y = y0 + L / 2 + r * 0.4; fg.add(seg);
        if (i === segs.length - 1) { var nl = new T3.Mesh(new T3.SphereGeometry(1, 12, 8), nailM); nl.scale.set(0.03, 0.075, r * 0.7); nl.position.set(r * 0.85, seg.position.y + L * 0.25, 0); fg.add(nl); }
        y0 += L + r * 0.9; r *= 0.93;
      }); fore.add(fg); return fg;
    }
    finger(-0.24, [0.2, 0.13, 0.11], 0.068); finger(-0.08, [0.28, 0.17, 0.13], 0.072); finger(0.08, [0.3, 0.2, 0.14], 0.074); finger(0.24, [0.25, 0.16, 0.13], 0.074);
    var th = finger(0.0, [0.2, 0.16], 0.085); th.position.set(0, 1.48, 0.34); th.rotation.x = 0.9;
    var recDot = new T3.Mesh(new T3.SphereGeometry(0.075, 16, 12), std(0xffc20e, { emissive: hex(0xffc20e), emissiveIntensity: 0.7 }));
    recDot.position.set(-0.19, 1.58, 0.05); fore.add(recDot); m.recDot = recDot;
    // biceps (fibre-striped belly) with tendons
    var mg = new T3.SphereGeometry(1, 40, 28), mp = mg.attributes.position, mc = new Float32Array(mp.count * 3);
    for (var k = 0; k < mp.count; k++) { var an = Math.atan2(mp.getZ(k), mp.getX(k)), sh = 0.82 + 0.18 * Math.sin(an * 18), cc = new T3.Color(0xd9534f); mc[k * 3] = cc.r * sh; mc[k * 3 + 1] = cc.g * sh; mc[k * 3 + 2] = cc.b * sh; }
    mg.setAttribute('color', new T3.BufferAttribute(mc, 3));
    var muscle = new T3.Mesh(mg, std(0xffffff, { vertexColors: true, roughness: 0.45, emissive: hex(MOT), emissiveIntensity: 0 }));
    muscle.scale.set(0.3, 0.7, 0.26); muscle.position.set(-4.0, -1.95, 0.45); S.add(muscle); m.muscle = muscle;
    var tendM = std(0xf3efe6, { roughness: 0.4 });
    var t1 = new T3.Mesh(new T3.CylinderGeometry(0.05, 0.07, 0.4, 10), tendM); t1.position.set(-4.0, -1.1, 0.4); S.add(t1);
    var t2 = new T3.Mesh(new T3.CylinderGeometry(0.07, 0.05, 0.3, 10), tendM); t2.position.set(-4.0, -2.78, 0.35); S.add(t2);

    // ---- stimuli: hot plate, pin, ball ----
    var slab = new T3.Group(); slab.position.set(-4.46, 0.3, 0.05); S.add(slab); m.slab = slab;
    var body = new T3.Mesh(new T3.BoxGeometry(0.5, 1.5, 1.4), std(0x3a3f47, { metalness: 0.7, roughness: 0.35 })); slab.add(body);
    var faceM = std(0xff7a2f, { emissive: hex(0xff3b00), emissiveIntensity: 0.8, roughness: 0.4 });
    var face = new T3.Mesh(new T3.BoxGeometry(0.05, 1.3, 1.2), faceM); face.position.x = 0.24; slab.add(face);
    [0.14, 0.3, 0.46].forEach(function (rr) { var co = new T3.Mesh(new T3.TorusGeometry(rr, 0.032, 8, 40), std(0xffd27a, { emissive: hex(0xffa000), emissiveIntensity: 1.0 })); co.rotation.y = Math.PI / 2; co.position.x = 0.265; slab.add(co); });
    m.slabMats = [faceM];
    var pin = new T3.Group(); pin.position.set(-4.2, 0.3, 0.05); S.add(pin); m.pin = pin;
    var steel = std(0xc9d1da, { metalness: 0.85, roughness: 0.22 });
    var tip = new T3.Mesh(new T3.ConeGeometry(0.06, 0.7, 16), steel); tip.rotation.z = -Math.PI / 2; tip.position.x = -0.35; pin.add(tip);
    var shaft = new T3.Mesh(new T3.CylinderGeometry(0.06, 0.06, 0.6, 16), steel); shaft.rotation.z = Math.PI / 2; shaft.position.x = -1.0; pin.add(shaft);
    var head = new T3.Mesh(new T3.SphereGeometry(0.2, 20, 14), std(MOT, { roughness: 0.3 })); head.position.x = -1.4; pin.add(head);
    var ball = new T3.Group(); S.add(ball); m.ball = ball;
    var bm = std(0xc4181e, { roughness: 0.35 });
    ball.add(new T3.Mesh(new T3.SphereGeometry(0.32, 32, 24), bm));
    [0, 0.07, -0.07].forEach(function (o, idx) { var sm = new T3.Mesh(new T3.TorusGeometry(Math.sqrt(0.32 * 0.32 - o * o) + 0.002, idx ? 0.008 : 0.016, 6, 40), std(0xf3ead2)); sm.position.z = o; ball.add(sm); });
    m.trail = []; for (var tI = 0; tI < 3; tI++) { var gh = new T3.Mesh(new T3.SphereGeometry(0.28 - tI * 0.05, 14, 10), new T3.MeshBasicMaterial({ color: 0xc4181e, transparent: true, opacity: 0.25 - tI * 0.07 })); S.add(gh); m.trail.push(gh); }
    // heat shimmer
    var gt = glowTexture(); m.steam = [];
    for (var sI = 0; sI < 7; sI++) { var spr = new T3.Sprite(new T3.SpriteMaterial({ map: gt, transparent: true, depthWrite: false, blending: T3.AdditiveBlending, color: 0xff8a3c })); spr.userData = { ph: sI / 7, dz: (sI % 3 - 1) * 0.3 }; S.add(spr); m.steam.push(spr); }

    // ---- eye with cornea, iris, two eyelids ----
    var eg = new T3.Group(); eg.position.set(PT.eye[0], PT.eye[1], PT.eye[2]); S.add(eg); m.eye = eg;
    eg.add(new T3.Mesh(new T3.SphereGeometry(0.38, 32, 24), std(0xf7f4ee, { roughness: 0.3 })));
    var ic = document.createElement('canvas'); ic.width = ic.height = 256; var ig = ic.getContext('2d'), Ri = rng(11);
    var gr = ig.createRadialGradient(128, 128, 20, 128, 128, 128); gr.addColorStop(0, '#9a6a2e'); gr.addColorStop(0.7, '#5b8fb8'); gr.addColorStop(1, '#1d3550'); ig.fillStyle = gr; ig.fillRect(0, 0, 256, 256);
    for (var li = 0; li < 140; li++) { var aa = Ri() * 6.283; ig.strokeStyle = 'rgba(' + (Ri() < 0.5 ? '255,255,255,.22' : '10,20,40,.3') + ')'; ig.lineWidth = 1 + Ri() * 1.5; ig.beginPath(); ig.moveTo(128 + Math.cos(aa) * 40, 128 + Math.sin(aa) * 40); ig.lineTo(128 + Math.cos(aa) * 124, 128 + Math.sin(aa) * 124); ig.stroke(); }
    ig.fillStyle = '#050508'; ig.beginPath(); ig.arc(128, 128, 38, 0, 6.283); ig.fill();
    ig.fillStyle = 'rgba(255,255,255,.9)'; ig.beginPath(); ig.arc(104, 104, 9, 0, 6.283); ig.fill();
    var itx = new T3.CanvasTexture(ic); setSRGB(itx);
    var iris = new T3.Mesh(new T3.CircleGeometry(0.18, 40), new T3.MeshStandardMaterial({ map: itx, roughness: 0.3 })); iris.position.z = 0.385; eg.add(iris);
    var cornea = new T3.Mesh(new T3.SphereGeometry(0.26, 28, 20), new T3.MeshStandardMaterial({ color: 0xdff0ff, transparent: true, opacity: 0.22, roughness: 0.05, depthWrite: false })); cornea.position.z = 0.14; eg.add(cornea);
    var lidM = std(SKIN, { side: T3.DoubleSide, roughness: 0.7 });
    var up = new T3.Mesh(new T3.SphereGeometry(0.43, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2), lidM); up.rotation.x = -1.25; eg.add(up); m.lidUp = up;
    var lo = new T3.Mesh(new T3.SphereGeometry(0.43, 32, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), lidM); lo.rotation.x = 1.25; eg.add(lo); m.lidLo = lo;

    // ---- nerves: dim base + bright lit copy (drawRange reveals progress) ----
    Object.keys(LINES).forEach(function (k) {
      var L = LINES[k], curve = new T3.CatmullRomCurve3(L.pts.map(V3), false, 'catmullrom', 0.5);
      var geo = new T3.TubeGeometry(curve, TUBE_SEG, L.r, TUBE_RAD, false);
      var base = new T3.Mesh(geo, std(L.col, { transparent: true, opacity: 0.35, roughness: 0.6 }));
      var lit = new T3.Mesh(geo.clone(), std(L.col, { emissive: hex(L.col), emissiveIntensity: 0.6, roughness: 0.4 }));
      lit.scale.setScalar(1.0001); S.add(base); S.add(lit);
      m.lines[k] = { curve: curve, base: base, lit: lit, len: curve.getLength() };
    });
    // myelin sheaths with nodes of Ranvier on the long peripheral nerves
    ['sens', 'motor'].forEach(function (k) {
      var o = m.lines[k], N = 14, col = new T3.Color(LINES[k].col).lerp(new T3.Color(0xf6efd8), 0.62), spc = 0.8 * o.len / N, ylen = Math.max(0.02, spc * 0.74 - 0.26);
      for (var i = 0; i < N; i++) {
        var q = 0.06 + 0.8 * (i + 0.5) / N, mat = new T3.MeshStandardMaterial({ color: col.clone(), roughness: 0.35, emissive: new T3.Color(LINES[k].col), emissiveIntensity: 0 });
        var b = new T3.Mesh(new T3.CapsuleGeometry(0.13, ylen, 6, 14), mat);
        b.position.copy(o.curve.getPointAt(q)); b.quaternion.setFromUnitVectors(new T3.Vector3(0, 1, 0), o.curve.getTangentAt(q).normalize()); S.add(b);
        m.beads[k].push({ mesh: b, q: q });
      }
    });
    // sensory neuron: cell body in the dorsal root ganglion (T-shaped), terminals in the cord
    var gq = m.lines.sens.curve.getPointAt(0.93), gp = gq.clone().add(new T3.Vector3(0, 0.34, 0.12));
    var sgrp = new T3.Group(); S.add(sgrp); m.sensExtras = sgrp;
    tube(sgrp, [gq, gq.clone().lerp(gp, 0.5).add(new T3.Vector3(0.02, 0, 0)), gp], 0.03, std(SENS), 8);
    var soma = new T3.Mesh(new T3.SphereGeometry(0.2, 24, 18), std(SENS, { roughness: 0.4 })); soma.position.copy(gp); sgrp.add(soma);
    var nuc = new T3.Mesh(new T3.SphereGeometry(0.085, 14, 10), std(0x1b3f7a)); nuc.position.copy(gp).add(new T3.Vector3(0, 0, 0.1)); sgrp.add(nuc);
    m.somaPos = gp;
    branchy(sgrp, PT.dorsal, [[0.5, 0.45, 0.1], [0.5, -0.35, 0.1], [0.6, 0.0, -0.1]], 0.3, SENS, 0.022, 0xffd34d);
    // relay neuron in the cord
    var rgrp = new T3.Group(); S.add(rgrp); m.relayExtras = rgrp;
    var rs = new T3.Mesh(new T3.SphereGeometry(0.15, 20, 14), std(RELAY)); rs.position.set(3.06, -0.65, 0.02); rgrp.add(rs);
    branchy(rgrp, [3.06, -0.65, 0.02], [[0.5, 0.5, 0.2], [0.55, -0.4, -0.2], [0.2, 0.2, -0.7]], 0.28, RELAY, 0.02);
    // motor neuron: cell body + dendrites in the cord, axon terminals at the muscle (neuromuscular junction)
    var mgrp = new T3.Group(); S.add(mgrp); m.motorExtras = mgrp;
    var ms = new T3.Mesh(new T3.SphereGeometry(0.18, 22, 16), std(MOT, { roughness: 0.4 })); ms.position.set(3.1, -1.5, 0.0); mgrp.add(ms);
    var mn = new T3.Mesh(new T3.SphereGeometry(0.07, 12, 8), std(0x7a0c20)); mn.position.set(3.1, -1.5, 0.12); mgrp.add(mn);
    tube(mgrp, [[3.1, -1.5, 0.0], [2.95, -1.5, 0.08], PT.ventral], 0.04, std(MOT), 8);
    branchy(mgrp, [3.1, -1.5, 0.0], [[0.5, 0.6, 0.3], [0.6, -0.6, 0.2], [0.3, 0.1, -0.8], [0.1, 0.8, 0.4]], 0.26, MOT, 0.02);
    var nmj = new T3.Group(); S.add(nmj); m.nmj = nmj;
    var gp2 = std(0xffc20e, { emissive: hex(0xffc20e), emissiveIntensity: 0.35 });
    [[0.5, 0.45], [0.55, 0.05], [0.45, -0.35], [-0.35, 0.4], [-0.4, -0.25]].forEach(function (d) {
      var a = new T3.Vector3(PT.muscle[0], PT.muscle[1], PT.muscle[2]), b = a.clone().add(new T3.Vector3(d[0] * 0.5, d[1] * 0.5, -0.08));
      tube(nmj, [a, a.clone().lerp(b, 0.5).add(new T3.Vector3(0, 0.02, 0.03)), b], 0.022, std(MOT), 8);
      var bb = new T3.Mesh(new T3.SphereGeometry(0.06, 12, 8), gp2); bb.position.copy(b); nmj.add(bb);
    });

    // ---- synapses ----
    ['syn1', 'syn2'].forEach(function (k) { var s = mkSyn(); S.add(s); m.syn[k] = s; });

    // ---- impulse (always drawn on top so it stays visible inside the brain) ----
    var imp = new T3.Mesh(new T3.SphereGeometry(0.19, 24, 16), new T3.MeshBasicMaterial({ color: 0xffc20e, depthTest: false })); imp.renderOrder = 12; S.add(imp);
    var halo = new T3.Sprite(new T3.SpriteMaterial({ map: glowTexture(), transparent: true, depthTest: false, depthWrite: false, blending: T3.AdditiveBlending })); halo.renderOrder = 11; halo.scale.setScalar(1.6); S.add(halo);
    m.imp = imp; m.halo = halo;

    // ---- labels (main + detail) ----
    function lb(key, str, col, h, p, bold, detail) { var s = mkLabel(str, col, h, bold); s.position.set(p[0], p[1], p[2]); S.add(s); m.lab[key] = s; if (detail) m.det.push(s); }
    lb('brain', 'Brain', CNS, 0.42, [4.95, 4.3, 0.3]);
    lb('cord', 'Spinal cord', CNS, 0.4, [4.85, -2.3, 0.3]);
    lb('limb', 'Hand on hot plate', '#7a4b10', 0.4, [-4.1, 1.55, 0.4]);
    lb('muscle', 'Muscle (effector)', '#8a1022', 0.4, [-4.0, -3.0, 0.8]);
    lb('receptor', 'Receptor', '#002147', 0.36, [-3.35, 0.35, 0.8], false);
    lb('sens', 'Sensory neuron', SENS, 0.4, [-1.7, 1.55, 0.65]);
    lb('relay', 'Relay neuron', RELAY, 0.4, [4.95, -0.65, 0.2]);
    lb('motor', 'Motor neuron', MOT, 0.4, [-0.9, -2.55, 0.7]);
    lb('eye', 'Eye', '#002147', 0.4, [0.9, 2.65, 0.95]);
    lb('opt', 'Optic nerve', SENS, 0.38, [1.7, 3.95, 0.6]);
    lb('lidm', 'Eyelid muscle', MOT, 0.38, [0.25, 4.5, 0.95]);
    lb('think', 'Thinking', '#0b5c3c', 0.36, [3.0, 3.15, 1.2], false);
    lb('fore', 'Forebrain', '#8a3b36', 0.3, [2.35, 4.55, 0.6], true, true);
    lb('cere', 'Cerebellum', '#8a3b36', 0.3, [5.05, 2.3, 0.3], true, true);
    lb('stem', 'Brain stem', '#8a3b36', 0.3, [4.75, 1.8, 0.3], true, true);
    lb('myel', 'Myelin sheath', '#7a6a2a', 0.3, [-1.5, -1.5, 0.9], true, true);
    lb('cell', 'Cell body', SENS, 0.3, [m.somaPos.x, m.somaPos.y + 0.45, m.somaPos.z], true, true);
    lb('term', 'Axon terminals', '#8a1022', 0.3, [-2.9, -1.35, 1.0], true, true);
    lb('grey', 'Grey matter', '#555566', 0.3, [4.85, 0.45, 0.3], true, true);
    lb('synl', 'Synapse', '#7a5a00', 0.3, [0, 0, 0], true, true);
    return m;
  }

  var VIEW1 = null, VIEW2 = null, BARS = null, DETAILS = true;
  var anim = { arm: 0, lid: 0, mus: 0 };
  var lastPhase = '', lastHud = '';

  function stationPos(k, v) {
    var eye = v.stim === 'sight';
    if (k === 'rec') return eye ? PT.eye : PT.skin;
    if (k === 'mus') return eye && v.path === 'reflex' ? PT.lid : PT.muscle;
    if (k === 'brain') return PT.brain;
    if (k === 'relay') return PT.eyeRelay;
    if (k === 'syn1') return eye ? PT.optEnd : PT.dorsal;
    if (k === 'syn2') return eye && v.path === 'reflex' ? PT.eyeSyn2 : PT.ventral;
    return PT.brain;
  }

  function animateModel(v, now) {
    var eye = v.stim === 'sight', reflex = v.path === 'reflex';
    var tNow = Math.min(simT, v.total), done = simT >= v.total, cur = null, byK = {};
    v.seg.forEach(function (s) { byK[s.k] = s; if (s.t0 <= tNow && tNow < s.t1) cur = s; });
    if (!cur) cur = v.seg[v.seg.length - 1];

    // stimulus objects
    M.slab.visible = v.stim === 'heat'; M.pin.visible = v.stim === 'pin'; M.ball.visible = eye;
    M.slabMats[0].emissiveIntensity = 0.7 + 0.25 * Math.sin(now / 180);
    var bk = ease(tNow / Math.max(1, v.total * 0.5));
    M.ball.position.set(lerp(-3.4, -0.7, bk), lerp(4.0, 3.5, bk), lerp(4.2, 2.4, bk)); M.ball.rotation.x = now / 260; M.ball.rotation.y = now / 330;
    M.trail.forEach(function (g, i) { g.visible = eye && bk > 0.02 && bk < 0.98; var kk = Math.max(0, bk - 0.06 * (i + 1)); g.position.set(lerp(-3.4, -0.7, kk), lerp(4.0, 3.5, kk), lerp(4.2, 2.4, kk)); });
    M.steam.forEach(function (s) {
      s.visible = v.stim === 'heat'; var p = ((now / 1800) + s.userData.ph) % 1;
      s.position.set(-4.35 + Math.sin(p * 6 + s.userData.ph * 9) * 0.06, 1.1 + p * 1.1, 0.05 + s.userData.dz); s.scale.setScalar(0.35 + p * 0.5); s.material.opacity = 0.5 * (1 - p);
    });
    M.recDot.visible = !eye;

    // labels and per-pathway parts
    var L = M.lab;
    labelSet(L.limb, eye ? 'Arm' : (v.stim === 'heat' ? 'Hand on hot plate' : 'Finger on pin'));
    var hasSens = !!byK.sens, hasMotor = !!byK.motor, relayLine = !eye && reflex;
    L.receptor.visible = !eye; L.sens.visible = !eye; L.relay.visible = relayLine;
    L.eye.visible = eye; L.opt.visible = eye; L.lidm.visible = eye && reflex; L.think.visible = !reflex;
    M.eye.visible = eye;
    L.motor.visible = hasMotor; L.muscle.visible = !(eye && reflex);
    M.sensExtras.visible = hasSens; M.relayExtras.visible = relayLine; M.motorExtras.visible = hasMotor; M.nmj.visible = hasMotor;
    L.fore.visible = DETAILS; L.cere.visible = DETAILS; L.stem.visible = DETAILS; L.grey.visible = DETAILS && !eye;
    L.myel.visible = DETAILS && hasMotor; L.cell.visible = DETAILS && hasSens; L.term.visible = DETAILS && hasMotor;

    // nerves + myelin sheaths
    Object.keys(M.lines).forEach(function (k) {
      var o = M.lines[k], s = byK[k], vis = !!s && !(k === 'relay' && eye);
      o.base.visible = vis; o.lit.visible = vis;
      var p = vis ? clamp((tNow - s.t0) / Math.max(1e-6, s.ms), 0, 1) : 0;
      if (vis) o.lit.geometry.setDrawRange(0, Math.floor(p * TUBE_SEG) * TUBE_RAD * 6);
      if (M.beads[k]) M.beads[k].forEach(function (b) { b.mesh.visible = vis; if (vis) b.mesh.material.emissiveIntensity = p >= b.q ? 0.7 : 0; });
    });

    // synapses
    var synOn = null;
    ['syn1', 'syn2'].forEach(function (k) {
      var s = byK[k], g = M.syn[k]; g.visible = !!s; if (!s) return;
      g.position.copy(V3(stationPos(k, v)));
      var on = tNow >= s.t0 ? 1 : 0, act = (tNow >= s.t0 && tNow < s.t1) ? 1 : 0, ud = g.userData;
      ud.gold.emissiveIntensity = 0.2 + 0.4 * on + 0.5 * act; ud.pale.emissiveIntensity = 0.1 + 0.6 * act;
      g.scale.setScalar(1 + 0.45 * act);
      ud.ves.forEach(function (ve, i) { ve.position.x = -0.1 + 0.12 * act * (0.6 + 0.4 * Math.sin(now / 70 + i)); });
      if (k === 'syn1') synOn = g.position;
    });
    L.synl.visible = DETAILS && !!synOn; if (synOn) L.synl.position.set(synOn.x + (eye ? -0.2 : 0.0), synOn.y + 0.5, synOn.z + 0.5);

    // impulse position
    var pos, ln = M.lines[cur.k];
    if (cur.len && ln) pos = ln.curve.getPointAt(clamp((tNow - cur.t0) / Math.max(1e-6, cur.ms), 0, 1));
    else if (cur.k === 'relay' && !eye) pos = M.lines.relay.curve.getPointAt(clamp((tNow - cur.t0) / Math.max(1e-6, cur.ms), 0, 1));
    else pos = V3(stationPos(cur.k, v));
    var pulse = cur.k === 'brain' ? 1 + 0.25 * Math.sin(simT / 20) : 1;
    M.imp.position.copy(pos); M.imp.scale.setScalar(pulse);
    M.halo.position.copy(pos); M.halo.scale.setScalar(1.5 * pulse * (1 + 0.1 * Math.sin(now / 90)));

    // brain activity: forebrain thinks (voluntary), brain stem reflex centre (eye reflex)
    var thinking = cur.k === 'brain' ? 1 : 0, stemOn = (eye && reflex && cur.k === 'relay') ? 1 : 0;
    var pulseB = thinking ? 0.16 + 0.1 * Math.sin(now / 160) : 0;
    M.brainMat.emissiveIntensity = lerp(M.brainMat.emissiveIntensity, pulseB, 0.2);
    M.cereMat.emissiveIntensity = M.brainMat.emissiveIntensity * 0.6;
    M.stemMat.emissiveIntensity = lerp(M.stemMat.emissiveIntensity, stemOn ? 0.7 : (thinking ? 0.08 : 0), 0.25);
    var sk = M.sparks, ca = sk.geo.attributes.color;
    for (var i = 0; i < sk.n; i++) {
      var w = thinking ? Math.pow(Math.max(0, Math.sin(now * 0.006 * (0.6 + sk.ph[i]) + sk.ph[i] * 40)), 2) : 0;
      ca.setXYZW(i, 1, 0.78, 0.2, w);
    }
    ca.needsUpdate = true; M.sparks.pts.visible = !!thinking;

    // response: muscle contracts, forearm withdraws / eyelids close
    var resp = tNow >= byK.mus.t0 ? 1 : 0;
    var armTarget = eye ? (reflex ? 0 : 0.55) : -0.55;
    anim.mus = lerp(anim.mus, resp, 0.14); anim.arm = lerp(anim.arm, resp * armTarget, 0.07);
    var lidT = eye && reflex ? resp : 0; anim.lid = lerp(anim.lid, lidT, 0.22);
    M.arm.rotation.z = anim.arm;
    M.muscle.scale.set(0.3 + 0.12 * anim.mus, 0.7 - 0.2 * anim.mus, 0.26 + 0.1 * anim.mus);
    M.muscle.material.emissiveIntensity = 0.6 * anim.mus * (resp ? 1 : 0);
    M.lidUp.rotation.x = lerp(-1.25, 1.3, anim.lid); M.lidLo.rotation.x = lerp(1.25, -1.3, anim.lid);

    // DOM readouts
    var phase = done ? 'Response complete' : cur.lab;
    if (phase !== lastPhase) { lastPhase = phase; $('phase').textContent = phase; }
    var hud = 't = ' + f(tNow, 0) + ' ms' + (done ? '  ✓ ' + v.resp : '');
    if (hud !== lastHud && $('hudT')) { lastHud = hud; $('hudT').textContent = hud; $('hudT').style.color = done ? CNS : '#002147'; }
    var ttl = reflex ? 'Reflex arc' : 'Voluntary action';
    if ($('hudTitle') && $('hudTitle').textContent !== ttl) $('hudTitle').textContent = ttl;

    VIEW1.render(now);
  }

  // ---------------------------------------------------------------------------
  // Investigation (3D bar chart)
  // ---------------------------------------------------------------------------
  function drawInvestigation() {
    if (!VIEW2) return;
    if (!BARS) { BARS = new T3.Group(); VIEW2.scene.add(BARS); }
    clearGroup(BARS);
    var list = trials.concat([ival()]), mx = 50;
    list.forEach(function (t) { mx = Math.max(mx, t.total); }); mx = Math.ceil(mx / 50) * 50;
    var n = list.length, sp = 1.2, W = n * sp, H = 4, step = mx / 5;
    function std(col, ex) { var p = { color: hex(col), roughness: 0.5, metalness: 0.05 }; for (var k in ex) p[k] = ex[k]; return new T3.MeshStandardMaterial(p); }
    function lab(str, col, h, x, y, z, bold) { var s = mkLabel(str, col, h, bold); s.position.set(x, y, z); BARS.add(s); }

    var slab = new T3.Mesh(new T3.BoxGeometry(W + 1.4, 0.16, 2.4), std(0xe6edf6)); slab.position.set(0, -0.08, 0.2); BARS.add(slab);
    var wall = new T3.Mesh(new T3.PlaneGeometry(W + 1.4, H + 0.2), new T3.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, side: T3.DoubleSide }));
    wall.position.set(0, H / 2 + 0.1, -0.95); BARS.add(wall);
    var pts = [];
    for (var c = 0; c <= mx + 0.1; c += step) {
      var y = c / mx * H; pts.push(new T3.Vector3(-W / 2 - 0.7, y, -0.94), new T3.Vector3(W / 2 + 0.7, y, -0.94));
      lab(f(c, 0), '#63758b', 0.3, -W / 2 - 1.15, y, -0.9, false);
    }
    BARS.add(new T3.LineSegments(new T3.BufferGeometry().setFromPoints(pts), new T3.LineBasicMaterial({ color: 0xb7c4d6 })));
    lab('Response time (ms)', '#182c46', 0.34, -W / 2 - 0.2, H + 0.6, -0.9);
    lab('Reflex arc', MOT, 0.32, W / 2 - 0.2, H + 1.05, -0.9);
    lab('Voluntary', SENS, 0.32, W / 2 - 0.2, H + 0.6, -0.9);

    list.forEach(function (t, i) {
      var x = -W / 2 + sp * (i + 0.5), h = Math.max(0.03, t.total / mx * H), isCur = i === n - 1, col = t.path === 'reflex' ? MOT : SENS;
      var bar = new T3.Mesh(new T3.BoxGeometry(0.76, h, 0.76), std(col, isCur ? { transparent: true, opacity: 0.45 } : {}));
      bar.position.set(x, h / 2, 0); BARS.add(bar);
      if (isCur) { var edge = new T3.LineSegments(new T3.EdgesGeometry(bar.geometry), new T3.LineBasicMaterial({ color: hex(col) })); edge.position.copy(bar.position); BARS.add(edge); }
      lab(f(t.total, 0), '#002147', 0.36, x, h + 0.35, 0);
      lab(isCur ? 'now' : 'T' + (i + 1), '#002147', 0.32, x, -0.35, 1.15);
      lab(t.path === 'reflex' ? 'reflex' : 'volunt.', '#63758b', 0.26, x, -0.72, 1.15, false);
    });
    VIEW2.fit(W / 2 + 2.0, 2.8, [0, H / 2 - 0.1, 0.1]);
  }

  // ---------------------------------------------------------------------------
  // UI
  // ---------------------------------------------------------------------------
  function update() {
    var v = val();
    $('xout').textContent = v.v + ' m/s'; $('yout').textContent = f(v.d, 2) + ' m';
    $('ixout').textContent = $('ix').value + ' m/s'; $('iyout').textContent = f(+$('iy').value, 2) + ' m';
    $('r1').textContent = f(v.total, 1) + ' ms';
    $('r2').textContent = f(v.nerveMs, 1) + ' ms';
    $('r3').textContent = String(v.syn);
    $('r4').textContent = v.centre;
    $('state').textContent = v.resp;
    var proc = v.path === 'voluntary' ? T_BRAIN : T_SYN;
    $('equation').textContent = 't = length ÷ speed + synapses + processing + receptor & muscle = ' + f(v.len, 2) + ' m ÷ ' + v.v + ' m/s + ' + v.syn + ' × ' + T_SYN + ' + ' + proc + ' + ' + (T_MUSCLE + T_RECEPTOR) + ' ≈ ' + f(v.total, 0) + ' ms';
    $('caption').textContent = STIM[v.stim].receptor + ' → ' + v.centre + ' → ' + v.resp;
    var ins = v.path === 'reflex'
      ? 'In a <strong>reflex arc</strong> the impulse goes from the receptor to the ' + (v.stim === 'sight' ? 'brain stem' : 'spinal cord') + ', where a <strong>relay neuron</strong> passes it straight to a motor neuron. No thinking is needed, so the response takes only about <strong>' + f(v.total, 0) + ' ms</strong>. The message also travels on to the brain, so we become aware of the ' + STIM[v.stim].name + ' afterwards.'
      : 'In a <strong>voluntary action</strong> the impulse must reach the <strong>forebrain</strong>, which interprets the ' + STIM[v.stim].name + ' and decides what to do (about ' + T_BRAIN + ' ms), then sends an impulse down to the muscle. Total ≈ <strong>' + f(v.total, 0) + ' ms</strong>, much slower than a reflex.';
    ins += v.v < 15 ? ' At only ' + v.v + ' m/s the nerves alone take ' + f(v.nerveMs, 0) + ' ms: slow conduction delays the response.'
      : ' At each synapse the electrical impulse releases chemicals that cross the gap and start a new impulse in the next neuron, so impulses travel in one direction only.';
    $('insight').innerHTML = ins;
    if (reduce) simT = v.total;
    drawInvestigation();
  }
  function restart() { simT = 0; }

  function frame(ts) {
    requestAnimationFrame(frame);
    var dt = last ? Math.min(50, ts - last) : 0; last = ts;
    if (!$('explore').hidden) {
      var v = val();
      if (!reduce) { simT += dt / SCALE; if (simT > v.total + PAUSE / SCALE) simT = 0; }
      if (VIEW1) animateModel(v, ts);
    } else if (!$('investigate').hidden && VIEW2) {
      VIEW2.render(ts);
    }
  }

  ['x', 'y', 'path', 'stim'].forEach(function (id) { $(id).addEventListener('input', function () { restart(); update(); }); $(id).addEventListener('change', function () { restart(); update(); }); });
  ['ix', 'iy', 'ipath'].forEach(function (id) { $(id).addEventListener('input', update); $(id).addEventListener('change', update); });
  $('fire').addEventListener('click', function () { restart(); update(); });
  if ($('resetView')) $('resetView').addEventListener('click', function () { if (VIEW1) VIEW1.reset(); });
  if ($('toggleDetails')) $('toggleDetails').addEventListener('click', function () { DETAILS = !DETAILS; this.textContent = 'Part names: ' + (DETAILS ? 'On' : 'Off'); this.setAttribute('aria-pressed', DETAILS ? 'true' : 'false'); });
  if ($('resetView2')) $('resetView2').addEventListener('click', function () { if (VIEW2) VIEW2.reset(); });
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
      [i + 1, t.path === 'reflex' ? 'Reflex arc' : 'Voluntary', t.v, f(t.d, 2), t.syn, f(t.total, 1)].forEach(function (c) { tr.insertCell().textContent = String(c); });
    });
  }
  $('record').addEventListener('click', function () {
    var v = ival(); trials.push(v); if (trials.length > 8) trials.shift(); render(); drawInvestigation();
    var pick = document.querySelector('input[name=pred]:checked'), msg = 'Trial recorded: ' + f(v.total, 0) + ' ms.';
    var r = trials.filter(function (t) { return t.path === 'reflex'; }).pop(), vo = trials.filter(function (t) { return t.path === 'voluntary'; }).pop();
    if (r && vo) {
      msg = 'Reflex: ' + f(r.total, 0) + ' ms; voluntary: ' + f(vo.total, 0) + ' ms (about ' + f(vo.total / r.total, 1) + '× longer). ';
      if (r.v !== vo.v || r.d !== vo.d) msg += 'Speed or distance differed, so keep them equal for a fair test. ';
      msg += pick ? (pick.value === 'reflex' ? 'Your prediction was correct: the reflex skips the thinking brain.' : 'Check your prediction: the reflex arc is faster because the spinal cord responds without waiting for the brain.') : 'Now choose a prediction to compare.';
    } else msg += r ? ' Now record a voluntary trial.' : ' Now record a reflex trial.';
    $('feedback').textContent = msg;
  });
  $('clear').addEventListener('click', function () { trials = []; render(); drawInvestigation(); $('feedback').textContent = 'Readings cleared. Start a new investigation.'; });

  // ---------------------------------------------------------------------------
  // Boot
  // ---------------------------------------------------------------------------
  if (T3) {
    VIEW1 = makeView($('model'), { theta: 0.28, phi: 1.32, hw: 5.5, hh: 3.9, target: [-0.1, 0.55, 0.4], depth: 2.6, sway: 0.18 });
    VIEW2 = makeView($('investigation'), { theta: 0.22, phi: 1.2, hw: 5, hh: 3.4, target: [0, 1.9, 0.1], depth: 3, sway: 0.1 });
  }
  if (VIEW1) M = buildModel(VIEW1);
  else { var cap = $('caption'); if (cap) cap.textContent = '3D view needs WebGL, which is not available in this browser.'; }

  window.addEventListener('resize', update);
  update();
  requestAnimationFrame(frame);
})();
