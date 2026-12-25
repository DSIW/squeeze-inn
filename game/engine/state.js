// Game state (plain JSON, so it can be saved) and what can be read from it. No DOM.
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined';
  /* node:coverage ignore next */
  // Stryker disable next-line StringLiteral: require('./x.js') and require('./x') load the same module
  const need = n => (node ? require('./' + n + '.js') : root.Engine);
  const { board } = need('geometry');

  // ---- state (plain JSON, so it can be saved) ----
  // A challenge without walls to draw starts inside its ready-made room.
  function newGame(puzzle) {
    const state = {
      status: 'door', room: 0, card: 0, frontDoor: null,
      pieces: [], rooms: [], leftOut: [], result: null,
    };
    if (puzzle.walls) return state;
    const [x, y] = puzzle.door.at;
    const cell = y * board(puzzle).width + x;
    return { ...state, status: 'furnishing', frontDoor: { cell, side: puzzle.door.side } };
  }

  const builtCells = state => new Set(state.rooms.flatMap(r => r.cells));
  const furnitureCells = pieces => new Set(pieces.flatMap(p => p.cells));
  const piecesOfRoom = (state, room) => state.pieces.filter(p => p.room === room);

  function variant(puzzle, state, index) {
    return puzzle.rooms[state.room].cards[state.card][index];
  }

  const api = { newGame, builtCells, furnitureCells, piecesOfRoom, variant };
  /* node:coverage ignore next 2 */
  if (node) module.exports = api;
  else root.Engine = Object.assign(root.Engine || {}, api);
})(this);
