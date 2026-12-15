/* Shared 3D viewer for class 8 labs: docks into the active tab's .visual, drag to rotate, zoom buttons,
   labels with leader lines, an info box and a title. Usage:
   Viewer3D({ scene: fn(THREE, root), frame: fn(t) -> { title, size, labels:[{text, obj, off, side, info}] } }) */
(function () {
  'use strict';
  window.Viewer3D = function (opt) {
    if (!window.THREE) return null;
    var T = THREE, $ = function (id) { return document.getElementById(id); };
    var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var host = document.createElement('div'); host.id = 'rp3';
    host.innerHTML = '<canvas id="c3" aria-label="' + (opt.aria || '3D model') + '. Drag to rotate."></canvas><svg id="r3svg" aria-hidden="true"></svg><div id="r3labs"></div>' +
      '<div id="r3vt"><button class="btn" id="r3zi" aria-label="Zoom in">+</button><button class="btn" id="r3zo" aria-label="Zoom out">−</button></div><div id="r3title"></div>' +
      '<div id="r3info">' + (opt.hint || 'Tap a label to learn more. Drag to rotate.') + '</div>';
    var cv = host.querySelector('canvas'), R;
    try { R = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); } catch (e) { console.warn('3D unavailable', e); return null; }
    R.localClippingEnabled = true;
    R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    function dock() { var p = $('investigate') && !$('investigate').hidden ? 'investigate' : 'explore', vis = $(p).querySelector('.visual'); if (host.parentNode !== vis) vis.appendChild(host); }
    dock(); document.querySelectorAll('[data-page]').forEach(function (b) { b.addEventListener('click', function () { setTimeout(dock, 0); }); });
    var sc = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, 0.01, 100);
    sc.add(new T.HemisphereLight(0xffffff, 0x5a6a88, 1.0));
    var l1 = new T.DirectionalLight(0xffffff, 1.0); l1.position.set(2, 3, 4); sc.add(l1);
    var l2 = new T.DirectionalLight(0xbcd4ff, 0.5); l2.position.set(-3, 1, -2); sc.add(l2);
    var root = new T.Group(); sc.add(root);
    opt.scene(T, root);
    var rotY = 0, rotX = 0.15, user = false, drag = null, zoom = 1;
    cv.addEventListener('pointerdown', function (e) { drag = [e.clientX, e.clientY]; user = true; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', function (e) { if (!drag) return; rotY += (e.clientX - drag[0]) * 0.01; rotX = Math.max(-0.8, Math.min(0.9, rotX + (e.clientY - drag[1]) * 0.006)); drag = [e.clientX, e.clientY]; });
    ['pointerup', 'pointercancel'].forEach(function (n) { cv.addEventListener(n, function () { drag = null; }); });
    cv.addEventListener('wheel', function (e) { e.preventDefault(); zoom = Math.max(0.45, Math.min(2.5, zoom * (1 + e.deltaY * 0.001))); }, { passive: false });
    host.querySelector('#r3zi').onclick = function () { zoom = Math.max(0.45, zoom * 0.82); };
    host.querySelector('#r3zo').onclick = function () { zoom = Math.min(2.5, zoom * 1.22); };
    var labsEl = host.querySelector('#r3labs'), info = host.querySelector('#r3info'), DEF = info.innerHTML, selText = null, svg = host.querySelector('#r3svg'), ttl = host.querySelector('#r3title'), cur = [];
    labsEl.addEventListener('click', function (e) {
      var b = e.target.closest('[data-i]'); if (!b) return; var L = cur[+b.dataset.i];
      selText = selText === L.text ? null : L.text; info.innerHTML = selText ? (L.info || '<b>' + L.text + '</b>') : DEF;
    });
    var api = { reset: function () { selText = null; info.innerHTML = DEF; }, setHint: function (h) { DEF = h; if (!selText) info.innerHTML = h; }, user: function () { return user; } };
    var _v = new T.Vector3();
    function loop(ts) {
      requestAnimationFrame(loop);
      if (!host.offsetParent) return;
      var w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
      if (cv._w !== w || cv._h !== h) { R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); cv._w = w; cv._h = h; }
      var t = RM ? 0 : ts / 1000, F = opt.frame(t) || {};
      if (!user && !RM) rotY = Math.sin(t * 0.22) * 0.5;
      root.rotation.set(rotX, rotY, 0);
      var size = F.size || 2, fh = cam.fov * Math.PI / 360, use = Math.max(0.45, (w - 330) / w);
      var dist = Math.max((size / use / 2) / (Math.tan(fh) * cam.aspect), (size * 1.05 / 2) / Math.tan(fh)) * zoom;
      cam.position.set(0, 0, dist); cam.lookAt(0, 0, 0);
      R.render(sc, cam);
      ttl.textContent = F.title || '';
      var labels = F.labels || [];
      if (labels.map(function (l) { return l.text; }).join('|') !== cur.map(function (l) { return l.text; }).join('|')) {
        labsEl.innerHTML = labels.map(function (l, i) { return '<button class="lb" data-i="' + i + '"></button>'; }).join('');
        labels.forEach(function (l, i) { labsEl.children[i].textContent = l.text; });
        if (selText && !labels.some(function (l) { return l.text === selText; })) api.reset();
      }
      cur = labels; root.updateMatrixWorld();
      var Ls = [], Rs = [], lines = '';
      labels.forEach(function (l, i) {
        var el = labsEl.children[i]; el.classList.toggle('on', l.text === selText);
        l.obj.getWorldPosition(_v); if (l.off) _v.add(l.off);
        var p = _v.project(cam), x = (p.x + 1) / 2 * w;
        (l.side === 'L' || (!l.side && x < w * 0.42 + (w - 330) * 0) ? Ls : Rs).push({ el: el, x: x, y: (1 - p.y) / 2 * h });
      });
      [[Ls, 1], [Rs, 0]].forEach(function (pr) {
        var arr = pr[0].sort(function (a, b) { return a.y - b.y; }), y = 52;
        arr.forEach(function (q) { q.ty = Math.max(q.y, y); y = q.ty + 30; });
        var over = y - (h - 72); if (over > 0) arr.forEach(function (q) { q.ty = Math.max(52, q.ty - over); });
        arr.forEach(function (q) {
          var ew = q.el.offsetWidth, left = pr[1]; q.el.style.top = (q.ty - 12) + 'px';
          q.el.style.left = left ? '10px' : 'auto'; q.el.style.right = left ? 'auto' : '10px';
          var x0 = left ? 10 + ew : w - 10 - ew;
          lines += '<line x1="' + x0 + '" y1="' + q.ty + '" x2="' + q.x + '" y2="' + q.y + '" stroke="#c7d3e3" stroke-width="1.1" opacity=".85"/><circle cx="' + q.x + '" cy="' + q.y + '" r="3.2" fill="#ffd957" stroke="#002147" stroke-width="1"/>';
        });
      });
      svg.innerHTML = lines;
    }
    requestAnimationFrame(loop);
    return api;
  };
})();
