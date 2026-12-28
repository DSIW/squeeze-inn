// Where a piece may stand: only the impossible is refused. No DOM.
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined';
  /* node:coverage ignore next */
  // Stryker disable next-line StringLiteral: require('./x.js') and require('./x') load the same module
  const need = n => (node ? require('./' + n + '.js') : root.Engine);
  const { board, orient, step } = need('geometry');
  const { variant } = need('state');

  // ---- placing: only the impossible is refused ----
  // The anchor square receives the first solid square of the piece.
  function pieceAt(puzzle, state, index, turns, anchor) {
    const b = board(puzzle);
    const item = variant(puzzle, state, index);
    const shape = orient(item.shape, turns);
    const handle = shape.find(c => c.ch === '#');
    // The shape and the turns stay with the piece, so it is always drawn the way it was placed.
    const piece = { room: state.room, card: state.card, name: item.name, shape: [...item.shape], turns, cells: [], clear: [] };
    const problems = [];
    // The hallway square in front of each finished room's door stays free.
    const doorFronts = new Map(state.rooms.map(r => [step(b, r.door.cell, r.door.side), r.room]));
    const report = (message, cell) => {
      let p = problems.find(q => q.message === message);
      if (!p) problems.push(p = { message, cells: [] });
      if (cell !== undefined) p.cells.push(cell);
    };
    for (const { x, y, ch } of shape) {
      const cx = (anchor % b.width) + x - handle.x;
      const cy = Math.floor(anchor / b.width) + y - handle.y;
      const c = cy * b.width + cx;
      // A square left or right of the flat wraps into the next row; above or below it is never inside.
      if (cx < 0 || cx >= b.width || !b.inside.has(c)) {
        report(`Part of the ${item.name} would be outside the flat.`);
        continue;
      }
      const solid = ch === '#';
      (solid ? piece.cells : piece.clear).push(c);
      const room = state.rooms.find(r => r.cells.includes(c));
      const under = state.pieces.find(p => p.cells.includes(c));
      const needs = solid && state.pieces.find(p => p.clear.includes(c));
      if (room) report(`That space belongs to the finished ${puzzle.rooms[room.room].name}.`, c);
      else if (c === state.frontDoor.cell) report('Keep the square inside the door free.', c);
      else if (doorFronts.has(c)) report(`Keep the square in front of the ${puzzle.rooms[doorFronts.get(c)].name} door free.`, c);
      else if (under) {
        report(solid ? `The ${under.name} already stands there.`
          : `The ${item.name} needs free space where the ${under.name} stands.`, c);
      } else if (needs) report(`The ${needs.name} needs that square free.`, c);
    }
    return { piece, problems };
  }

  const api = { pieceAt };
  /* node:coverage ignore next 2 */
  if (node) module.exports = api;
  else root.Engine = Object.assign(root.Engine || {}, api);
})(this);
