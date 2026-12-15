(function () {
  'use strict';
  var angle = document.getElementById('angle'), trialAngle = document.getElementById('trialAngle');
  var trialReflection = document.getElementById('trialReflection'), trials = [];
  var views = {}, defaultView = { yaw: -0.48, pitch: 0.27, zoom: 1 };
  function fmt(v) { return Number(v).toFixed(0); }
  function set(id, value) { document.getElementById(id).textContent = value; }
  function initFallback(canvas) {
    var ctx = canvas.getContext('2d'), values = { i: 40, r: 40 }, zoom = 1, yaw = 0, pitch = 0, drag = null;
    var notice = document.createElement('p'); notice.className = 'caption';
    notice.textContent = 'WebGL is unavailable; showing a 2D ray diagram.'; canvas.parentNode.appendChild(notice);
    function draw() {
      var rect = canvas.parentNode.getBoundingClientRect(), w = Math.max(1, rect.width), h = Math.max(1, rect.height);
      var dpr = Math.min(window.devicePixelRatio || 1, 2); canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h); ctx.fillStyle = '#f3f6fa'; ctx.fillRect(0, 0, w, h);
      ctx.save(); ctx.translate(w / 2, h / 2); ctx.rotate(yaw); ctx.scale(Math.max(.35, Math.cos(pitch)), Math.max(.35, Math.cos(pitch))); ctx.translate(-w / 2, -h / 2);
      var scale = Math.min(w * .34, h * .32) * zoom, x = w / 2, y = h * .53;
      ctx.fillStyle = '#1f74d6'; ctx.fillRect(x - 7, y - scale * 1.75, 14, scale * 3.5);
      ctx.strokeStyle = '#1f74d6'; ctx.lineWidth = 2; ctx.setLineDash([7, 6]); ctx.beginPath(); ctx.moveTo(x, y - scale * 1.9); ctx.lineTo(x, y + scale * 1.9); ctx.stroke(); ctx.setLineDash([]);
      function ray(deg, incoming, color) {
        var a = deg * Math.PI / 180, direction = incoming ? -1 : 1;
        var sx = x + direction * Math.sin(a) * scale * 1.55, sy = y + Math.cos(a) * scale * 1.55;
        ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(incoming ? sx : x, incoming ? sy : y); ctx.lineTo(incoming ? x : sx, incoming ? y : sy); ctx.stroke();
        var ex = incoming ? x : sx, ey = incoming ? y : sy, vx = incoming ? (x - sx) : (sx - x), vy = incoming ? (y - sy) : (sy - y), len = Math.hypot(vx, vy) || 1; vx /= len; vy /= len;
        ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(ex - vx * 15 - vy * 7, ey - vy * 15 + vx * 7); ctx.lineTo(ex - vx * 15 + vy * 7, ey - vy * 15 - vx * 7); ctx.closePath(); ctx.fill();
      }
      ray(values.i, true, '#dc143c'); ray(values.r, false, '#13875b');
      ctx.fillStyle = '#002147'; ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill();
      ctx.font = '700 14px system-ui'; ctx.textAlign = 'center'; ctx.fillStyle = '#1f74d6'; ctx.fillText('NORMAL', x + 55, y - scale * 1.55); ctx.fillText('PLANE MIRROR', x + 65, y + scale * 1.9);
      ctx.fillStyle = '#b10e30'; ctx.fillText('INCIDENT RAY', x - scale * .95, y - scale * 1.05); ctx.fillStyle = '#087344'; ctx.fillText('REFLECTED RAY', x + scale * .95, y - scale * 1.05);
      ctx.fillStyle = '#946300'; ctx.font = 'bold 16px system-ui'; ctx.fillText('i = ' + fmt(values.i) + String.fromCharCode(176), x - scale * .42, y - scale * .48); ctx.fillText('r = ' + fmt(values.r) + String.fromCharCode(176), x + scale * .42, y - scale * .48);
      ctx.restore();
    }
    canvas.addEventListener('pointerdown', function (event) { if (event.target.closest('[data-view]')) return; drag = { id: event.pointerId, x: event.clientX, y: event.clientY }; canvas.setPointerCapture(event.pointerId); });
    canvas.addEventListener('pointermove', function (event) { if (!drag || drag.id !== event.pointerId) return; yaw += (event.clientX - drag.x) * .008; pitch = Math.max(-1.1, Math.min(1.1, pitch + (event.clientY - drag.y) * .008)); drag.x = event.clientX; drag.y = event.clientY; draw(); });
    canvas.addEventListener('pointerup', function () { drag = null; });
    canvas.addEventListener('pointercancel', function () { drag = null; });
    canvas.addEventListener('wheel', function (event) { event.preventDefault(); zoom = Math.max(.7, Math.min(1.5, zoom + (event.deltaY < 0 ? .08 : -.08))); draw(); }, { passive: false });
    canvas.parentNode.querySelectorAll('[data-view]').forEach(function (button) { button.addEventListener('click', function () { if (button.dataset.view === 'reset') { zoom = 1; yaw = 0; pitch = 0; } else zoom = Math.max(.7, Math.min(1.5, zoom + (button.dataset.view === 'in' ? .1 : -.1))); draw(); }); });
    window.addEventListener('resize', draw); var observer = new ResizeObserver(draw); observer.observe(canvas.parentNode);
    draw(); return { update: function (i, r) { values.i = i; values.r = r; draw(); }, render: draw };
  }
  function init(id) {
    var canvas = document.getElementById(id), renderer, message;
    try { renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true }); }
    catch (e) { return initFallback(canvas); }
    var scene = new THREE.Scene(); scene.background = new THREE.Color(0xf3f6fa);
    var camera = new THREE.PerspectiveCamera(38, 1, .1, 100);
    var root = new THREE.Group(); scene.add(root);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x8394a8, 2));
    var light = new THREE.DirectionalLight(0xffffff, 2); light.position.set(-4, 6, 8); scene.add(light);
    function mat(color, extra) { return new THREE.MeshStandardMaterial(Object.assign({ color: color, roughness: .55 }, extra || {})); }
    var mirror = new THREE.Mesh(new THREE.BoxGeometry(.13, 3.3, 1.8), mat(0x1f74d6, { metalness: .48, roughness: .22 })); root.add(mirror);
    var rayMaterial1 = new THREE.MeshStandardMaterial({ color: 0xdc143c, emissive: 0x701020, roughness: .3 });
    var rayMaterial2 = new THREE.MeshStandardMaterial({ color: 0x13875b, emissive: 0x07442d, roughness: .3 });
    var normal = new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, .14), 1.65, 0x1f74d6, .16, .09); root.add(normal);
    var rays = [];
    var rayGeometry = new THREE.CylinderGeometry(.025, .025, 1, 12);
    var point = new THREE.Mesh(new THREE.SphereGeometry(.065, 20, 12), mat(0x002147)); root.add(point);
    function label(text, color) {
      var c = document.createElement('canvas'); c.width = 512; c.height = 96;
      var x = c.getContext('2d'); x.font = 'bold 38px system-ui'; x.fillStyle = color; x.textAlign = 'center'; x.fillText(text, 256, 58);
      var sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true })); sprite.scale.set(1.65, .32, 1); root.add(sprite); return sprite;
    }
    var normalLabel = label('NORMAL', '#1f74d6'), mirrorLabel = label('PLANE MIRROR', '#1f74d6');
    var rayLabels = [label('INCIDENT RAY', '#b10e30'), label('REFLECTED RAY', '#087344')];
    var angleLabels = [label('i = 40\u00b0', '#946300'), label('r = 40\u00b0', '#946300')];
    function setRay(index, start, end, material) {
      if (!rays[index]) {
        var shaft = new THREE.Mesh(rayGeometry, material);
        var tip = new THREE.Mesh(new THREE.ConeGeometry(.1, .22, 16), material);
        rays[index] = new THREE.Group(); rays[index].add(shaft); rays[index].add(tip); root.add(rays[index]);
      }
      var shaft = rays[index].children[0], tip = rays[index].children[1];
      var direction = new THREE.Vector3().subVectors(end, start); var len = direction.length(); direction.normalize();
      shaft.position.copy(start).add(end).multiplyScalar(.5);
      shaft.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction);
      shaft.scale.y = Math.max(.01, len - .2);
      tip.position.copy(end); tip.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction);
    }
    function update(i, r, explore) {
      var a = i * Math.PI / 180, b = r * Math.PI / 180;
      var hit = new THREE.Vector3(-.095, 0, 0);
      point.position.copy(hit);
      setRay(0, new THREE.Vector3(hit.x - 2 * Math.sin(a), 2 * Math.cos(a), hit.z), hit, rayMaterial1);
      setRay(1, hit, new THREE.Vector3(hit.x + 2 * Math.sin(b), 2 * Math.cos(b), hit.z), rayMaterial2);
      normalLabel.position.set(.3, 1.75, .18); mirrorLabel.position.set(.42, -1.9, .4);
      rayLabels[0].position.set(-1.05 * Math.sin(a) - .35, 1.18 * Math.cos(a) + .18, .35);
      rayLabels[1].position.set(1.05 * Math.sin(b) + .35, 1.18 * Math.cos(b) + .18, .35);
      angleLabels[0].position.set(-.3 - .4 * Math.sin(a / 2), .27 + .48 * Math.cos(a / 2), .35);
      angleLabels[1].position.set(.3 + .4 * Math.sin(b / 2), .27 + .48 * Math.cos(b / 2), .35);
      angleLabels.forEach(function (sprite, idx) {
        var value = idx ? r : i, c = sprite.material.map.image, ctx = c.getContext('2d');
        ctx.clearRect(0, 0, c.width, c.height);
        ctx.font = 'bold 38px system-ui'; ctx.fillStyle = '#946300'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText((idx ? 'r = ' : 'i = ') + fmt(value) + String.fromCharCode(176), c.width / 2, c.height / 2);
        sprite.material.map.needsUpdate = true;
      });
      
      render();
    }
    function render() {
      var rect = canvas.parentNode.getBoundingClientRect(), w = Math.max(1, rect.width), h = Math.max(1, rect.height);
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
      camera.position.set(8.5 * Math.sin(state.yaw) * Math.cos(state.pitch), 8.5 * Math.sin(state.pitch), 8.5 * Math.cos(state.yaw) * Math.cos(state.pitch)); camera.position.multiplyScalar(1 / state.zoom); camera.lookAt(0, 0, 0); renderer.render(scene, camera);
    }
    var state = { yaw: defaultView.yaw, pitch: defaultView.pitch, zoom: defaultView.zoom }, down = null;
    canvas.addEventListener('pointerdown', function (e) { down = { x: e.clientX, y: e.clientY, id: e.pointerId }; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', function (e) { if (!down || e.pointerId !== down.id) return; state.yaw -= (e.clientX - down.x) * .008; state.pitch = Math.max(-1.15, Math.min(1.15, state.pitch + (e.clientY - down.y) * .008)); down.x = e.clientX; down.y = e.clientY; render(); });
    canvas.addEventListener('pointerup', function () { down = null; });
    canvas.addEventListener('wheel', function (e) { e.preventDefault(); state.zoom = Math.max(.65, Math.min(1.8, state.zoom + (e.deltaY > 0 ? -.08 : .08))); render(); }, { passive: false });
    canvas.parentNode.querySelectorAll('[data-view]').forEach(function (button) { button.addEventListener('click', function () { var action = button.dataset.view; if (action === 'reset') { state.yaw = defaultView.yaw; state.pitch = defaultView.pitch; state.zoom = defaultView.zoom; } else state.zoom = Math.max(.65, Math.min(1.8, state.zoom + (action === 'in' ? -.12 : .12))); render(); }); });
    window.addEventListener('resize', render); var observer = new ResizeObserver(render); observer.observe(canvas.parentNode);
    var view = { update: update, render: render }; views[id] = view; return view;
  }
  var explore = init('model'), investigate = init('investigation');
  function update() {
    var i = Number(angle.value), r = i, ti = Number(trialAngle.value), tr = Number(trialReflection.value);
    set('angleOut', fmt(i) + '\u00b0'); set('incidence', fmt(i) + '\u00b0'); set('reflection', fmt(r) + '\u00b0'); set('separation', fmt(180 - 2 * i) + '\u00b0');
    set('direction', i === 0 ? 'Along the normal' : 'Symmetric about normal');
    set('insight', i === 0 ? 'At normal incidence the ray returns along the same path. Angles are measured from the normal.' : 'The reflected ray leaves on the opposite side of the normal at the same angle. Here i = r = ' + fmt(i) + '\u00b0, and the smaller angle between the rays is ' + fmt(180 - 2 * i) + '\u00b0.');
    set('caption', 'Ideal plane-mirror model \u00b7 calculated angles \u00b7 i = ' + fmt(i) + '\u00b0 \u00b7 r = ' + fmt(r) + '\u00b0');
    set('trialOut', fmt(ti) + '\u00b0'); set('reflectionOut', fmt(tr) + '\u00b0');
    set('investigationCaption', 'Selected angle settings \u00b7 i = ' + fmt(ti) + '\u00b0 \u00b7 r = ' + fmt(tr) + '\u00b0 \u00b7 ' + (ti === tr ? 'equal' : 'differ by ' + fmt(Math.abs(ti - tr)) + '\u00b0'));
    if (explore) explore.update(i, r, true); if (investigate) investigate.update(ti, tr, false);
  }
  function renderTrials() {
    var body = document.getElementById('trials'); body.textContent = '';
    if (!trials.length) { var row = body.insertRow(), cell = row.insertCell(); cell.colSpan = 4; cell.textContent = 'No readings yet'; return; }
    trials.forEach(function (t, n) { var row = body.insertRow(); [String(n + 1), fmt(t.i), fmt(t.r), fmt(t.i - t.r)].forEach(function (v) { row.insertCell().textContent = v; }); });
  }
  angle.addEventListener('input', update); trialAngle.addEventListener('input', update); trialReflection.addEventListener('input', update);
  document.getElementById('record').addEventListener('click', function () { var i = Number(trialAngle.value), r = Number(trialReflection.value); trials.push({ i: i, r: r }); renderTrials(); set('feedback', i === r ? 'Trial recorded. The selected angles are equal.' : 'Trial recorded. The selected angles differ by ' + fmt(Math.abs(i - r)) + '\u00b0; the law predicts equal angles.'); });
  document.getElementById('clear').addEventListener('click', function () { trials = []; renderTrials(); set('feedback', 'Readings cleared. Set both angles and record a new trial.'); });
  document.querySelectorAll('[data-page]').forEach(function (button) { button.addEventListener('click', function () { document.querySelectorAll('[data-page]').forEach(function (tab) { tab.setAttribute('aria-selected', String(tab === button)); }); document.querySelectorAll('.lab').forEach(function (page) { page.hidden = page.id !== button.dataset.page; }); requestAnimationFrame(function () { if (button.dataset.page === 'explore' && explore) explore.render(); if (button.dataset.page === 'investigate' && investigate) investigate.render(); }); }); });
  update();
}());
