// Room walls and doors: what makes marked squares an illegal room. No DOM.
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined';
  /* node:coverage ignore next */
  // Stryker disable next-line StringLiteral: require('./x.js') and require('./x') load the same module
  const need = n => (node ? require('./' + n + '.js') : root.Engine);
  const { SIDES, board, step, flood, minus } = need('geometry');
  const { builtCells, furnitureCells, piecesOfRoom } = need('state');
  const { cutOff } = need('reach');

  const MIN_ROOM = need('config').CONFIG.minimumRoomSquares;

  // ---- walls ----
  // Everything that makes the marked squares an illegal room.
  function wallProblems(puzzle, state, cellList) {
    const b = board(puzzle);
    const cells = new Set(cellList);
    const problems = [];
    const report = (message, list = []) => { problems.push({ message, cells: list }); };
    const list = [...cells];
    const built = builtCells(state);
    const front = state.frontDoor.cell;

    if (list.length < MIN_ROOM) report(`A room needs at least ${MIN_ROOM} squares; you have marked ${list.length}.`);
    const overlap = list.filter(c => built.has(c));
    if (overlap.length) report('Rooms must not overlap.', overlap);
    if (cells.has(front)) report('The square inside the front door belongs to the hallway.', [front]);
    for (const p of piecesOfRoom(state, state.room)) {
      const missing = [...p.cells, ...p.clear].filter(c => !cells.has(c));
      if (missing.length) report(`Include the whole ${p.name} and its free space in the room.`, missing);
    }
    // (With no squares marked there is nothing apart; the minimum above has already reported it.)
    const apart = minus(cells, flood(b, list[0], cells));
    if (apart.size) report('A room must be one connected area.', [...apart]);
    const hall = minus(b.inside, built, cells);
    if (!cells.has(front)) {
      const main = flood(b, front, hall);
      const lost = [...hall].filter(c => !main.has(c));
      if (lost.length) report('These walls cut part of the hallway off from the front door. Mark those squares too, or leave a way through.', lost);
      for (const r of state.rooms) {
        const out = step(b, r.door.cell, r.door.side);
        if (cells.has(out)) report(`These walls block the door of the ${puzzle.rooms[r.room].name}.`, [out]);
      }
    }
    return problems;
  }

  // Every door the marked room may have, with the pieces that would not score.
  function doorOptions(puzzle, state, cellList) {
    if (wallProblems(puzzle, state, cellList).length) return [];
    const b = board(puzzle);
    const cells = new Set(cellList);
    const hall = minus(b.inside, builtCells(state), cells);
    const pieces = piecesOfRoom(state, state.room);
    const furniture = furnitureCells(pieces);
    const options = [];
    for (const cell of cells) {
      if (furniture.has(cell)) continue;
      for (const side of Object.keys(SIDES)) {
        if (!hall.has(step(b, cell, side))) continue;
        options.push({ cell, side, unreachable: cutOff(b, cells, cell, pieces).map(u => u.piece.name) });
      }
    }
    return options;
  }

  const api = { wallProblems, doorOptions };
  /* node:coverage ignore next 2 */
  if (node) module.exports = api;
  else root.Engine = Object.assign(root.Engine || {}, api);
})(this);
