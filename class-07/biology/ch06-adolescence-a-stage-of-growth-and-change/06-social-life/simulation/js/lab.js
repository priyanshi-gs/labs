/* 6.6 Social life: friends, family, teachers and screens; handling peer pressure. Illustrative model. */
(function () {
  'use strict';
  var PRESS = { none: ['No pressure today', 0], skip: ['Friends dare you to skip class', 1], post: ['Group asks you to share a mean post', 1], cig: ['Older boys offer a cigarette', 1.3] };
  var RESP = { go: ['Go along to fit in', -1], no: ['Say “No” firmly and explain why', 1], away: ['Walk away and tell a trusted adult', 1.1] };
  function calc(v) {
    var fam = Math.min(1, v.fam / 10), fr = Math.min(1, v.fr / 10), on = v.on;
    var belong = Math.round(Math.min(100, 25 + fam * 35 + fr * 40 - Math.max(0, on - 14) * 2));
    var p = PRESS[v.press][1], r = v.press === 'none' ? 0 : RESP[v.resp][1];
    var risk = v.press === 'none' ? 5 : Math.round(Math.max(5, Math.min(100, p * (r < 0 ? 85 : 15) - fam * 10)));
    var well = Math.round(Math.max(0, Math.min(100, belong * 0.7 + (100 - risk) * 0.3 - Math.max(0, on - 21) * 2)));
    return { belong: belong, risk: risk, well: well, fam: fam, fr: fr };
  }
  var me, PEOPLE = [], lines = [], phones = [], ring;
  LabKit({
    eyebrow: 'Class 7 · Biology · Ch 6: Adolescence — A Stage of Growth and Change',
    title: 'Social life in adolescence',
    intro: 'Friends become very important in adolescence, and so does the wish to fit in. Balance time with family, friends and screens, then decide how to respond to <b>peer pressure</b>. Scores are illustrative.',
    tab2: 'Respond to peer pressure', ctlTitle: 'Your week',
    controls: [
      { id: 'fam', label: 'Time with family', min: 0, max: 20, value: 6, fmt: function (x) { return x + ' h/week'; } },
      { id: 'fr', label: 'Time with friends in person', min: 0, max: 20, value: 5, fmt: function (x) { return x + ' h/week'; } },
      { id: 'on', label: 'Social media and online chat', min: 0, max: 35, value: 14, fmt: function (x) { return x + ' h/week'; } },
      { id: 'press', label: 'Peer pressure situation', options: Object.keys(PRESS).map(function (k) { return [k, PRESS[k][0]]; }), value: 'skip' },
      { id: 'resp', label: 'Your response', options: Object.keys(RESP).map(function (k) { return [k, RESP[k][0]]; }), value: 'go' }
    ],
    calc: calc,
    readings: [['Feeling of belonging', function (v, c) { return c.belong + ' / 100'; }], ['Risk of harm', function (v, c) { return c.risk + ' / 100'; }], ['Overall well-being', function (v, c) { return c.well + ' / 100'; }], ['Online time', function (v) { return (v.on / 7).toFixed(1) + ' h/day'; }]],
    state: function (v, c) { return v.press !== 'none' && v.resp === 'go' ? 'Going along to fit in raises the risk of harm.' : c.belong < 50 ? 'Spend more real time with family and friends.' : 'Strong, healthy relationships.'; },
    equation: function (v, c) { return 'Well-being = 0.7 × belonging (' + c.belong + ') + 0.3 × safety (' + (100 - c.risk) + ') = ' + c.well; },
    insight: function (v, c) {
      return v.press !== 'none' && v.resp === 'go' ? '<strong>Peer pressure</strong> is the urge to do what the group does. Real friends respect a “No”.'
        : v.on > 21 ? 'Hours online can replace face-to-face time. Online friends can also be <strong>strangers</strong>: never share personal details.'
        : c.fam < 0.3 ? 'Family time gives support and someone to ask for advice. <strong>Keep talking to your parents.</strong>'
        : 'Good friends <strong>support</strong> you, and family and teachers can help you make safe choices.';
    },
    presets: { alone: ['Mostly online', { fam: 2, fr: 1, on: 30, press: 'post', resp: 'go' }], peer: ['Gives in to peers', { fam: 4, fr: 12, on: 14, press: 'cig', resp: 'go' }], bal: ['Balanced and assertive', { fam: 8, fr: 8, on: 7, press: 'cig', resp: 'no' }] },
    task: 'Pick one peer pressure situation. Record the three different responses, then change family and online time.',
    columns: [['Family', function (v) { return v.fam + ' h'; }], ['Friends', function (v) { return v.fr + ' h'; }], ['Online', function (v) { return v.on + ' h'; }], ['Response', function (v) { return v.press === 'none' ? '—' : RESP[v.resp][0].split(' ')[0] + ' ' + RESP[v.resp][0].split(' ')[1]; }], ['Risk', function (v, c) { return c.risk; }], ['Well-being', function (v, c) { return c.well; }]],
    chart: ['Overall well-being', function (v, c) { return c.well; }, 100],
    prompt: 'Which response kept the risk lowest? How can family time protect against peer pressure? Write <strong>one sentence</strong> you could use to say “No” politely.',
    aria: '3D adolescent connected to family, friends, a teacher and phones',
    scene: function (T, root, K) {
      var M = K.M;
      var fl = new T.Mesh(new T.CylinderGeometry(1.8, 1.8, 0.04, 64), M(0x2b4a6f)); fl.position.y = -1.12; root.add(fl);
      me = Person3D(T, { shirt: 0xffc20e }); me.position.set(0, -1.1, 0); me.scale.setScalar(0.85); root.add(me);
      ring = new T.Mesh(new T.TorusGeometry(0.3, 0.025, 10, 48), M(0xffffff, { emissive: 0x222222 })); ring.rotation.x = Math.PI / 2; ring.position.set(0, -1.06, 0); root.add(ring);
      var spec = [['fam', 'Parent', 0x8a5a3c, 1.0, -2.3, 1.05], ['fam', 'Grandparent', 0x6d6d6d, 1.25, -1.8, 1.0], ['fr', 'Friend', 0x2f8fd0, 1.15, 0.3, 0.85], ['fr', 'Friend', 0xd0577f, 1.2, 0.9, 0.85], ['fr', 'Friend', 0x7e57c2, 1.1, 1.5, 0.85], ['teach', 'Teacher', 0x00897b, 1.25, -1.0, 1.05]];
      spec.forEach(function (s) { var p = Person3D(T, { shirt: s[2], hair: s[1] === 'Grandparent' ? 0xdddddd : 0x2b1d14 }); var a = s[4]; p.position.set(Math.sin(a) * s[3], -1.1, Math.cos(a) * s[3] - 0.3); p.rotation.y = a + Math.PI; p.scale.setScalar(s[5]); p.kind = s[0]; p.name = s[1]; root.add(p); PEOPLE.push(p);
        var ln = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 8), M(s[0] === 'fam' ? 0xffb74d : s[0] === 'fr' ? 0x64b5f6 : 0x80cbc4, { emissive: 0x111111 })); root.add(ln); lines.push(ln); });
      for (var i = 0; i < 6; i++) { var ph = new T.Mesh(new T.BoxGeometry(0.09, 0.16, 0.012), M(0x111111, { emissive: 0x1e88e5, emissiveIntensity: 0.6 })); ph.ph = i; root.add(ph); phones.push(ph); }
    },
    frame: function (t, v, c, K) {
      var T = K.T, L = [], a = new T.Vector3(0, -0.2, 0), up = new T.Vector3(0, 1, 0);
      var bad = v.press !== 'none' && v.resp === 'go', w = c.well / 100;
      me.pose({ smile: w * 2 - 1, slump: bad ? 0.3 : 0, armL: v.press !== 'none' && v.resp !== 'go' ? [-1.2, 0.2, -0.2] : [0, 0.08, -0.1] });
      ring.material.color.setHSL(0.33 * w, 0.75, 0.5); ring.material.emissive.setHSL(0.33 * w, 0.8, 0.2);
      PEOPLE.forEach(function (p, i) {
        var s = p.kind === 'fam' ? c.fam : p.kind === 'fr' ? c.fr : 0.5, pressing = bad && p.kind === 'fr' && v.press !== 'none';
        p.pose({ smile: pressing ? -0.2 : 0.5, armR: pressing ? [-1.3, 0.3, 0] : [0, 0.08, -0.1] });
        var b = new T.Vector3(p.position.x, -0.2, p.position.z), d = b.clone().sub(a), ln = lines[i];
        ln.position.copy(a).addScaledVector(d, 0.5); ln.quaternion.setFromUnitVectors(up, d.clone().normalize()); ln.scale.set(0.004 + 0.02 * s, d.length(), 0.004 + 0.02 * s); ln.visible = s > 0.02;
      });
      var n = Math.round(Math.min(6, v.on / 5)); phones.forEach(function (ph, i) { ph.visible = i < n; var an = t * 0.5 + i * 1.05; ph.position.set(Math.cos(an) * 0.5, 0.55 + 0.08 * Math.sin(t + i), Math.sin(an) * 0.5); ph.rotation.y = -an; });
      L.push({ text: 'Well-being ' + c.well, obj: ring, off: new T.Vector3(0.3, 0, 0), side: 'R', info: 'The ring is <b>green</b> when relationships are healthy and choices are safe, and turns <b>red</b> when they are not.' });
      L.push({ text: 'Family: ' + v.fam + ' h', obj: PEOPLE[0].parts.head, side: 'L', info: '<b>Family</b> offers love, guidance and someone safe to talk to. Adolescents may want more independence, but family support still matters.' });
      L.push({ text: 'Friends: ' + v.fr + ' h', obj: PEOPLE[3].parts.head, side: 'R', info: '<b>Friends</b> share interests and help you feel you belong. Choose friends who respect you.' });
      L.push({ text: 'Teacher', obj: PEOPLE[5].parts.head, side: 'L', info: 'A <b>teacher or school counsellor</b> is a trusted adult who can help with problems at school or with friends.' });
      if (n) L.push({ text: 'Online: ' + v.on + ' h', obj: phones[0], side: 'R', info: 'Social media can connect friends, but too much replaces real time together. <b>Never share passwords, photos or your address with strangers.</b>' });
      if (v.press !== 'none') L.push({ text: bad ? 'Giving in to pressure' : 'Saying No', obj: me.parts.head, off: new T.Vector3(0, 0.25, 0), side: 'L', info: bad ? 'Doing something harmful to fit in can lead to danger, trouble at school or addiction.' : 'Saying <b>No</b> confidently, walking away and telling a trusted adult are good ways to handle <b>peer pressure</b>.' });
      return { title: PRESS[v.press][0] + (v.press === 'none' ? '' : ' → ' + RESP[v.resp][0]), size: 3.3, labels: L };
    }
  });
})();
