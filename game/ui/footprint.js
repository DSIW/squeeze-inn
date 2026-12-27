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

  // Kinds with a front, which must face their free squares. The drawings have their front
  // at the bottom, except the toilet (right).
  const FACING = new Set(['sofa', 'chair', 'desk', 'shelf', 'wardrobe', 'fridge', 'kitchen', 'basin', 'piano', 'toilet']);
  const FRONT = { toilet: 'right' };
  const WAYS = ['right', 'down', 'left', 'up'];

  // Which way the free squares lie from the furniture squares: an index into WAYS, or -1 without any.
  function wayOfFree(piece, width) {
    const mean = cells => ({
      x: cells.reduce((t, c) => t + (c % width), 0) / cells.length,
      y: cells.reduce((t, c) => t + Math.floor(c / width), 0) / cells.length,
    });
    if (!piece.clear || !piece.clear.length) return -1;
    const from = mean(piece.cells), to = mean(piece.clear);
    const dx = to.x - from.x, dy = to.y - from.y;
    if (Math.abs(dx) >= Math.abs(dy)) return dx >= 0 ? 0 : 2;
    return dy > 0 ? 1 : 3;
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

  // Turns the landscape drawing (W x H, front at the bottom or as FRONT says) so that its front
  // faces `way`, when the rectangle allows it. Tall rectangles are drawn turned by a quarter.
  function fitted(kind, r, way, body) {
    const tall = r.h > r.w;
    const W = (tall ? r.h : r.w) * S, H = (tall ? r.w : r.h) * S;
    const quarters = way < 0 || !FACING.has(kind) ? -1 : (way - WAYS.indexOf(FRONT[kind] || 'down') + 4) % 4;
    if (r.w === r.h && quarters > 0) return `<g transform="rotate(${quarters * 90} ${W / 2} ${H / 2})">${body}</g>`;
    if (!tall) return quarters === 2 && !FRONT[kind] ? `<g transform="rotate(180 ${W / 2} ${H / 2})">${body}</g>` : body;
    const left = quarters === 1 && !FRONT[kind];
    return left ? `<g transform="translate(${r.w * S} 0) rotate(90)">${body}</g>`
      : `<g transform="translate(0 ${r.h * S}) rotate(-90)">${body}</g>`;
  }

  function drawRect(kind, r, way) {
    const draw = UI.drawings[kind];
    const W = Math.max(r.w, r.h) * S, H = Math.min(r.w, r.h) * S;
    const body = draw ? draw(W, H) : `<rect class="o" x="3" y="3" width="${W - 6}" height="${H - 6}" rx="3"/>`;
    return `<g transform="translate(${r.col * S} ${r.row * S})">${fitted(kind, r, way, body)}</g>`;
  }

  // The symbol of one piece on a board that is `width` squares wide.
  UI.drawPiece = function (piece, width, dead) {
    const kind = BY_NAME[piece.name];
    const whole = UI.drawCorner(kind, piece.cells, width);
    return `<g class="furniture${dead ? ' dead' : ''}" role="img" aria-label="${piece.name}" pointer-events="none">`
      + `<title>${piece.name}</title>${whole || rectangles(piece.cells, width).map(r => drawRect(kind, r, wayOfFree(piece, width))).join('')}</g>`;
  };
})();
