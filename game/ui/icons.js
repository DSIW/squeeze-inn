// Own simple furniture symbols, drawn as strokes on a 24 x 24 grid.
// The name shows on the cards, and as a tooltip and screen reader name on the board.
(function () {
  'use strict';
  const UI = window.UI;

  const GLYPH = {
    plant: 'M8 21h8l-1-6H9z M12 15V8 M12 12c-4 0-5-3-5-6 4 0 5 3 5 6 M12 10c0-3 2-5 5-6 0 3-2 5-5 6',
    sofa: 'M5 10V8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v2 M3 12a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v5H3z M6 17v2 M18 17v2',
    chair: 'M7 11V7a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v4 M4 12a2 2 0 0 1 3 1.5V15h10v-1.5A2 2 0 0 1 20 12v6H4z M7 18v2 M17 18v2',
    stool: 'M6 8h12 M8 8l-2 12 M16 8l2 12 M9 14h6',
    bed: 'M3 6v13 M3 15h18v4 M21 15v-3a2 2 0 0 0-2-2h-8v5 M6 12a2 2 0 1 0 .01 0',
    desk: 'M3 8h18v2H3z M5 10v10 M19 10v10 M9 10v5h6v-5',
    table: 'M4 9h16 M12 9v11 M8 20h8',
    shelf: 'M5 3h14v18H5z M5 9h14 M5 15h14 M8 8V5 M11 8V5.5 M8 14v-3 M12 14v-2.5',
    wardrobe: 'M5 3h14v18H5z M12 3v18 M10 11v2 M14 11v2',
    fridge: 'M7 3h10v18H7z M7 10h10 M9 6v2 M9 12v3',
    kitchen: 'M3 4h18v16H3z M3 9h18 M8 6.5h.01 M12 6.5h.01 M16 6.5h.01 M7 13h10v4H7z',
    bath: 'M3 11h18v3a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4z M6 11V6a2 2 0 0 1 4 0 M7 18l-1 2 M17 18l1 2',
    basin: 'M4 8h16 M5 8c0 5 3 8 7 8s7-3 7-8 M12 16v4 M9 20h6',
    toilet: 'M8 3h8v6H8z M6 9h12c0 5-2 8-6 8s-6-3-6-8z M10 21h4',
    shower: 'M6 21V7a4 4 0 0 1 8 0 M14 7h4 M14 11v1 M17 11v1 M15.5 15v1',
    piano: 'M3 8h18v10H3z M3 13h18 M7 13v5 M11 13v5 M15 13v5 M19 13v5',
    cat: 'M6 4l2 5h8l2-5v11a6 6 0 0 1-12 0z M10 13h.01 M14 13h.01',
    globe: 'M12 3a9 9 0 1 0 .01 0 M3 12h18 M12 3c-4 4-4 14 0 18 4-4 4-14 0-18',
    bin: 'M6 7h12l-1 13H7z M4 7h16 M10 4h4v3',
    speaker: 'M7 3h10v18H7z M12 8a1 1 0 1 0 .01 0 M12 14a3 3 0 1 0 .01 0',
    chest: 'M3 9h18v11H3z M3 9a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3 M12 13v3',
    stand: 'M12 3v18 M8 21h8 M8 7l4 2 4-2 M9 12l3 2 3-2',
    easel: 'M12 3v3 M6 6h12v9H6z M8 21l4-6 4 6',
    telescope: 'M4 15l12-7 2 4-12 7z M12 14l-3 7 M12 14l3 7',
    horse: 'M6 11h9l3-4 M18 7l2 2 M7 11v3 M14 11v3 M8 14h6 M3 19c4 3 14 3 18 0',
    screen: 'M3 5h18v11H3z M8 20h8 M12 16v4',
    bench: 'M3 8h18v6H3z M5 14v5 M19 14v5 M11 8v6',
    lathe: 'M3 18h18 M5 18V9h5v9 M10 13h8 M18 11v4',
    saw: 'M4 7h4v5H4z M8 8h13l-3 6H8z M10 14l1 2 M13 14l1 2 M16 14l1 2',
    logs: 'M6 17a3 3 0 1 0 .01 0 M15 17a3 3 0 1 0 .01 0 M10.5 10a3 3 0 1 0 .01 0',
    drums: 'M5 11h14v7H5z M5 11a7 2 0 0 1 14 0 M9 14v3 M15 14v3 M3 5l5 4 M21 5l-5 4',
    cello: 'M12 2v7 M9 9c-1 2 0 3 1 3-3 2-3 9 2 9s5-7 2-9c1 0 2-1 1-3z',
  };

  const KIND = {
    plant: ['plant', 'tall plant', 'plant corner', 'herb pot'],
    sofa: ['sofa', 'corner sofa', 'long sofa'],
    chair: ['armchair', 'reading chair'],
    stool: ['stool', 'small bench'],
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
    logs: ['wood pile', 'offcuts'],
    drums: ['drum kit'],
    cello: ['cello'],
  };

  const BY_NAME = {};
  Object.keys(KIND).forEach(kind => KIND[kind].forEach(name => { BY_NAME[name] = kind; }));

  UI.glyphs = GLYPH;
  UI.glyphOf = name => BY_NAME[name];

  // The symbol for a piece, centred in its middle square at the given pixel position.
  UI.icon = function (name, x, y, size) {
    const kind = BY_NAME[name];
    if (!kind) return '';
    const scale = size / 24;
    return `<g class="icon" role="img" aria-label="${name}" pointer-events="none" transform="translate(${x} ${y}) scale(${scale})">`
      + `<title>${name}</title><path d="${GLYPH[kind]}"/></g>`;
  };
})();
