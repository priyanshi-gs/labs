BADGE.create({
  title: "NUTRITION EXPLORER",
  chapter: 5,
  topic: 2,
  class: 10,
  subject: "Biology",
  backLines: ["Photosynthesis", "Heterotrophic nutrition"],
  formula: "CO2 + H2O  >  SUGAR + O2",
  particles: "mixed",
  emblem: function (ctx, p, H) {
    var C = H.C;

    // Sun and light rays: energy captured for photosynthesis.
    H.sphere(C, C - 112, 34, 1);
    for (var i = 0; i < 7; i++) {
      var a = -Math.PI * 0.88 + i * Math.PI * 0.76 / 6;
      H.arrow(C + Math.cos(a) * 54, C - 112 + Math.sin(a) * 54,
        C + Math.cos(a) * 91, C - 112 + Math.sin(a) * 91, p.line, 7);
    }

    // Green leaf, midrib and veins.
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(C - 145, C + 30);
    ctx.bezierCurveTo(C - 95, C - 65, C + 72, C - 62, C + 145, C + 10);
    ctx.bezierCurveTo(C + 76, C + 120, C - 65, C + 105, C - 145, C + 30);
    ctx.closePath();
    ctx.fillStyle = p.color ? "#168552" : p.enamel;
    ctx.strokeStyle = p.color ? "#b9e7a5" : p.line;
    ctx.lineWidth = 8;
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(C - 125, C + 32);
    ctx.quadraticCurveTo(C, C + 27, C + 125, C + 14);
    [[-72, 8, -34, -35], [-38, 25, -3, 79], [3, 23, 49, -37], [42, 20, 83, 62]].forEach(function (v) {
      ctx.moveTo(C + v[0], C + v[1]);
      ctx.lineTo(C + v[2], C + v[3]);
    });
    ctx.strokeStyle = p.color ? "#d8f4bd" : p.white;
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.restore();

    // Gas exchange and the carbohydrate product.
    H.arrow(C - 190, C + 5, C - 145, C + 20, p.neg, 10); // CO2 enters
    H.arrow(C + 146, C + 28, C + 196, C + 42, p.pos, 10); // O2 leaves
    H.sphere(C - 76, C + 170, 23, -1);
    H.sphere(C, C + 184, 23, 1);
    H.sphere(C + 76, C + 170, 23, -1);
    H.arrow(C - 44, C + 173, C - 22, C + 179, p.line, 7);
    H.arrow(C + 24, C + 179, C + 51, C + 173, p.line, 7);
  }
});
