// Reachability: only pieces with free squares need it. No DOM.
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined';
  /* node:coverage ignore next */
  // Stryker disable next-line StringLiteral: require('./x.js') and require('./x') load the same module
  const need = n => (node ? require('./' + n + '.js') : root.Engine);
  const { board, flood, minus } = need('geometry');
  const { builtCells, furnitureCells, piecesOfRoom } = need('state');

  // ---- reachability: only pieces with free squares need it ----
  // Returns one entry per piece of `pieces` whose free squares cannot all be
  // reached from `start` over the squares in `space` without furniture.
  function cutOff(b, space, start, pieces) {
    const reached = flood(b, start, minus(space, furnitureCells(pieces)));
    return pieces.filter(p => p.clear.length && !p.clear.every(c => reached.has(c)))
      .map(piece => ({ piece, cells: piece.clear.filter(c => !reached.has(c)) }));
  }

  // Final for built rooms (from their door), provisional for the current room
  // (from the front door).
  function unreachable(puzzle, state) {
    const b = board(puzzle);
    const found = [];
    state.rooms.forEach(r => {
      for (const u of cutOff(b, new Set(r.cells), r.door.cell, piecesOfRoom(state, r.room))) {
        found.push({ ...u, message: `The ${u.piece.name} cannot be reached from its room's door: 0 points.` });
      }
    });
    if (state.frontDoor && (state.status === 'furnishing' || state.status === 'closing')) {
      const open = minus(b.inside, builtCells(state));
      for (const u of cutOff(b, open, state.frontDoor.cell, piecesOfRoom(state, state.room))) {
        found.push({ ...u, message: `The ${u.piece.name} cannot be reached from the ${puzzle.walls ? 'front door yet' : 'door'}: it would score 0.` });
      }
    }
    return found;
  }

  const api = { cutOff, unreachable };
  /* node:coverage ignore next 2 */
  if (node) module.exports = api;
  else root.Engine = Object.assign(root.Engine || {}, api);
})(this);
