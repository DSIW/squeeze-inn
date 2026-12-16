// Game rules for Squeeze Inn. No DOM access. See ../squeeze-inn.allium.
(function (root) {
  'use strict';

  const SIDES = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] };
  const MIN_ROOM = 4;
  const LEFT_OUT_PENALTY = 3;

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
    for (let i = 0; i < queue.length; i++) {
      for (const n of neighbours(b, queue[i])) {
        if (allowed.has(n) && !seen.has(n)) { seen.add(n); queue.push(n); }
      }
    }
    return seen;
  }

  const minus = (a, ...others) => new Set([...a].filter(c => !others.some(o => o.has(c))));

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

  // ---- placing: only the impossible is refused ----
  // The anchor square receives the first solid square of the piece.
  function pieceAt(puzzle, state, index, turns, anchor) {
    const b = board(puzzle);
    const item = variant(puzzle, state, index);
    const shape = orient(item.shape, turns);
    const handle = shape.find(c => c.ch === '#');
    const piece = { room: state.room, card: state.card, name: item.name, cells: [], clear: [] };
    const problems = [];
    const report = (message, cell) => {
      let p = problems.find(q => q.message === message);
      if (!p) problems.push(p = { message, cells: [] });
      if (cell !== undefined) p.cells.push(cell);
    };
    for (const { x, y, ch } of shape) {
      const cx = (anchor % b.width) + x - handle.x;
      const cy = Math.floor(anchor / b.width) + y - handle.y;
      const c = cy * b.width + cx;
      if (cx < 0 || cy < 0 || cx >= b.width || cy >= b.height || !b.inside.has(c)) {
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
      else if (under) {
        report(solid ? `The ${under.name} already stands there.`
          : `The ${item.name} needs free space where the ${under.name} stands.`, c);
      } else if (needs) report(`The ${needs.name} needs that square free.`, c);
    }
    return { piece, problems };
  }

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

  // ---- walls ----
  // Everything that makes the marked squares an illegal room.
  function wallProblems(puzzle, state, cellList) {
    const b = board(puzzle);
    const cells = new Set(cellList);
    const problems = [];
    const report = (message, list = []) => { if (message) problems.push({ message, cells: list }); };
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
    if (list.length) {
      const apart = minus(cells, flood(b, list[0], cells));
      if (apart.size) report('A room must be one connected area.', [...apart]);
    }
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

  // ---- score ----
  function score(puzzle, state) {
    const lost = new Set(unreachable(puzzle, state).map(u => u.piece));
    const count = list => list.reduce((s, p) => s + p.cells.length, 0);
    const squares = count(state.pieces.filter(p => !lost.has(p)));
    const notReachable = count(state.pieces.filter(p => lost.has(p)));
    const leftOut = state.leftOut.length;
    return { squares, notReachable, leftOut, total: Math.max(0, squares - leftOut * LEFT_OUT_PENALTY) };
  }

  // ---- actions: each returns { state } or { error, cells } ----
  function placeFrontDoor(puzzle, state, cell, side) {
    const b = board(puzzle);
    if (state.status !== 'door') return { error: 'The front door is already placed.' };
    const out = step(b, cell, side);
    if (!b.inside.has(cell) || (out >= 0 && b.inside.has(out))) return { error: 'The front door goes into an outer wall.' };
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
    const here = state.status === 'door' ? cards[state.room]
      : state.status === 'furnishing' ? cards[state.room] - state.card - 1 : 0;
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

  const api = {
    SIDES, board, step, orient, newGame, variant, pieceAt, unreachable, wallProblems, doorOptions,
    score, placeFrontDoor, place, skip, canUndo, undo, finish, closeRoom, leaveRoomOut, remaining,
  };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Engine = api;
})(this);
