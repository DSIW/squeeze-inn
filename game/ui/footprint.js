// Fits a plan-view drawing to the squares a piece covers. Tall rectangles are drawn
// turned. Pieces that are not a rectangle use corners.js, or are cut into rectangles.
(function () {
  'use strict';
  const UI = window.UI;
  const S = UI.SIZE;

  const KIND = {
    plant: ['plant', 'tall plant', 'plant corner', 'herb pot'],
    sofa: ['sofa', 'corner sofa', 'long sofa', 'small bench'],
    chair: ['armchair', 'reading chair'],
    stool: ['stool'],
    bed: ['bed', 'single bed', 'double bed', 'cot'],
    desk: ['desk', 'small desk', 'corner desk', 'workbench', 'printer table'],
    table: ['dining table', 'coffee table', 'side table', 'night table', 'bar table', 'map table'],
    shelf: ['bookcase', 'shelf', 'cube shelf', 'long shelf', 'herb shelf', 'pantry shelf', 'record shelf', 'filing wall', 'tool wall'],
    wardrobe: ['wardrobe', 'old wardrobe', 'cabinet', 'dresser', 'sideboard', 'corner unit', 'toilet cabinet'],
    fridge: ['fridge'],
    kitchen: ['kitchen row', 'corner kitchen'],
    bath: ['bathtub'],
    basin: ['washbasin', 'double basin'],
    toilet: ['toilet'],
    shower: ['shower'],
    piano: ['upright piano', 'grand piano'],
    cat: ['cat bed', 'cat tree'],
    globe: ['globe'],
    bin: ['bin', 'laundry basket'],
    speaker: ['speaker', 'amp'],
    chest: ['crate', 'trunk', 'big rug chest', 'tool box'],
    stand: ['coat stand', 'towel rack'],
    easel: ['easel'],
    telescope: ['telescope'],
    horse: ['rocking horse'],
    screen: ['big screen'],
    bench: ['TV bench'],
    lathe: ['lathe'],
    saw: ['saw'],
    logs: ['wood pile'],
    offcuts: ['offcuts'],
    drums: ['drum kit'],
    cello: ['cello'],
  };
  const BY_NAME = {};
  Object.keys(KIND).forEach(kind => KIND[kind].forEach(name => { BY_NAME[name] = kind; }));
  UI.kindOf = name => BY_NAME[name];

  // Kinds drawn with their front to the right. They are turned to face their free square.
  const FACES = new Set(['toilet']);

  // Clockwise degrees that turn "right" towards the free squares (0 when there are none).
  function facing(piece, width) {
    const mean = cells => ({
      x: cells.reduce((t, c) => t + (c % width), 0) / cells.length,
      y: cells.reduce((t, c) => t + Math.floor(c / width), 0) / cells.length,
    });
    if (!piece.clear || !piece.clear.length) return 0;
    const from = mean(piece.cells), to = mean(piece.clear);
    const dx = to.x - from.x, dy = to.y - from.y;
    if (Math.abs(dx) >= Math.abs(dy)) return dx >= 0 ? 0 : 180;
    return dy > 0 ? 90 : 270;
  }

  // Greedy cut of a set of squares into rectangles {col, row, w, h}.
  function rectangles(cells, width) {
    const left = new Set(cells), out = [];
    [...cells].sort((a, b) => a - b).forEach(c => {
      if (!left.has(c)) return;
      let w = 1, h = 1;
      while (left.has(c + w) && (c + w) % width !== 0) w++;
      const row = n => Array.from({ length: w }, (_, i) => c + n * width + i);
      while (row(h).every(x => left.has(x))) h++;
      for (let n = 0; n < h; n++) row(n).forEach(x => left.delete(x));
      out.push({ col: c % width, row: Math.floor(c / width), w, h });
    });
    return out;
  }

  function drawRect(kind, r, angle) {
    const draw = UI.drawings[kind];
    const tall = r.h > r.w;
    const W = (tall ? r.h : r.w) * S, H = (tall ? r.w : r.h) * S;
    const body = draw ? draw(W, H) : `<rect class="o" x="3" y="3" width="${W - 6}" height="${H - 6}" rx="3"/>`;
    const faced = FACES.has(kind) && r.w === 1 && r.h === 1 && angle
      ? `<g transform="rotate(${angle} ${S / 2} ${S / 2})">${body}</g>` : body;
    const turned = tall ? `<g transform="translate(0 ${r.h * S}) rotate(-90)">${body}</g>` : faced;
    return `<g transform="translate(${r.col * S} ${r.row * S})">${turned}</g>`;
  }

  // The symbol of one piece on a board that is `width` squares wide.
  UI.drawPiece = function (piece, width, dead) {
    const kind = BY_NAME[piece.name];
    const whole = UI.drawCorner(kind, piece.cells, width);
    return `<g class="furniture${dead ? ' dead' : ''}" role="img" aria-label="${piece.name}" pointer-events="none">`
      + `<title>${piece.name}</title>${whole || rectangles(piece.cells, width).map(r => drawRect(kind, r, facing(piece, width))).join('')}</g>`;
  };
})();
