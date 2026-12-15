(function () {
  'use strict';

  var root = document.getElementById('lab-config');
  var errorBox = document.getElementById('error');
  var config;
  try {
    config = JSON.parse(root.textContent);
  } catch (error) {
    errorBox.hidden = false;
    errorBox.textContent = 'This simulation could not load its topic settings.';
    return;
  }

  var byId = function (id) { return document.getElementById(id); };
  byId('page-title').textContent = config.title;
  byId('page-eyebrow').textContent = 'Class 9 · Physics · Chapter ' + config.chapterNo + ' · ' + config.chapter;
  byId('intro').textContent = config.goal;
  byId('hint').textContent = config.hint;
  byId('canvas').setAttribute('aria-label', config.title + ' interactive simulation');
  byId('activities').replaceChildren();
  config.activities.forEach(function (item) {
    var li = document.createElement('li');
    li.textContent = item;
    byId('activities').appendChild(li);
  });

  var controls = {};
  var controlsHost = byId('controls');
  config.controls.forEach(function (control, index) {
    var wrap = document.createElement('div');
    wrap.className = 'control';
    if (control.type === 'select') {
      var label = document.createElement('label');
      label.htmlFor = 'control-' + index;
      label.textContent = control.label;
      var select = document.createElement('select');
      select.id = 'control-' + index;
      control.options.forEach(function (option) {
        var item = document.createElement('option');
        item.value = option.value;
        item.textContent = option.label;
        select.appendChild(item);
      });
      select.value = String(control.value);
      wrap.appendChild(label);
      wrap.appendChild(select);
      controls[control.key] = select;
      select.addEventListener('change', update);
    } else {
      var head = document.createElement('div');
      head.className = 'control-head';
      var label = document.createElement('label');
      label.htmlFor = 'control-' + index;
      label.textContent = control.label;
      var output = document.createElement('output');
      output.id = 'output-' + index;
      output.htmlFor = 'control-' + index;
      head.appendChild(label);
      head.appendChild(output);
      var input = document.createElement('input');
      input.type = 'range';
      input.id = 'control-' + index;
      input.min = control.min;
      input.max = control.max;
      input.step = control.step;
      input.value = control.value;
      wrap.appendChild(head);
      wrap.appendChild(input);
      controls[control.key] = input;
      input.addEventListener('input', update);
      input.dataset.output = output.id;
      input.dataset.unit = control.unit || '';
      input.dataset.decimals = control.decimals == null ? '1' : String(control.decimals);
    }
    controlsHost.appendChild(wrap);
  });

  var metricHost = byId('readout');
  var metricValues = [];
  config.metrics.forEach(function (label, index) {
    var item = document.createElement('div');
    item.className = 'metric';
    var name = document.createElement('span');
    name.textContent = label;
    var value = document.createElement('b');
    value.id = 'metric-' + index;
    value.textContent = '—';
    item.appendChild(name);
    item.appendChild(value);
    metricHost.appendChild(item);
    metricValues.push(value);
  });

  var canvas = byId('canvas');
  var ctx = canvas.getContext('2d');
  var time = 0;
  var running = false;
  var animation = 0;
  var resizeObserver;

  function values() {
    var out = {};
    Object.keys(controls).forEach(function (key) {
      var el = controls[key];
      out[key] = el.tagName === 'SELECT' ? el.value : Number(el.value);
    });
    return out;
  }
  function fmt(value, digits) {
    if (!Number.isFinite(value)) return '—';
    return Number(value).toLocaleString('en', { maximumFractionDigits: digits == null ? 2 : digits });
  }
  function resultFor(v) {
    var r, n;
    switch (config.variant) {
      case 'frame':
        r = v.position - v.observer;
        return { vals: [fmt(v.position, 0) + ' m', fmt(v.observer, 0) + ' m', fmt(r, 0) + ' m', r === 0 ? 'same position' : r > 0 ? 'ahead' : 'behind'], note: 'Position depends on the chosen reference point. Change the observer position while the object stays fixed.' };
      case 'journey':
        r = v.outbound + v.return;
        n = v.outbound - v.return;
        return { vals: [fmt(r, 0) + ' m', fmt(n, 0) + ' m', n === 0 ? '0 m' : (n > 0 ? '+' : '−') + fmt(Math.abs(n), 0) + ' m', 'start → finish'], note: 'Distance adds every part of the route. Displacement depends only on the start and finish positions.' };
      case 'speed':
        r = v.distance / v.time * v.direction;
        return { vals: [fmt(v.distance, 1) + ' m', fmt(v.time, 1) + ' s', fmt(Math.abs(r), 2) + ' m/s', (r < 0 ? '−' : '+') + fmt(r, 2) + ' m/s'], note: 'Speed is distance per time. Velocity also includes direction, shown by its sign.' };
      case 'acceleration':
        r = (v.finalVelocity - v.initialVelocity) / v.time;
        return { vals: [fmt(v.initialVelocity, 1) + ' m/s', fmt(v.finalVelocity, 1) + ' m/s', fmt(v.time, 1) + ' s', fmt(r, 2) + ' m/s²'], note: 'Acceleration is the change in velocity divided by elapsed time. A negative result means the velocity changes in the negative direction.' };
      case 'graphs':
        r = v.velocity * v.time;
        return { vals: [fmt(v.time, 1) + ' s', fmt(v.velocity, 1) + ' m/s', fmt(r, 2) + ' m', 'constant'], note: 'For steady motion, the distance–time graph is a straight line. The gradient gives speed; the area under a velocity–time graph gives displacement.' };
      case 'circular':
        r = v.speed * v.speed / v.radius;
        n = v.speed === 0 ? Infinity : 2 * Math.PI * v.radius / v.speed;
        return { vals: [fmt(v.speed, 1) + ' m/s', fmt(v.radius, 1) + ' m', fmt(r, 2) + ' m/s²', fmt(n, 2) + (Number.isFinite(n) ? ' s' : '')], note: 'Even at steady speed, the velocity changes because its direction changes. The inward acceleration grows with speed and decreases with radius.' };
      case 'push':
        r = v.force * v.direction;
        n = r / v.mass;
        return { vals: [fmt(Math.abs(r), 1) + ' N', fmt(v.mass, 1) + ' kg', fmt(n, 2) + ' m/s²', v.direction > 0 ? 'push →' : 'pull ←'], note: 'A force is a push or pull. Its direction determines the direction of the acceleration.' };
      case 'effects':
        n = v.force / v.mass;
        return { vals: [v.effect, fmt(v.force, 1) + ' N', fmt(v.mass, 1) + ' kg', fmt(n, 2) + ' m/s²'], note: v.effect === 'shape' ? 'A force can change an object’s shape. The illustration compresses more as the applied force increases.' : v.effect === 'direction' ? 'A sideways force changes the direction of motion. A larger force gives a larger acceleration.' : 'A force can change speed. With the same mass, a larger force gives a larger acceleration.' };
      case 'balanced':
        r = v.left - v.right;
        n = r / v.mass;
        return { vals: [fmt(v.left, 1) + ' N', fmt(v.right, 1) + ' N', fmt(r, 2) + ' N', fmt(n, 2) + ' m/s²'], note: r === 0 ? 'The forces are balanced: the net force is zero, so there is no acceleration.' : 'The forces are unbalanced. The object accelerates in the direction of the larger force.' };
      case 'newton':
        r = v.force / v.mass;
        return { vals: [fmt(v.force, 1) + ' N', fmt(v.mass, 1) + ' kg', fmt(r, 2) + ' m/s²', 'F = ma'], note: 'For a fixed mass, acceleration is proportional to net force. For a fixed force, a larger mass has a smaller acceleration.' };
      case 'work':
        r = v.force * v.distance;
        return { vals: [fmt(v.force, 1) + ' N', fmt(v.distance, 1) + ' m', fmt(r, 2) + ' J', 'along the force'], note: 'Work is done when a force produces displacement in its direction. Double either force or displacement to double the work.' };
      case 'energy':
        r = v.mass * 9.8 * v.height;
        n = r * v.position / 100;
        return { vals: [fmt(r, 2) + ' J', fmt(n, 2) + ' J', fmt(r - n, 2) + ' J', fmt(v.position, 0) + '% height'], note: 'As the object descends, gravitational potential energy decreases while kinetic energy increases. In this ideal model their sum stays constant.' };
      case 'power':
        r = v.work / v.time;
        return { vals: [fmt(v.work, 1) + ' J', fmt(v.time, 1) + ' s', fmt(r, 2) + ' W', fmt(v.work / 1000, 3) + ' kJ'], note: 'Power is work done per unit time. Doing the same work in less time means greater power.' };
      case 'machine':
        r = v.effortArm / v.loadArm;
        n = v.effort * r;
        return { vals: [fmt(v.effort, 1) + ' N', fmt(n, 2) + ' N', fmt(r, 2), 'ideal lever'], note: 'For an ideal lever, a longer effort arm gives greater mechanical advantage. The lever balances when effort × effort arm equals load × load arm.' };
      case 'advantage':
        r = v.load / v.effort;
        return { vals: [fmt(v.load, 1) + ' N', fmt(v.effort, 1) + ' N', fmt(r, 2), 'load / effort'], note: 'Mechanical advantage compares the load force with the effort force. It has no unit.' };
      case 'application':
        r = v.length / v.height;
        n = v.load / r;
        return { vals: [fmt(v.load, 1) + ' N', fmt(r, 2), fmt(n, 2) + ' N', fmt(v.length, 1) + ' m'], note: 'In an ideal inclined plane, a longer ramp reduces the effort needed for the same load and height. The distance moved increases accordingly.' };
      case 'vibration':
        r = 1 / v.frequency;
        return { vals: [fmt(v.frequency, 1) + ' Hz', fmt(v.amplitude, 2) + ' cm', fmt(r, 3) + ' s', 'vibrating source'], note: 'A vibrating source produces sound. Frequency sets how many oscillations happen each second; amplitude measures the maximum displacement.' };
      case 'medium':
        r = Number(v.medium);
        n = r / v.frequency;
        return { vals: [config.mediumLabels[v.medium], fmt(r, 0) + ' m/s', fmt(v.frequency, 0) + ' Hz', fmt(n, 2) + ' m'], note: 'Sound needs particles in a medium to travel. Its speed depends on the medium; for the same frequency, a different speed gives a different wavelength.' };
      case 'wave':
        r = v.frequency * v.wavelength;
        return { vals: [fmt(v.frequency, 0) + ' Hz', fmt(v.amplitude, 1) + ' cm', fmt(v.wavelength, 2) + ' m', fmt(r, 2) + ' m/s'], note: 'Frequency, wavelength and wave speed are linked by v = fλ. Keep the units consistent when comparing waves.' };
      case 'relation':
        r = v.frequency * v.wavelength;
        n = Number(v.medium);
        return { vals: [fmt(v.frequency, 0) + ' Hz', fmt(v.wavelength, 2) + ' m', fmt(r, 2) + ' m/s', config.mediumLabels[v.medium]], note: 'Multiply frequency by wavelength to calculate wave speed. Changing medium changes speed and wavelength while the source frequency remains the same.' };
      case 'echo':
        r = 2 * v.distance / 343;
        return { vals: [fmt(v.distance, 1) + ' m', fmt(2 * v.distance, 1) + ' m', fmt(r, 3) + ' s', v.room === 'open' ? 'Open space' : 'Reflective room'], note: v.room === 'open' ? 'An echo returns after sound travels to a surface and back. Distance is half the total travel distance.' : 'An echo returns after sound travels to a surface and back. Repeated reflections in a room can persist as reverberation.' };
      case 'hearing':
        var hearing = v.frequency < 20 ? 'infrasonic' : v.frequency <= 20000 ? 'audible range' : 'ultrasonic';
        r = v.frequency ? 1 / v.frequency : Infinity;
        return { vals: [fmt(v.frequency, 0) + ' Hz', hearing, fmt(r, 4) + (Number.isFinite(r) ? ' s' : ''), fmt(v.amplitude, 1) + ' cm'], note: 'The typical human hearing range is about 20 Hz to 20 kHz. The control demonstrates frequency categories, not an individual hearing test.' };
      default:
        return { vals: ['—', '—', '—', '—'], note: config.goal };
    }
  }

  function sizeCanvas() {
    var rect = canvas.getBoundingClientRect();
    var ratio = Math.min(window.devicePixelRatio || 1, 2);
    var width = Math.max(1, Math.round(rect.width * ratio));
    var height = Math.max(1, Math.round(rect.height * ratio));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    return { w: rect.width, h: rect.height };
  }
  function text(textValue, x, y, size, color, weight) {
    ctx.fillStyle = color || '#002147';
    ctx.font = (weight || 600) + ' ' + size + 'px system-ui, sans-serif';
    ctx.fillText(textValue, x, y);
  }
  function line(x1, y1, x2, y2, color, width) {
    ctx.strokeStyle = color || '#0a3a73';
    ctx.lineWidth = width || 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
  function arrow(x1, y1, x2, y2, color) {
    line(x1, y1, x2, y2, color, 4);
    var a = Math.atan2(y2 - y1, x2 - x1), size = 12;
    ctx.fillStyle = color || '#dc143c';
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - size * Math.cos(a - .45), y2 - size * Math.sin(a - .45));
    ctx.lineTo(x2 - size * Math.cos(a + .45), y2 - size * Math.sin(a + .45));
    ctx.closePath();
    ctx.fill();
  }
  function drawMotion(w, h, v, r) {
    var midY = h * .58, left = 44, right = w - 42, span = right - left;
    line(left, midY, right, midY, '#8091a6', 3);
    for (var i = 0; i <= 5; i++) {
      var x = left + span * i / 5;
      line(x, midY - 7, x, midY + 7, '#8091a6', 1);
      text(String(i * 20), x - 8, midY + 28, 12, '#61728a', 500);
    }
    if (config.variant === 'frame') {
      var objectX = left + span * v.position / 100, observerX = left + span * v.observer / 100;
      ctx.fillStyle = '#dc143c'; ctx.fillRect(objectX - 18, midY - 50, 36, 30);
      ctx.fillStyle = '#0a3a73'; ctx.beginPath(); ctx.arc(observerX, midY + 48, 12, 0, Math.PI * 2); ctx.fill();
      text('Object', objectX - 24, midY - 58, 12, '#dc143c');
      text('Observer', observerX - 30, midY + 72, 12);
      arrow(observerX, midY + 22, objectX, midY + 22, '#dc143c');
    } else if (config.variant === 'journey') {
      var start = left + span * .5, turn = start + span * .4 * v.outbound / 100, finish = turn - span * .4 * v.return / 100;
      ctx.fillStyle = '#0a3a73'; ctx.beginPath(); ctx.arc(start, midY, 8, 0, Math.PI * 2); ctx.fill();
      arrow(start, midY - 25, Math.max(start + 8, turn), midY - 25, '#dc143c');
      arrow(turn, midY + 25, Math.min(turn - 8, finish), midY + 25, '#1f74d6');
      text('Start', start - 18, midY + 50, 12);
      text('Turn', turn - 15, midY + 50, 12);
      text('Finish', finish - 20, midY - 38, 12);
    } else if (config.variant === 'circular') {
      var radius = Math.min(w, h) * .26, cx = w / 2, cy = midY;
      ctx.strokeStyle = '#9babc0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, radius, 0, Math.PI * 2); ctx.stroke();
      var a = time * (v.speed / Math.max(1, v.radius));
      var px = cx + Math.cos(a) * radius, py = cy + Math.sin(a) * radius;
      ctx.fillStyle = '#dc143c'; ctx.beginPath(); ctx.arc(px, py, 12, 0, Math.PI * 2); ctx.fill();
      line(cx, cy, px, py, '#0a3a73', 2);
      arrow(px, py, px - Math.cos(a) * 38, py - Math.sin(a) * 38, '#1f74d6');
      text('inward acceleration', cx - 68, cy + radius + 24, 13);
    } else if (config.variant === 'graphs') {
      var gx = 50, gy = h * .3, gw = w - 92, gh = h * .35;
      line(gx, gy, gx, gy + gh, '#718096', 1);
      line(gx, gy + gh, gx + gw, gy + gh, '#718096', 1);
      line(gx + 4, gy + gh - 4, gx + gw, gy + gh - 4 - gh * Math.min(v.velocity, 20) / 20, '#dc143c', 4);
      text('distance–time: gradient = speed', gx, gy - 12, 14);
      var bottom = gy + gh + 70;
      line(gx, bottom - gh, gx, bottom, '#718096', 1);
      line(gx, bottom, gx + gw, bottom, '#718096', 1);
      line(gx + 4, bottom - gh * .15, gx + gw, bottom - gh * .85, '#1f74d6', 4);
      text('velocity–time: area = displacement', gx, bottom - gh - 12, 14);
    } else {
      var pos = left + span * (.5 + .42 * Math.sin(time * .65));
      ctx.fillStyle = '#0a3a73'; ctx.fillRect(pos - 23, midY - 28, 46, 28);
      ctx.fillStyle = '#ffc20e'; ctx.fillRect(pos - 12, midY - 23, 12, 7);
      var direction = config.variant === 'speed' ? v.direction
        : config.variant === 'acceleration' ? Math.sign(v.finalVelocity - v.initialVelocity) || 1 : 1;
      arrow(pos, midY - 42, pos + direction * 54, midY - 42, '#dc143c');
      text('moving object', pos - 38, midY + 27, 12);
    }
  }
  function drawForce(w, h, v) {
    var cx = w / 2, cy = h * .56, boxW = Math.min(120, w * .22);
    var boxH = 68;
    if (config.variant === 'effects' && v.effect === 'shape') {
      boxW *= 1 - v.force / 350;
      boxH += v.force * .16;
    }
    ctx.fillStyle = '#e5edf7';
    ctx.fillRect(cx - boxW / 2, cy - boxH / 2, boxW, boxH);
    ctx.strokeStyle = '#0a3a73'; ctx.lineWidth = 3; ctx.strokeRect(cx - boxW / 2, cy - boxH / 2, boxW, boxH);
    text('object', cx - 25, cy + 6, 14);
    if (config.variant === 'balanced') {
      arrow(cx - boxW / 2, cy, cx - boxW / 2 - Math.min(100, 30 + v.left * .7), cy, '#dc143c');
      arrow(cx + boxW / 2, cy, cx + boxW / 2 + Math.min(100, 30 + v.right * .7), cy, '#1f74d6');
      text('left force', cx - boxW / 2 - 75, cy - 12, 12, '#dc143c');
      text('right force', cx + boxW / 2 + 10, cy - 12, 12, '#1f74d6');
    } else {
      var direction = config.variant === 'push' && v.direction < 0 ? -1 : 1;
      if (config.variant === 'effects' && v.effect === 'direction') {
        arrow(cx, cy - boxH / 2, cx, cy - boxH / 2 - 75 - Math.min(55, v.force * .5), '#dc143c');
        ctx.strokeStyle = '#1f74d6'; ctx.lineWidth = 3; ctx.beginPath();
        ctx.arc(cx + 28, cy + 8, 48, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
        text('direction changes', cx - 58, cy + 76, 12, '#1f74d6');
      } else {
        arrow(cx + direction * boxW / 2, cy, cx + direction * (boxW / 2 + 30 + Math.min(100, v.force)), cy, '#dc143c');
      }
      text(config.variant === 'push' ? (direction > 0 ? 'push' : 'pull') : 'net force', cx - 28, cy - 58, 14, '#dc143c');
    }
    text('mass: ' + fmt(v.mass, 1) + ' kg', cx - 48, cy + 62, 13, '#61728a');
  }
  function drawWork(w, h, v, r) {
    var cx = w * .5, cy = h * .62;
    if (config.variant === 'machine' || config.variant === 'advantage') {
      var pivot = { x: cx, y: cy + 20 };
      var armRatio = config.variant === 'machine' ? v.effortArm / (v.effortArm + v.loadArm) : .5;
      var leverLeft = cx - w * .56 * armRatio, leverRight = cx + w * .56 * (1 - armRatio);
      line(leverLeft, cy - 25, leverRight, cy + 25, '#0a3a73', 8);
      ctx.fillStyle = '#ffc20e'; ctx.beginPath(); ctx.moveTo(pivot.x, pivot.y - 22); ctx.lineTo(pivot.x - 22, pivot.y + 18); ctx.lineTo(pivot.x + 22, pivot.y + 18); ctx.closePath(); ctx.fill();
      arrow(leverLeft, cy - 44, leverLeft, cy - 100, '#dc143c');
      arrow(leverRight, cy + 35, leverRight, cy - 22, '#1f74d6');
      text('effort', leverLeft - 22, cy - 108, 13, '#dc143c');
      text('load', leverRight - 15, cy - 30, 13, '#1f74d6');
    } else if (config.variant === 'application') {
      var left = w * .18, right = left + Math.min(w * .58, w * .58 * v.length / 20);
      var floor = cy + 60, top = floor - Math.min(h * .3, h * .3 * v.height / 10);
      line(left, floor, right, floor, '#8798ad', 3);
      line(left, floor, right, top, '#0a3a73', 6);
      ctx.fillStyle = '#dc143c'; ctx.fillRect(right - 25, top - 40, 50, 40);
      arrow(left + 35, floor - 6, left + 110, floor - 6, '#1f74d6');
      text('inclined plane', cx - 50, floor + 24, 13);
    } else if (config.variant === 'energy') {
      var level = v.position / 100, floorY = h * .78, highY = h * .28, ballY = floorY - (floorY - highY) * level;
      line(w * .2, floorY, w * .8, floorY, '#0a3a73', 3);
      ctx.fillStyle = '#dc143c'; ctx.beginPath(); ctx.arc(cx, ballY, 16, 0, Math.PI * 2); ctx.fill();
      var barX = w * .18, barY = h * .28, barW = w * .64;
      ctx.fillStyle = '#1f74d6'; ctx.fillRect(barX, barY, barW * (1 - level), 16);
      ctx.fillStyle = '#dc143c'; ctx.fillRect(barX + barW * (1 - level), barY, barW * level, 16);
      text('kinetic energy', barX, barY + 38, 12, '#1f74d6');
      text('potential energy', barX + barW * .53, barY + 38, 12, '#dc143c');
    } else {
      ctx.fillStyle = '#e5edf7'; ctx.fillRect(cx - 62, cy - 30, 124, 54);
      ctx.strokeStyle = '#0a3a73'; ctx.lineWidth = 3; ctx.strokeRect(cx - 62, cy - 30, 124, 54);
      text('load', cx - 17, cy + 2, 15);
      arrow(cx - 62, cy - 2, cx - 145, cy - 2, '#dc143c');
      text(config.variant === 'power' ? 'work over time' : 'force × displacement', cx - 90, cy + 70, 13);
    }
  }
  function drawSound(w, h, v) {
    var center = h * .56, amplitude, cycles;
    if (config.variant === 'wave' || config.variant === 'relation') {
      amplitude = v.amplitude * Math.min(1, h / 420);
      cycles = Math.min(8, Math.max(1, w / Math.max(25, v.wavelength * 34)));
    } else if (config.variant === 'medium') {
      amplitude = 34; cycles = Math.min(8, Math.max(1, w / Math.max(25, Number(v.medium) / v.frequency * 34)));
    } else if (config.variant === 'echo') {
      amplitude = 35; cycles = 5;
    } else {
      amplitude = 25 + v.amplitude * 8;
      cycles = config.variant === 'hearing'
        ? 1 + 8 * Math.sqrt(v.frequency / 20000)
        : Math.min(8, Math.max(1, v.frequency / 120));
    }
    amplitude = Math.min(h * .2, Math.max(8, amplitude));
    line(24, center, w - 24, center, '#bac6d5', 1);
    ctx.strokeStyle = '#1f74d6'; ctx.lineWidth = 4; ctx.beginPath();
    for (var x = 0; x <= w - 48; x += 2) {
      var y = center + Math.sin((x / (w - 48) * cycles * Math.PI * 2) + (running ? time * 5 : 0)) * amplitude;
      if (x === 0) ctx.moveTo(24 + x, y); else ctx.lineTo(24 + x, y);
    }
    ctx.stroke();
    if (config.variant === 'medium' || config.variant === 'echo') {
      var count = 10, start = 36, gap = (w - 72) / count;
      for (var i = 0; i <= count; i++) {
        var px = start + i * gap;
        ctx.fillStyle = '#0a3a73'; ctx.beginPath(); ctx.arc(px, center + 94, 5, 0, Math.PI * 2); ctx.fill();
      }
      if (config.variant === 'echo') {
        var wallX = w * .78;
        line(wallX, center - 90, wallX, center + 110, '#dc143c', 6);
        arrow(w * .3, center + 125, wallX - 8, center + 125, '#dc143c');
        arrow(wallX - 8, center + 145, w * .3, center + 145, '#1f74d6');
        text('sound travels to the surface and back', w * .25, center + 175, 13);
      } else {
        text('particles in the medium', w * .34, center + 130, 13);
      }
    } else {
      line(42, center - amplitude, 42, center + amplitude, '#dc143c', 2);
      text('amplitude', 52, center + 5, 12, '#dc143c');
    }
  }
  function render() {
    var size = sizeCanvas(), w = size.w, h = size.h;
    if (!w || !h) return;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#f9fbfe';
    ctx.fillRect(0, 0, w, h);
    var v = values(), result = resultFor(v);
    metricValues.forEach(function (el, index) { el.textContent = result.vals[index] || '—'; });
    byId('formula').textContent = config.formula;
    byId('observation').textContent = result.note;
    if (config.group === 'motion') drawMotion(w, h, v, result);
    else if (config.group === 'force') drawForce(w, h, v);
    else if (config.group === 'work') drawWork(w, h, v, result);
    else drawSound(w, h, v);
    controlsHost.querySelectorAll('input[type="range"]').forEach(function (input) {
      var output = byId(input.dataset.output);
      var digits = Number(input.dataset.decimals);
      output.textContent = fmt(Number(input.value), digits) + (input.dataset.unit ? ' ' + input.dataset.unit : '');
    });
  }
  function update() { render(); }
  byId('run').addEventListener('click', function () {
    running = !running;
    byId('run').textContent = running ? 'Pause' : 'Run animation';
    if (running) animate();
    else if (animation) cancelAnimationFrame(animation);
  });
  byId('reset').addEventListener('click', function () {
    running = false;
    if (animation) cancelAnimationFrame(animation);
    byId('run').textContent = 'Run animation';
    config.controls.forEach(function (control, index) {
      var el = byId('control-' + index);
      el.value = String(control.value);
    });
    time = 0;
    update();
  });
  function animate() {
    if (!running) return;
    time += 1 / 30;
    render();
    animation = requestAnimationFrame(animate);
  }
  if (typeof ResizeObserver === 'function') {
    resizeObserver = new ResizeObserver(render);
    resizeObserver.observe(canvas);
  } else {
    window.addEventListener('resize', render);
  }
  update();
})();
