/* Badge: EMF Explorer. A real cell opened up: an emf symbol and its internal resistance inside a
   dashed case, with current leaving the + terminal. Drawn with the shared engine (badge-engine.js). */
BADGE.create({
  title: 'CELLS, EMF & INTERNAL RESISTANCE',
  chapter: 3,
  topic: 6,
  backLines: ['Cells, EMF and', 'Internal Resistance'],
  formula: 'V = ε − Ir',
  particles: 'mixed',
  emblem: function (ctx, p, H) {
    var C = H.C, cy = C - 60;
    // dashed case of the cell
    H.line([[C - 230, cy - 95], [C + 230, cy - 95], [C + 230, cy + 95], [C - 230, cy + 95], [C - 230, cy - 95]], p.white, 7, [26, 20]);
    // wire through the cell with the emf plates and the internal resistance zigzag
    H.line([[C - 300, cy], [C - 140, cy]], p.line, 10);
    H.line([[C - 140, cy - 80], [C - 140, cy + 80]], p.line, 12);
    H.line([[C - 100, cy - 42], [C - 100, cy + 42]], p.line, 26);
    H.line([[C - 100, cy], [C - 10, cy], [C + 15, cy - 45], [C + 50, cy + 45], [C + 85, cy - 45], [C + 120, cy + 45], [C + 145, cy], [C + 300, cy]], p.line, 10);
    H.text('ε', C - 120, cy - 140, 74, p.pos, true);
    H.text('r', C + 70, cy - 140, 74, p.pos, true);
    // current arrow leaving the + terminal
    H.arrow(C + 150, cy + 150, C - 150, cy + 150, p.pos, 12);
  },
});
