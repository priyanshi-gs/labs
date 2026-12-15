/* 6.7 Avoiding harmful substances: illustrative effects of tobacco and alcohol on organs over time, and ways to say No. */
(function () {
  'use strict';
  var SUB = { none: ['None — stays substance-free', 0, 0], smoke: ['Tobacco (smoking)', 1, 0], passive: ['Breathing others’ smoke', 0.35, 0], alcohol: ['Alcohol', 0, 1], both: ['Tobacco and alcohol', 1, 1] };
  function calc(v) {
    var s = SUB[v.sub], dose = Math.min(1, v.amt / 10) * (1 - Math.exp(-v.years / 6));
    var lung = Math.round(100 - s[1] * dose * 75), liver = Math.round(100 - s[2] * dose * 70), heart = Math.round(100 - (s[1] * 0.5 + s[2] * 0.3) * dose * 70);
    var addict = Math.round(Math.min(100, (s[1] * 1.3 + s[2]) * Math.min(1, v.amt / 6) * Math.min(1, v.years / 2) * 100 * 0.7));
    var health = Math.round((lung + liver + heart) / 3 - addict * 0.15);
    return { s: s, lung: lung, liver: liver, heart: heart, addict: addict, health: Math.max(0, health), hr: Math.round(75 + (100 - heart) * 0.5) };
  }
  var P, ORG = {}, smoke = [], AG = {};
  function anatGeo(T, n) {
    if (AG[n]) return AG[n]; var m = window.ANAT[n], dec = function (s) { var b = atob(s), u = new Uint8Array(b.length); for (var k = 0; k < b.length; k++) u[k] = b.charCodeAt(k); return u.buffer; };
    var q = new Int16Array(dec(m.p)), f = new Float32Array(q.length); for (var k = 0; k < q.length; k++) { var c = k % 3; f[k] = m.b[0][c] + (q[k] + 32767) / 65534 * (m.b[1][c] - m.b[0][c]); }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(f, 3)); g.setIndex(new T.BufferAttribute(m.w === 2 ? new Uint16Array(dec(m.i)) : new Uint32Array(dec(m.i)), 1)); g.computeVertexNormals(); g.computeBoundingBox();
    return (AG[n] = g);
  }
  LabKit({
    eyebrow: 'Class 7 · Biology · Ch 6: Adolescence — A Stage of Growth and Change',
    title: 'Avoiding harmful substances',
    intro: 'Some people try tobacco or alcohol because of curiosity or <b>peer pressure</b>. See how these substances affect the lungs, heart and liver over the years, and how quickly the body can become <b>addicted</b>. The model is illustrative.',
    tab2: 'Compare choices', ctlTitle: 'Choices over time',
    controls: [
      { id: 'sub', label: 'Substance', options: Object.keys(SUB).map(function (k) { return [k, SUB[k][0]]; }), value: 'smoke' },
      { id: 'amt', label: 'How much each day', min: 0, max: 10, value: 4, fmt: function (x) { return x === 0 ? 'none' : x + ' units'; } },
      { id: 'years', label: 'For how long', min: 0, max: 25, value: 5, fmt: function (x) { return x + ' years'; } }
    ],
    calc: calc,
    readings: [['Lung health', function (v, c) { return c.lung + '%'; }], ['Liver health', function (v, c) { return c.liver + '%'; }], ['Heart health', function (v, c) { return c.heart + '%'; }], ['Chance of addiction', function (v, c) { return c.addict + '%'; }]],
    state: function (v, c) { return v.sub === 'none' || v.amt === 0 ? 'Organs stay healthy. The best choice is never to start.' : c.addict > 50 ? 'Addiction makes it very hard to stop, even when you want to.' : 'Harm grows with every year of use.'; },
    equation: function (v, c) { return 'Overall health ≈ ' + c.health + ' / 100 · resting heart rate ≈ ' + c.hr + ' beats/min'; },
    insight: function (v, c) {
      return v.sub === 'passive' ? '<strong>Passive smoking</strong> harms people nearby too. You have the right to ask people not to smoke around you.'
        : SUB[v.sub][1] && c.lung < 70 ? 'Tobacco smoke leaves sticky <strong>tar</strong> in the lungs and damages the air sacs, making breathing harder. Nicotine is <strong>highly addictive</strong>.'
        : SUB[v.sub][2] && c.liver < 75 ? 'The liver breaks down alcohol. Years of drinking <strong>scar the liver</strong> and harm the developing brain.'
        : 'Saying <strong>No</strong>, staying with friends who respect your choice and talking to a trusted adult keep you safe. Drugs are illegal and dangerous.';
    },
    presets: { never: ['Never starts', { sub: 'none', amt: 0, years: 10 }], short: ['Smokes for 2 years', { sub: 'smoke', amt: 5, years: 2 }], long: ['Smokes for 20 years', { sub: 'smoke', amt: 8, years: 20 }] },
    task: 'Choose one substance. Record after 1, 5, 10 and 20 years with the same amount, then record never starting.',
    columns: [['Substance', function (v, c) { return c.s[0].split(' (')[0]; }], ['Amount', function (v) { return v.amt; }], ['Years', function (v) { return v.years; }], ['Lungs', function (v, c) { return c.lung + '%'; }], ['Liver', function (v, c) { return c.liver + '%'; }], ['Addiction', function (v, c) { return c.addict + '%'; }]],
    chart: ['Overall health', function (v, c) { return c.health; }, 100],
    prompt: 'How did lung health change as the years went up? Why is it easier never to start than to stop? Write <strong>three ways</strong> to refuse if someone offers you tobacco or alcohol.',
    aria: '3D see-through body showing lungs, heart and liver',
    scene: function (T, root, K) {
      var M = K.M;
      var fl = new T.Mesh(new T.CylinderGeometry(1, 1, 0.04, 48), M(0x2b4a6f)); fl.position.y = -1.12; root.add(fl);
      P = Person3D(T, { shirt: 0x9fb8d8, pants: 0x9fb8d8 }); P.position.set(0, -1.1, 0); P.scale.setScalar(1.35); root.add(P);
      P.traverse(function (o) { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.18; o.material.depthWrite = false; } });
      if (window.ANAT) {
        var sp = new T.Group(); sp.rotation.x = -Math.PI / 2; sp.scale.setScalar(0.93); P.add(sp);
        [['lungs', 0xe58a94], ['heart', 0xc62828], ['liver', 0x8d3b2a]].forEach(function (q) { var m = new T.Mesh(anatGeo(T, q[0]), M(q[1], { roughness: 0.5 })); sp.add(m); ORG[q[0]] = m; m.base = new T.Color(q[1]);
          var bb = anatGeo(T, q[0]).boundingBox, a = new T.Object3D(); bb.getCenter(a.position); a.position.y = bb.min.y + 0.01; sp.add(a); m.anchor = a; });
        var hb = anatGeo(T, 'heart').boundingBox, hc = hb.getCenter(new T.Vector3()); ORG.heart.geometry.translate(-hc.x, -hc.y, -hc.z); ORG.heart.position.copy(hc);
      }
      for (var i = 0; i < 10; i++) { var s = new T.Mesh(new T.SphereGeometry(0.04, 10, 8), M(0x9e9e9e, { transparent: true, opacity: 0.35, depthWrite: false })); root.add(s); smoke.push(s); }
    },
    frame: function (t, v, c, K) {
      var T = K.T, L = [];
      P.pose({ smile: c.health / 50 - 1, slump: (100 - c.health) / 160 });
      if (ORG.lungs) {
        var tar = (100 - c.lung) / 100, lv = (100 - c.liver) / 100;
        ORG.lungs.material.color.copy(ORG.lungs.base).lerp(new T.Color(0x2b2420), tar * 0.9); ORG.lungs.scale.setScalar(1 + 0.03 * Math.sin(t * 1.6) * (1 - tar * 0.6));
        ORG.liver.material.color.copy(ORG.liver.base).lerp(new T.Color(0xc9a650), lv * 0.85);
        ORG.heart.scale.setScalar(1 + 0.08 * Math.max(0, Math.sin(t * c.hr / 60 * Math.PI * 2)));
        L.push({ text: 'Lungs ' + c.lung + '%', obj: ORG.lungs.anchor, side: 'L', info: 'Tobacco smoke coats the lungs with <b>tar</b> and damages the tiny air sacs. This causes coughing, breathlessness and diseases such as <b>lung cancer</b>.' });
        L.push({ text: 'Heart ' + c.hr + ' beats/min', obj: ORG.heart, side: 'R', info: 'Nicotine narrows blood vessels and makes the <b>heart</b> work harder, raising the risk of heart disease.' });
        L.push({ text: 'Liver ' + c.liver + '%', obj: ORG.liver.anchor, side: 'R', info: 'The <b>liver</b> removes alcohol from the blood. Heavy drinking over years causes fat build-up and scarring.' });
      }
      L.push({ text: 'Brain: addiction ' + c.addict + '%', obj: P.parts.head, off: new T.Vector3(0, 0.2, 0), side: 'L', info: 'Nicotine, alcohol and drugs change how the <b>brain</b> works, so the body craves them. The adolescent brain is still developing and is easily harmed.' });
      var sm = SUB[v.sub][1] > 0 && v.amt > 0;
      smoke.forEach(function (s, i) { s.visible = sm; var u = (t * 0.25 + i / 10) % 1; s.position.set(0.15 + u * 0.35, 1.0 + u * 0.7, 0.25 + Math.sin(i + t) * 0.05); s.scale.setScalar(0.5 + u * 2); s.material.opacity = 0.35 * (1 - u); });
      return { title: SUB[v.sub][0] + (v.sub === 'none' ? '' : ' · ' + v.years + ' years'), size: 2.5, labels: L };
    }
  });
})();
