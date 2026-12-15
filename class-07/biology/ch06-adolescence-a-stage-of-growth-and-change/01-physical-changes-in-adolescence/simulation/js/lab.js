/* 6.1 Physical changes in adolescence: illustrative (non-diagnostic) growth of a girl and a boy, with a growth spurt. */
(function () {
  'use strict';
  // growth speed in cm/year at age a: steady childhood growth, a spurt around the start age, then slowing to a stop
  function speed(a, on, k) { var base = a < on ? 5.5 : Math.max(0, 5.5 * (1 - (a - on) / 6)); return base + k * 5 * Math.exp(-Math.pow((a - on - 1.2) / 1.1, 2)); }
  function height(a, on, k, h8) { var h = h8, s = 8; while (s < a) { var d = Math.min(0.05, a - s); h += speed(s + d / 2, on, k) * d; s += d; } return h; }
  var P = {}, pole, marks = [];
  var who = function (v, c) { return v.who === 'boy' ? 'Boy' : 'Girl'; };
  LabKit({
    eyebrow: 'Class 7 · Biology · Ch 6: Adolescence — A Stage of Growth and Change',
    title: 'Physical changes in adolescence',
    intro: 'Watch a girl and a boy grow from age 8 to 18. Height increases fastest during a <b>growth spurt</b>, which starts at different ages for different people. This is an illustrative model, not a way to judge anyone’s growth.',
    tab2: 'Measure the growth spurt', ctlTitle: 'Grow the model',
    controls: [
      { id: 'age', label: 'Age', min: 8, max: 18, step: 0.5, value: 11, fmt: function (x) { return x + ' years'; } },
      { id: 'gon', label: 'Girl’s spurt starts at', min: 9, max: 13, step: 0.5, value: 10, fmt: function (x) { return x + ' yrs'; } },
      { id: 'bon', label: 'Boy’s spurt starts at', min: 10, max: 15, step: 0.5, value: 12, fmt: function (x) { return x + ' yrs'; } },
      { id: 'k', label: 'Size of the spurt (illustrative)', min: 0.6, max: 1.4, step: 0.1, value: 1, fmt: function (x) { return '×' + x.toFixed(1); } },
      { id: 'who', label: 'Record for', options: [['girl', 'Girl'], ['boy', 'Boy']], value: 'girl' }
    ],
    calc: function (v) {
      return { gh: height(v.age, v.gon, v.k, 128), bh: height(v.age, v.bon, v.k, 127), gs: speed(v.age, v.gon, v.k), bs: speed(v.age, v.bon, v.k),
        gp: v.age >= v.gon, bp: v.age >= v.bon };
    },
    readings: [
      ['Girl’s height', function (v, c) { return c.gh.toFixed(0) + ' cm'; }], ['Boy’s height', function (v, c) { return c.bh.toFixed(0) + ' cm'; }],
      ['Girl grows this year', function (v, c) { return c.gs.toFixed(1) + ' cm'; }], ['Boy grows this year', function (v, c) { return c.bs.toFixed(1) + ' cm'; }]
    ],
    state: function (v, c) {
      var s = function (n, sp, on, a) { return a < on ? n + ': not started yet' : sp > 6.5 ? n + ': in the growth spurt' : a > on + 4 ? n + ': growth slowing down' : n + ': changes under way'; };
      return s('Girl', c.gs, v.gon, v.age) + ' · ' + s('Boy', c.bs, v.bon, v.age);
    },
    equation: function (v, c) { return 'Height now = height at 8 + growth each year · difference: ' + Math.abs(c.gh - c.bh).toFixed(0) + ' cm (' + (c.gh > c.bh ? 'girl' : 'boy') + ' taller)'; },
    insight: function (v, c) {
      return v.age < 12.5 && c.gh > c.bh ? 'Girls often start their growth spurt earlier, so around this age many girls are <strong>taller than boys</strong> of the same age.'
        : v.age >= 15 && c.bh > c.gh ? 'Boys often start later but grow for longer, so by the late teens many boys are taller. <strong>Both patterns are normal.</strong>'
        : 'Changes come <strong>gradually</strong>: height, broader shoulders or wider hips, a deeper voice in boys, more sweat and oil glands. Each person has their own timetable.';
    },
    presets: { early: ['Early start (spurt at 9.5)', { gon: 9.5, bon: 11 }], late: ['Late start (spurt at 13)', { gon: 13, bon: 14.5 }], avg: ['Typical start', { gon: 10, bon: 12 }] },
    task: 'Pick a person, set the age to 8 and record. Then add 1 year at a time and record each year.',
    columns: [['Person', who], ['Age', function (v) { return v.age; }], ['Height (cm)', function (v, c) { return (v.who === 'boy' ? c.bh : c.gh).toFixed(0); }], ['Grew this year (cm)', function (v, c) { return (v.who === 'boy' ? c.bs : c.gs).toFixed(1); }]],
    chart: ['Growth in one year (cm)', function (v, c) { return v.who === 'boy' ? c.bs : c.gs; }, 12],
    feedback: function (v, c, log) { return log.length < 4 ? 'Recorded. Add a year and record again.' : 'Look for the tallest bars in your graph: that is the growth spurt.'; },
    prompt: 'At which age did each person grow the most in one year? Why is the girl taller at 11 but the boy taller at 17? Explain why there is <strong>no single “right” age</strong> for these changes.',
    aria: '3D girl and boy beside a height scale',
    scene: function (T, root, K) {
      var M = K.M;
      pole = new T.Group(); pole.position.set(0, -1.1, -0.2); root.add(pole);
      var bar = new T.Mesh(new T.BoxGeometry(0.06, 2.1, 0.03), M(0xffffff, { roughness: 0.4 })); bar.position.y = 1.05; pole.add(bar);
      for (var cm = 100; cm <= 190; cm += 10) { var m = new T.Mesh(new T.BoxGeometry(cm % 50 ? 0.1 : 0.18, 0.008, 0.035), M(0x1f74d6)); m.position.set(0, cm / 100 * 1.0, 0.02); pole.add(m); marks.push([m, cm]); }
      var fl = new T.Mesh(new T.CylinderGeometry(1.5, 1.5, 0.04, 48), M(0x2b4a6f)); fl.position.y = -1.12; root.add(fl);
      P.girl = Person3D(T, { shirt: 0xd0577f, pants: 0x3b4f8a, hair: 0x2b1d14 }); P.girl.position.set(-0.55, -1.1, 0); root.add(P.girl);
      var tail = new T.Mesh(new T.SphereGeometry(1, 16, 12), M(0x2b1d14)); tail.scale.set(0.11, 0.2, 0.06); tail.position.set(0, 0.05, -0.1); P.girl.parts.head.add(tail);
      P.boy = Person3D(T, { shirt: 0x2f8fd0, pants: 0x2d3a55 }); P.boy.position.set(0.55, -1.1, 0); root.add(P.boy);
      var ad = new T.Mesh(new T.SphereGeometry(0.022, 10, 8), M(0xd49a72)); ad.position.set(0, 1.43, 0.045); P.boy.parts.body.add(ad); P.boy.ad = ad;
      ['girl', 'boy'].forEach(function (k) { var ln = new T.Mesh(new T.BoxGeometry(0.5, 0.008, 0.008), M(0xffc20e, { emissive: 0x664400 })); root.add(ln); P[k].ln = ln; });
    },
    frame: function (t, v, c, K) {
      var T = K.T, L = [], U = 1.0 / 100; // 1 m of lab space per 100 cm
      [['girl', c.gh, c.gp, v.gon], ['boy', c.bh, c.bp, v.bon]].forEach(function (q) {
        var p = P[q[0]], h = q[1], s = h * U / 1.62, pu = Math.max(0, Math.min(1, (v.age - q[3]) / 4));
        p.scale.setScalar(p.scale.x + (s - p.scale.x) * 0.15);
        var tor = p.parts.torso, hip = p.parts.body.children[1];
        if (q[0] === 'boy') { tor.scale.x = 0.21 + 0.05 * pu; p.parts.aL.position.x = 0.235 + 0.04 * pu; p.parts.aR.position.x = -0.235 - 0.04 * pu; p.ad.scale.setScalar(0.2 + pu); }
        else { hip.scale.x = 0.2 + 0.05 * pu; tor.scale.z = 0.13 + 0.015 * pu; }
        p.pose({ smile: 0.4, armL: [0, 0.05, -0.1], armR: [0, 0.05, -0.1] });
        p.ln.position.set(p.position.x * 0.5, -1.1 + h * U, -0.2);
      });
      var gTop = new T.Object3D(); gTop.position.set(-0.55, -1.1 + c.gh * U, 0); var bTop = new T.Object3D(); bTop.position.set(0.55, -1.1 + c.bh * U, 0);
      if (!K.tops) { K.tops = [gTop, bTop]; K.T.Object3D && (K.tops.root = P.girl.parent); K.tops.forEach(function (o) { P.girl.parent.add(o); }); }
      K.tops[0].position.copy(gTop.position); K.tops[1].position.copy(bTop.position);
      L.push({ text: 'Girl: ' + c.gh.toFixed(0) + ' cm', obj: K.tops[0], side: 'L', info: '<b>Height</b> grows fastest during the growth spurt. Many girls start around 10–12 years.' });
      L.push({ text: 'Boy: ' + c.bh.toFixed(0) + ' cm', obj: K.tops[1], side: 'R', info: 'Many boys start their growth spurt around 12–14 years and keep growing a little longer.' });
      if (c.bp && v.age >= v.bon + 1) L.push({ text: 'Voice box grows', obj: P.boy.ad, side: 'R', info: 'In boys the <b>voice box (larynx)</b> grows and sticks out as the Adam’s apple, so the voice becomes deeper. It may crack for a while.' });
      if (c.bp) L.push({ text: 'Shoulders broaden', obj: P.boy.parts.aL, side: 'R', info: 'In boys the shoulders and chest become broader and muscles grow.' });
      if (c.gp) L.push({ text: 'Hips widen', obj: P.girl.parts.body.children[1], side: 'L', info: 'In girls the region below the waist (hips) becomes wider, and the body shape changes.' });
      if (c.gp || c.bp) L.push({ text: 'Sweat & oil glands more active', obj: (c.gp ? P.girl : P.boy).parts.head, off: new T.Vector3(0, 0.15, 0), side: c.gp ? 'L' : 'R', info: 'Sweat and oil glands become more active. This can cause <b>body odour</b> and <b>pimples</b>, so keeping clean matters more.' });
      return { title: 'Age ' + v.age + ' years · illustrative model', size: 2.7, labels: L };
    }
  });
})();
