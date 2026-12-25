// Actions: each returns { state } or { error, cells }. No DOM.
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined';
  /* node:coverage ignore next */
  // Stryker disable next-line StringLiteral: require('./x.js') and require('./x') load the same module
  const need = n => (node ? require('./' + n + '.js') : root.Engine);
  const { board, step } = need('geometry');
  const { piecesOfRoom } = need('state');
  const { pieceAt } = need('placing');
  const { wallProblems, doorOptions } = need('walls');
  const { score } = need('score');

  // ---- actions: each returns { state } or { error, cells } ----
  function placeFrontDoor(puzzle, state, cell, side) {
    const b = board(puzzle);
    if (state.status !== 'door') return { error: 'The front door is already placed.' };
    const out = step(b, cell, side);
    if (!b.inside.has(cell) || b.inside.has(out)) return { error: 'The front door goes into an outer wall.' };
    return { state: { ...state, frontDoor: { cell, side }, status: 'furnishing' } };
  }

  // The current room is built or left out: go on, or finish.
  function nextRoom(puzzle, state) {
    if (state.room + 1 < puzzle.rooms.length) {
      return { ...state, room: state.room + 1, card: 0, status: 'furnishing' };
    }
    const done = { ...state, status: 'finished' };
    done.result = score(puzzle, done);
    return done;
  }

  function withoutRoom(puzzle, state) {
    return nextRoom(puzzle, {
      ...state,
      pieces: state.pieces.filter(p => p.room !== state.room),
      leftOut: [...state.leftOut, state.room],
    });
  }

  function advance(puzzle, state) {
    if (state.card + 1 < puzzle.rooms[state.room].cards.length) return { ...state, card: state.card + 1 };
    // A ready-made room waits for a last look, so the last card can be undone.
    if (!puzzle.walls) return { ...state, status: 'review' };
    if (!piecesOfRoom(state, state.room).length) return withoutRoom(puzzle, state);
    return { ...state, status: 'closing' };
  }

  function finish(puzzle, state) {
    if (state.status !== 'review') return { error: 'Finish the cards of this room first.' };
    if (!piecesOfRoom(state, state.room).length) return { state: withoutRoom(puzzle, state) };
    const whole = { room: state.room, cells: [...board(puzzle).inside], door: state.frontDoor };
    return { state: nextRoom(puzzle, { ...state, rooms: [...state.rooms, whole] }) };
  }

  function place(puzzle, state, index, turns, anchor) {
    if (state.status !== 'furnishing') return { error: 'No furniture can be placed now.' };
    const { piece, problems } = pieceAt(puzzle, state, index, turns, anchor);
    if (problems.length) {
      return { error: problems.map(p => p.message).join(' '), cells: problems.flatMap(p => p.cells) };
    }
    return { state: advance(puzzle, { ...state, pieces: [...state.pieces, piece] }) };
  }

  function skip(puzzle, state) {
    if (state.status !== 'furnishing') return { error: 'There is no card to skip.' };
    return { state: advance(puzzle, state) };
  }

  // Cards still to come, by number only: after the one on show in this room,
  // and in the rooms after it.
  function remaining(puzzle, state) {
    if (state.status === 'finished') return { here: 0, later: 0 };
    const cards = puzzle.rooms.map(r => r.cards.length);
    const later = cards.slice(state.room + 1).reduce((t, n) => t + n, 0);
    // (Once the cards of a room are used, the card number is the last one, so this is 0.)
    const here = state.status === 'door' ? cards[state.room] : cards[state.room] - state.card - 1;
    return { here, later };
  }

  const cardsDone = state => state.status === 'closing' || state.status === 'review';
  const canUndo = state => cardsDone(state) || (state.status === 'furnishing' && state.card > 0);

  // One card back within the current room, whether it was placed or skipped.
  function undo(puzzle, state) {
    if (!canUndo(state)) return { error: 'There is nothing to undo in this room.' };
    const card = cardsDone(state) ? state.card : state.card - 1;
    return {
      state: {
        ...state, card, status: 'furnishing',
        pieces: state.pieces.filter(p => !(p.room === state.room && p.card === card)),
      },
    };
  }

  function closeRoom(puzzle, state, cells, door) {
    if (state.status !== 'closing') return { error: 'Finish the cards of this room first.' };
    const problems = wallProblems(puzzle, state, cells);
    if (problems.length) {
      return { error: problems.map(p => p.message).join(' '), cells: problems.flatMap(p => p.cells) };
    }
    if (!doorOptions(puzzle, state, cells).some(d => d.cell === door.cell && d.side === door.side)) {
      return { error: 'The door must lead into the hallway from a square without furniture.' };
    }
    const rooms = [...state.rooms, { room: state.room, cells: [...cells], door }];
    return { state: nextRoom(puzzle, { ...state, rooms }) };
  }

  function leaveRoomOut(puzzle, state) {
    if (!puzzle.walls || state.status !== 'furnishing' && state.status !== 'closing') return { error: 'There is no room to leave out.' };
    return { state: withoutRoom(puzzle, state) };
  }

  const api = { placeFrontDoor, place, skip, undo, canUndo, finish, closeRoom, leaveRoomOut, remaining };
  /* node:coverage ignore next 2 */
  if (node) module.exports = api;
  else root.Engine = Object.assign(root.Engine || {}, api);
})(this);
