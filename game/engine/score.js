// Scoring. No DOM.
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined';
  /* node:coverage ignore next */
  // Stryker disable next-line StringLiteral: require('./x.js') and require('./x') load the same module
  const need = n => (node ? require('./' + n + '.js') : root.Engine);
  const { unreachable } = need('reach');

  const { leftOutRoomPenalty: LEFT_OUT_PENALTY, pointsPerSquare } = need('config').CONFIG;

  // ---- score ----
  function score(puzzle, state) {
    const lost = new Set(unreachable(puzzle, state).map(u => u.piece));
    const count = list => list.reduce((s, p) => s + p.cells.length, 0);
    const squares = count(state.pieces.filter(p => !lost.has(p)));
    const notReachable = count(state.pieces.filter(p => lost.has(p)));
    const leftOut = state.leftOut.length;
    const raw = squares * pointsPerSquare - leftOut * LEFT_OUT_PENALTY;
    return { squares, notReachable, leftOut, total: Math.max(0, raw), floored: raw < 0 };
  }

  const api = { score };
  /* node:coverage ignore next 2 */
  if (node) module.exports = api;
  else root.Engine = Object.assign(root.Engine || {}, api);
})(this);
