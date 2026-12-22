// Pieces that are not a rectangle: L shapes (corner sofa, corner desk, ...) and the grand
// piano. Each is drawn once in a standard position and then turned or mirrored to fit.
(function () {
  'use strict';
  const UI = window.UI;
  const S = UI.SIZE;

  const path = (d, c) => `<path class="${c}" d="${d}"/>`;
  const line = (x1, y1, x2, y2) => `<line class="f" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
  const circle = (x, y, r, c) => `<circle class="${c}" cx="${x}" cy="${y}" r="${r}"/>`;

  // Standard L: the corner square is top left, one arm runs right (a squares), one down (b squares).
  const lCells = (a, b) => [...Array(a)].map((_, i) => [i, 0]).concat([...Array(b - 1)].map((_, j) => [0, j + 1]));
  const lOutline = (a, b) => path(`M3 3H${a * S - 3}V${S - 3}H${S - 3}V${b * S - 3}H3z`, 'o');

  const sofa = (a, b) => {
    const back = S * 0.3, arm = 13;
    let o = lOutline(a, b) + line(3 + back, 3 + back, a * S - 6, 3 + back) + line(3 + back, 3 + back, 3 + back, b * S - 6)
      + line(a * S - 3 - arm, 3, a * S - 3 - arm, S - 3) + line(3, b * S - 3 - arm, S - 3, b * S - 3 - arm);
    for (let i = 2; i < a; i++) o += line(i * S, 3 + back, i * S, S - 3);
    for (let j = 2; j < b; j++) o += line(3 + back, j * S, S - 3, j * S);
    return o;
  };
  const eachCell = (a, b, fn) => lCells(a, b).map(([i, j], n) => fn(i * S + S / 2, j * S + S / 2, n)).join('');
  const hob = (x, y) => [[-8, -8], [8, -8], [-8, 8], [8, 8]].map(([p, q]) => circle(x + p, y + q, 5, 'f')).join('');

  const L = {
    sofa,
    wardrobe: (a, b) => lOutline(a, b) + eachCell(a, b, (x, y) => line(x - 14, y - 14, x + 14, y + 14) + line(x + 14, y - 14, x - 14, y + 14)),
    plant: (a, b) => lOutline(a, b) + eachCell(a, b, (x, y) => `<g transform="translate(${x - 24} ${y - 24})">${UI.drawings.plant(S, S)}</g>`),
    telescope: (a, b) => lOutline(a, b) + circle(S / 2, S / 2, 7, 'o') + line(S / 2, S / 2, S / 2 + 14, S / 2 + 14) + line(S / 2, S / 2, S / 2 - 14, S / 2 + 14),
    desk: (a, b) => lOutline(a, b) + `<rect class="f" x="${S - 22}" y="9" width="20" height="4" rx="1"/><rect class="f" x="${S - 26}" y="20" width="24" height="8" rx="1.5"/>`,
    kitchen: (a, b) => lOutline(a, b) + eachCell(a, b, (x, y, n) => (n % 2
      ? `<rect class="w" x="${x - 15}" y="${y - 11}" width="30" height="22" rx="7"/>` + circle(x, y, 3, 'f') : hob(x, y))),
  };

  // Grand piano: three squares along the keys, two below, with a curved tail.
  const PIANO_CELLS = [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1]];
  const piano = () => path(`M3 3H${3 * S - 3}V${S * 0.4}Q${3 * S - 3} ${S - 3} ${2 * S + 10} ${S - 3}L${2 * S - 3} ${S - 3}V${2 * S - 3}H3z`, 'o')
    + `<rect class="f" x="9" y="7" width="${3 * S - 18}" height="12" rx="1"/>`
    + [...Array(15)].map((_, i) => line(17 + i * 8, 7, 17 + i * 8, 19)).join('')
    + path(`M${S * 0.8} ${S * 0.7}Q${S * 1.9} ${S * 0.7} ${S * 1.9} ${S * 1.6}`, 'f');

  // The eight ways to turn or mirror a standard shape: x' = a x + c y, y' = b x + d y.
  const TURNS = [[1, 0, 0, 1], [0, 1, -1, 0], [-1, 0, 0, -1], [0, -1, 1, 0], [-1, 0, 0, 1], [1, 0, 0, -1], [0, 1, 1, 0], [0, -1, -1, 0]];

  function fit(canonical, a, b, actual, w, h) {
    const key = ([i, j]) => `${i},${j}`;
    const want = new Set(actual.map(key));
    return TURNS.find(([m, n, p, q]) => canonical.length === actual.length && canonical.every(([i, j]) => {
      const x = i + 0.5 - a / 2, y = j + 0.5 - b / 2;
      return want.has(key([Math.floor(m * x + p * y + w / 2), Math.floor(n * x + q * y + h / 2)]));
    }));
  }

  // Returns the drawing of a non-rectangular piece, or '' when it is not one we know.
  UI.drawCorner = function (kind, cells, width) {
    const col = Math.min(...cells.map(c => c % width)), row = Math.min(...cells.map(c => Math.floor(c / width)));
    const actual = cells.map(c => [c % width - col, Math.floor(c / width) - row]);
    const w = Math.max(...actual.map(c => c[0])) + 1, h = Math.max(...actual.map(c => c[1])) + 1;
    const shapes = kind === 'piano' ? [{ a: 3, b: 2, cells: PIANO_CELLS, draw: piano }]
      : [[2, 2], [3, 2], [2, 3], [4, 2], [2, 4]].map(([a, b]) => ({ a, b, cells: lCells(a, b), draw: () => L[kind] && L[kind](a, b) }));
    for (const s of shapes) {
      if (Math.min(s.a, s.b) !== Math.min(w, h) || Math.max(s.a, s.b) !== Math.max(w, h)) continue;
      const turn = fit(s.cells, s.a, s.b, actual, w, h);
      if (!turn || !s.draw()) continue;
      return `<g transform="translate(${(col + w / 2) * S} ${(row + h / 2) * S}) matrix(${turn.join(' ')} 0 0) translate(${-s.a * S / 2} ${-s.b * S / 2})">${s.draw()}</g>`;
    }
    return '';
  };
})();
