/*
 * Shared 3D badge engine (kit). A gold medal with an Oxford-blue enamel centre, a crimson ring,
 * arc lettering, an emblem drawn by the lab, and orbiting particles. Drag to spin; idles slowly.
 *
 *   BADGE.create({
 *     title: 'COULOMB\'S LAW',            // arc text on the front, top
 *     topic: 4,                           // "CHAPTER 1  TOPIC 4" on the back
 *     chapter: 2,                         // optional, default 1
 *     class: 12,                           // optional, default 12
 *     backLines: ['Coulomb\'s Law'],      // 1–2 lines under "MASTERED" on the back
 *     formula: 'F = kq₁q₂/r²',            // written in the enamel under the emblem
 *     emblem: function (ctx, p, H) {...}, // draws the picture in the enamel centre (see H below)
 *     particles: 'electron' | 'proton' | 'mixed'
 *   });
 *
 * Colours come from the palette p: draw with p.line (yellow), p.pos (crimson), p.neg (blue),
 * p.text and p.enamel, so the same drawing also produces the metal/roughness map.
 */
(function () {
  var BADGE = (window.BADGE = {});

  BADGE.create = function (cfg) {
    var canvas = document.getElementById('c');
    var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
    camera.position.set(0, 0, 5.6);

    // studio environment for metallic reflections (built in code, no image files)
    (function () {
      var env = new THREE.Scene();
      env.background = new THREE.Color(0x8e9bb0);
      function panel(w, h, color, x, y, z) {
        var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: color, side: THREE.DoubleSide }));
        m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m);
      }
      panel(6, 3, new THREE.Color(3, 2.8, 2.5), 0, 6, 4);
      panel(3, 6, new THREE.Color(1.6, 1.8, 2.4), -7, 0, 2);
      panel(3, 6, new THREE.Color(2.4, 1.9, 1.2), 7, 1, 1);
      panel(8, 2, new THREE.Color(0.5, 0.7, 1.2), 0, -6, 2);
      var pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(env, 0.04).texture;
      pmrem.dispose();
    })();
    var key = new THREE.DirectionalLight(0xffffff, 1.2); key.position.set(2, 3, 4); scene.add(key);
    scene.add(new THREE.AmbientLight(0x6080b0, 0.3));

    var S = 1024, C = S / 2;
    var GOLD = { color: true, gold: '#f0b520', goldHi: '#ffe58c', goldLo: '#a37406', enamel: '#002147', enamelHi: '#0a3a73', text: '#002147', pos: '#DC143C', neg: '#3d9bff', line: '#FFC20E', ring: '#DC143C', white: '#ffffff' };
    var MR = { color: false, gold: 'rgb(0,80,255)', enamel: 'rgb(0,115,0)', text: 'rgb(0,150,40)', pos: 'rgb(0,40,0)', neg: 'rgb(0,40,0)', line: 'rgb(0,80,255)', ring: 'rgb(0,60,0)', white: 'rgb(0,40,0)' };

    function arcText(ctx, text, radius, center, top, weight, size, color) {
      ctx.save();
      // shrink long titles so they fit within ~150° of the rim
      var font = function (s) { return weight + ' ' + s + 'px "Segoe UI", Arial, sans-serif'; };
      ctx.font = font(size);
      var spacing = 6, maxArc = radius * 2.6;
      var measure = function () { return text.split('').reduce(function (a, c) { return a + ctx.measureText(c).width + spacing; }, -spacing); };
      while (measure() > maxArc && size > 30) { size -= 2; ctx.font = font(size); }
      ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      var chars = text.split(''), widths = chars.map(function (c) { return ctx.measureText(c).width; });
      var total = widths.reduce(function (a, b) { return a + b; }, 0) + (chars.length - 1) * spacing;
      var angle = center - (top ? 1 : -1) * (total / radius) / 2;
      chars.forEach(function (ch, i) {
        var a = angle + (top ? 1 : -1) * (widths[i] / 2) / radius;
        ctx.save();
        ctx.translate(C + Math.cos(a) * radius, C + Math.sin(a) * radius);
        ctx.rotate(a + (top ? Math.PI / 2 : -Math.PI / 2));
        ctx.fillText(ch, 0, 0);
        ctx.restore();
        angle += (top ? 1 : -1) * (widths[i] + spacing) / radius;
      });
      ctx.restore();
    }
    function goldFill(ctx, p) {
      if (!p.color) return p.gold;
      var g = ctx.createRadialGradient(C - 140, C - 160, 20, C, C, C);
      g.addColorStop(0, p.goldHi); g.addColorStop(0.55, p.gold); g.addColorStop(1, p.goldLo);
      return g;
    }
    function enamel(ctx, p, R) {
      if (p.color) {
        var eg = ctx.createRadialGradient(C, C - R * 0.4, R * 0.1, C, C, R);
        eg.addColorStop(0, p.enamelHi); eg.addColorStop(1, p.enamel); ctx.fillStyle = eg;
      } else ctx.fillStyle = p.enamel;
      ctx.beginPath(); ctx.arc(C, C, R, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = p.ring; ctx.lineWidth = 18;
      ctx.beginPath(); ctx.arc(C, C, R + 9, 0, Math.PI * 2); ctx.stroke();
    }
    function stars(ctx, p, r) {
      [Math.PI, 0].forEach(function (a) {
        ctx.fillStyle = p.text; ctx.beginPath();
        for (var i = 0; i < 10; i++) { var rr = i % 2 ? 9 : 22, aa = -Math.PI / 2 + i * Math.PI / 5; ctx.lineTo(C + Math.cos(a) * r + Math.cos(aa) * rr, C + Math.sin(a) * r + Math.sin(aa) * rr); }
        ctx.fill();
      });
    }

    /** Helpers handed to the lab's emblem function. Coordinates: canvas of S×S, centre (C, C), enamel radius R. */
    function helpers(ctx, p, R) {
      return {
        S: S, C: C, R: R,
        sphere: function (x, y, r, sign) {
          var base = sign > 0 ? p.pos : sign < 0 ? p.neg : p.line;
          if (p.color) {
            var g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
            g.addColorStop(0, '#ffffff'); g.addColorStop(0.25, base); g.addColorStop(1, sign > 0 ? '#6e0a1e' : sign < 0 ? '#0b3a7a' : '#a37406');
            ctx.fillStyle = g;
          } else ctx.fillStyle = base;
          ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
          if (!sign) return;
          ctx.strokeStyle = p.color ? '#ffffff' : p.text; ctx.lineWidth = Math.max(6, r * 0.2); ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(x - r * 0.42, y); ctx.lineTo(x + r * 0.42, y);
          if (sign > 0) { ctx.moveTo(x, y - r * 0.42); ctx.lineTo(x, y + r * 0.42); }
          ctx.stroke();
        },
        arrow: function (x1, y1, x2, y2, color, w) {
          var ang = Math.atan2(y2 - y1, x2 - x1), hs = (w || 10) * 2.6;
          ctx.strokeStyle = ctx.fillStyle = color || p.line; ctx.lineWidth = w || 10; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2 - Math.cos(ang) * hs * 0.7, y2 - Math.sin(ang) * hs * 0.7); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(x2, y2);
          ctx.lineTo(x2 - Math.cos(ang - 0.45) * hs, y2 - Math.sin(ang - 0.45) * hs);
          ctx.lineTo(x2 - Math.cos(ang + 0.45) * hs, y2 - Math.sin(ang + 0.45) * hs);
          ctx.closePath(); ctx.fill();
        },
        line: function (pts, color, w, dash) {
          ctx.save(); ctx.strokeStyle = color || p.line; ctx.lineWidth = w || 7; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
          if (dash) ctx.setLineDash(dash);
          ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
          for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
          ctx.stroke(); ctx.restore();
        },
        text: function (t, x, y, size, color, italic) {
          ctx.fillStyle = color || p.line; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.font = (italic ? 'italic ' : '') + '800 ' + size + 'px ' + (italic ? 'Georgia, "Times New Roman", serif' : '"Segoe UI", Arial, sans-serif');
          ctx.fillText(t, x, y);
        },
      };
    }

    function drawFront(p) {
      var cv = document.createElement('canvas'); cv.width = cv.height = S;
      var ctx = cv.getContext('2d');
      ctx.fillStyle = goldFill(ctx, p); ctx.fillRect(0, 0, S, S);
      ctx.strokeStyle = p.color ? 'rgba(120,80,10,.35)' : p.text; ctx.lineWidth = 3;
      [C * 0.97, C * 0.93, C * 0.7].forEach(function (r) { ctx.beginPath(); ctx.arc(C, C, r, 0, Math.PI * 2); ctx.stroke(); });
      arcText(ctx, cfg.title, C * 0.815, -Math.PI / 2, true, 800, 66, p.text);
      arcText(ctx, 'CLASS ' + (cfg.class || 12) + '  ' + (cfg.subject || 'PHYSICS').toUpperCase(), C * 0.815, Math.PI / 2, false, 800, 54, p.text);
      stars(ctx, p, C * 0.815);
      var R = C * 0.66;
      enamel(ctx, p, R);
      ctx.save();
      ctx.beginPath(); ctx.arc(C, C, R - 6, 0, Math.PI * 2); ctx.clip();
      cfg.emblem(ctx, p, helpers(ctx, p, R));
      ctx.restore();
      if (cfg.formula) {
        ctx.fillStyle = p.line; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        var size = 86;
        do { ctx.font = 'italic 800 ' + size + 'px Georgia, "Times New Roman", serif'; size -= 4; } while (ctx.measureText(cfg.formula).width > R * 1.45 && size > 40);
        ctx.fillText(cfg.formula, C, C + R * 0.62);
      }
      return cv;
    }

    function drawBack(p) {
      var cv = document.createElement('canvas'); cv.width = cv.height = S;
      var ctx = cv.getContext('2d');
      ctx.fillStyle = goldFill(ctx, p); ctx.fillRect(0, 0, S, S);
      ctx.strokeStyle = p.color ? 'rgba(120,80,10,.35)' : p.text; ctx.lineWidth = 3;
      for (var r = C * 0.25; r < C * 0.97; r += 26) { ctx.beginPath(); ctx.arc(C, C, r, 0, Math.PI * 2); ctx.stroke(); }
      arcText(ctx, 'LABS BY CARAWIN', C * 0.84, -Math.PI / 2, true, 800, 62, p.text);
      arcText(ctx, 'CHAPTER ' + (cfg.chapter || 1) + '  TOPIC ' + cfg.topic, C * 0.84, Math.PI / 2, false, 800, 50, p.text);
      var R = C * 0.62;
      enamel(ctx, p, R);
      ctx.fillStyle = p.line; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '800 92px "Segoe UI", Arial, sans-serif'; ctx.fillText('MASTERED', C, C - 80);
      var lines = cfg.backLines || [];
      lines.forEach(function (l, i) {
        var size = 60;
        do { ctx.font = '700 ' + size + 'px "Segoe UI", Arial, sans-serif'; size -= 2; } while (ctx.measureText(l).width > R * 1.6 && size > 30);
        ctx.fillText(l, C, C + 20 + i * 64 - (lines.length - 1) * 10);
      });
      var H = helpers(ctx, p, R);
      H.sphere(C - 60, C + 200, 30, 1);
      H.sphere(C + 60, C + 200, 30, -1);
      return cv;
    }

    function tex(cv, color) {
      var t = new THREE.CanvasTexture(cv);
      if (color) t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = renderer.capabilities.getMaxAnisotropy();
      return t;
    }

    var medal = new THREE.Group(), DEPTH = 0.16;
    var goldMat = new THREE.MeshStandardMaterial({ color: 0xf0b520, metalness: 1, roughness: 0.28 });
    function faceMat(draw) {
      return new THREE.MeshStandardMaterial({
        map: tex(draw(GOLD), true), metalnessMap: tex(draw(MR), false), roughnessMap: tex(draw(MR), false),
        metalness: 1, roughness: 1, bumpMap: tex(draw(GOLD), false), bumpScale: 1.2,
      });
    }
    var front = new THREE.Mesh(new THREE.CircleGeometry(0.97, 128), faceMat(drawFront));
    front.position.z = DEPTH / 2; medal.add(front);
    var back = new THREE.Mesh(new THREE.CircleGeometry(0.97, 128), faceMat(drawBack));
    back.rotation.y = Math.PI; back.position.z = -DEPTH / 2; medal.add(back);
    var edge = new THREE.Mesh(new THREE.CylinderGeometry(1.04, 1.04, DEPTH, 128, 1, true), goldMat);
    edge.rotation.x = Math.PI / 2; medal.add(edge);
    [DEPTH / 2, -DEPTH / 2].forEach(function (z) {
      var rim = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.055, 24, 160), goldMat);
      rim.position.z = z; medal.add(rim);
    });
    scene.add(medal);

    // orbiting particles
    var orbitGroup = new THREE.Group(); scene.add(orbitGroup);
    var kinds = { electron: [0x1f74d6, 0x0d4fa8, 0x4da3ff], proton: [0xdc143c, 0x8a0c26, 0xff6b88] };
    var ringMat = new THREE.MeshBasicMaterial({ color: 0x002147, transparent: true, opacity: 0.22 });
    var orbits = [
      { tilt: new THREE.Euler(1.25, 0.0, 0.35), speed: 1.1, phase: 0 },
      { tilt: new THREE.Euler(1.25, 0.0, -0.75), speed: -0.85, phase: 2.1 },
      { tilt: new THREE.Euler(0.35, 0.0, 1.6), speed: 0.7, phase: 4.2 },
    ].map(function (o, i) {
      var kind = cfg.particles === 'mixed' ? (i === 1 ? 'proton' : 'electron') : (cfg.particles || 'electron');
      var col = kinds[kind];
      var g = new THREE.Group(); g.rotation.copy(o.tilt);
      g.add(new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.006, 6, 200), ringMat));
      var e = new THREE.Mesh(new THREE.SphereGeometry(0.06, 24, 16),
        new THREE.MeshStandardMaterial({ color: col[0], emissive: col[1], emissiveIntensity: 0.6, roughness: 0.25, metalness: 0.2 }));
      g.add(e);
      e.add(new THREE.PointLight(col[2], 0.6, 1.4));
      orbitGroup.add(g);
      o.mesh = e; return o;
    });

    // ?still (in the page URL) holds the medal face-on with no spin, e.g. for thumbnails and review
    var still = /[?&]still\b/.test(location.search);
    var rotY = still ? 0 : -0.5, rotX = 0, velY = 0, dragging = false, lastX = 0, lastY = 0, idle = 0;
    canvas.addEventListener('pointerdown', function (e) { dragging = true; lastX = e.clientX; lastY = e.clientY; velY = 0; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var dx = e.clientX - lastX, dy = e.clientY - lastY;
      lastX = e.clientX; lastY = e.clientY;
      rotY += dx * 0.012; velY = dx * 0.012 * 60;
      rotX = Math.max(-0.6, Math.min(0.6, rotX + dy * 0.008));
    });
    function release() { dragging = false; idle = 0; }
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);

    function resize() {
      var w = canvas.clientWidth || window.innerWidth, h = canvas.clientHeight || window.innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.position.z = w < h ? 5.6 * (h / w) * 0.9 : 5.6; // keep the whole badge in narrow frames
      camera.updateProjectionMatrix();
    }
    window.addEventListener('resize', resize);
    resize();

    var clock = new THREE.Clock(), t = 0, intro = 0;
    function frame() {
      var dt = Math.min(clock.getDelta(), 0.05);
      t += dt; intro = still ? 1 : Math.min(1, intro + dt / 1.2);
      if (still && !dragging) { rotY *= Math.pow(0.02, dt); t = 0; }
      else if (!dragging) {
        idle += dt;
        velY *= Math.pow(0.04, dt);
        rotY += (velY + (idle > 1.5 ? 0.55 : 0)) * dt;
        rotX += (0 - rotX) * Math.min(1, dt * 2);
      }
      var ease = 1 - Math.pow(1 - intro, 3);
      medal.scale.setScalar(0.6 + 0.4 * ease);
      medal.rotation.set(rotX + Math.sin(t * 0.9) * 0.05, rotY + (1 - ease) * 2.5, Math.sin(t * 0.7) * 0.03);
      medal.position.y = Math.sin(t * 1.3) * 0.04;
      orbits.forEach(function (o) {
        var a = o.phase + t * o.speed;
        o.mesh.position.set(Math.cos(a) * 1.36, Math.sin(a) * 1.36, 0);
      });
      orbitGroup.rotation.y = t * 0.15;
      renderer.render(scene, camera);
      requestAnimationFrame(frame);
    }
    frame();
  };
})();
