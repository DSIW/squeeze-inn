// Squares and shapes: turning a piece, the board grid, neighbours, flood fill. No DOM.
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined';

  const SIDES = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] };

  // ---- shapes: rows of '#' (furniture), 'o' (free square), '.' (nothing) ----
  // Cells come back in reading order, so the first '#' is the piece's handle.
  function orient(rows, turns) {
    let cells = [];
    rows.forEach((row, y) => [...row].forEach((ch, x) => {
      if (ch !== '.') cells.push({ x, y, ch });
    }));
    for (let i = 0; i < turns % 4; i++) cells = cells.map(c => ({ x: -c.y, y: c.x, ch: c.ch }));
    const minX = Math.min(...cells.map(c => c.x));
    const minY = Math.min(...cells.map(c => c.y));
    return cells.map(c => ({ x: c.x - minX, y: c.y - minY, ch: c.ch }))
      .sort((a, b) => a.y - b.y || a.x - b.x);
  }

  // ---- board ----
  // A cell is the number row * width + column.
  function board(puzzle) {
    const width = puzzle.outline[0].length;
    const inside = new Set();
    puzzle.outline.forEach((row, y) => [...row].forEach((ch, x) => {
      if (ch === '#') inside.add(y * width + x);
    }));
    return { width, height: puzzle.outline.length, inside };
  }

  function step(b, cell, side) {
    const [dx, dy] = SIDES[side];
    const x = (cell % b.width) + dx;
    const y = Math.floor(cell / b.width) + dy;
    if (x < 0 || y < 0 || x >= b.width || y >= b.height) return -1;
    return y * b.width + x;
  }

  const neighbours = (b, cell) => Object.keys(SIDES).map(s => step(b, cell, s)).filter(n => n >= 0);

  function flood(b, start, allowed) {
    const seen = new Set();
    if (!allowed.has(start)) return seen;
    seen.add(start);
    const queue = [start];
    for (const cell of queue) { // the loop also visits the squares pushed while it runs
      for (const n of neighbours(b, cell)) {
        if (allowed.has(n) && !seen.has(n)) { seen.add(n); queue.push(n); }
      }
    }
    return seen;
  }

  const minus = (a, ...others) => new Set([...a].filter(c => !others.some(o => o.has(c))));

  const api = { SIDES, orient, board, step, neighbours, flood, minus };
  /* node:coverage ignore next 2 */
  if (node) module.exports = api;
  else root.Engine = Object.assign(root.Engine || {}, api);
})(this);
