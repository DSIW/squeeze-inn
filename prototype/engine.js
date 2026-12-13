// Game rules for the Squeeze Inn prototype. No DOM access. See ../squeeze-inn.allium.
(function (root) {
  'use strict';

  const SIDES = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] };
  const MIN_ROOM = 4;
  const EMPTY_PENALTY = 3;

  // ---- shapes: rows of '#' (furniture), 'o' (clearance), '.' (nothing) ----
  function orient(rows, turns, mirrored) {
    let cells = [];
    rows.forEach((row, y) => [...row].forEach((ch, x) => {
      if (ch !== '.') cells.push({ x: mirrored ? -x : x, y, ch });
    }));
    for (let i = 0; i < turns % 4; i++) cells = cells.map(c => ({ x: -c.y, y: c.x, ch: c.ch }));
    const minX = Math.min(...cells.map(c => c.x));
    const minY = Math.min(...cells.map(c => c.y));
    return cells.map(c => ({ x: c.x - minX, y: c.y - minY, ch: c.ch }));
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

  const connected = (b, set) => set.size === 0 || flood(b, set.values().next().value, set).size === set.size;
  const minus = (a, ...others) => new Set([...a].filter(c => !others.some(o => o.has(c))));

  // ---- state (plain JSON, so it can be saved) ----
  function newGame() {
    return {
      status: 'door', room: 0, card: 0, frontDoor: null,
      pieces: [], rooms: [], witness: null, result: null,
    };
  }

  const roomCells = state => new Set(state.rooms.flatMap(r => r.cells));
  const doorOutsides = (b, state) => new Set(state.rooms.map(r => step(b, r.door.cell, r.door.side)));
  const piecesOfRoom = (state, room) => state.pieces.filter(p => p.room === room);

  // ---- space for later rooms ----
  function smallRooms(b, allowed) {
    const found = new Map();
    const grow = set => {
      if (set.length === MIN_ROOM) {
        found.set([...set].sort((x, y) => x - y).join(), [...set]);
        return;
      }
      for (const c of set) {
        for (const n of neighbours(b, c)) {
          if (allowed.has(n) && !set.includes(n) && n > set[0]) grow([...set, n]);
        }
      }
    };
    for (const c of allowed) grow([c]);
    return [...found.values()];
  }

  // Finds `count` minimal rooms that fit into the hallway while the rest stays
  // connected. Returns the rooms, or null. The search is capped, so it may say
  // no although an unusual arrangement exists.
  function reserve(b, hall, keep, front, count) {
    if (count === 0) return [];
    const fx = front % b.width, fy = Math.floor(front / b.width);
    const far = set => set.reduce((s, c) => s + Math.abs(c % b.width - fx) + Math.abs(Math.floor(c / b.width) - fy), 0);
    const candidates = smallRooms(b, minus(hall, keep)).sort((p, q) => far(q) - far(p));
    let budget = 4000;
    const search = (rest, chosen, from) => {
      if (chosen.length === count) return chosen;
      for (let i = from; i < candidates.length && budget > 0; i++) {
        const room = candidates[i];
        if (!room.every(c => rest.has(c))) continue;
        budget--;
        const left = minus(rest, new Set(room));
        if (!connected(b, left)) continue;
        const all = [...chosen, room];
        if (!all.every(r => r.some(c => neighbours(b, c).some(n => left.has(n))))) continue;
        const done = search(left, all, i + 1);
        if (done) return done;
      }
      return null;
    };
    return search(hall, [], 0);
  }

  // ---- room legality ----
  function shapeProblem(puzzle, state, cells, pieces) {
    const b = board(puzzle);
    const taken = roomCells(state);
    const front = state.frontDoor.cell;
    for (const c of cells) {
      if (!b.inside.has(c)) return 'The room leaves the flat.';
      if (taken.has(c)) return 'Rooms must not overlap.';
      if (c === front) return 'The square inside the front door belongs to the hallway.';
    }
    if (cells.size < MIN_ROOM) return `A room needs at least ${MIN_ROOM} squares.`;
    if (!connected(b, cells)) return 'A room must be one connected area.';
    for (const p of pieces) {
      if (![...p.cells, ...p.clear].every(c => cells.has(c))) {
        return `The ${p.name} and its free space must be inside the room.`;
      }
    }
    const hall = minus(b.inside, taken, cells);
    if (!connected(b, hall)) return 'These walls would cut the hallway in two.';
    for (const out of doorOutsides(b, state)) {
      if (!hall.has(out)) return 'These walls would block the door of an earlier room.';
    }
    return null;
  }

  function doorProblem(puzzle, state, cells, door, pieces) {
    const b = board(puzzle);
    const out = step(b, door.cell, door.side);
    const hall = minus(b.inside, roomCells(state), cells);
    if (!cells.has(door.cell) || out < 0 || !hall.has(out)) return 'The door must lead from the room into the hallway.';
    const furniture = new Set(pieces.flatMap(p => p.cells));
    if (furniture.has(door.cell)) return 'Furniture stands in the doorway.';
    const reached = flood(b, door.cell, minus(cells, furniture));
    for (const p of pieces) {
      if (!p.clear.every(c => reached.has(c))) return `You cannot reach the free space of the ${p.name} from the door.`;
      if (p.clear.length === 0 && !p.cells.some(c => neighbours(b, c).some(n => reached.has(n)))) {
        return `You cannot walk up to the ${p.name} from the door.`;
      }
    }
    return null;
  }

  const afterRoom = (state, cells, door) => ({
    ...state, rooms: [...state.rooms, { cells: [...cells], door }], room: state.room + 1, card: 0,
  });

  // True if, with this room closed, the next one can still be built. The search
  // is deterministic, so an accepted room stays acceptable.
  function laterRoomsFit(puzzle, state, cells, door) {
    if (state.room + 1 >= puzzle.rooms.length) return true;
    return findRoom(puzzle, afterRoom(state, cells, door), []) !== null;
  }

  function roomProblem(puzzle, state, cellList, door) {
    const cells = new Set(cellList);
    const pieces = piecesOfRoom(state, state.room);
    return shapeProblem(puzzle, state, cells, pieces)
      || doorProblem(puzzle, state, cells, door, pieces)
      || (laterRoomsFit(puzzle, state, cells, door) ? null : 'The remaining rooms would no longer fit.');
  }

  // ---- witness: one legal way to close the current room ----
  function random(seed) {
    return () => {
      seed = (seed * 48271) % 2147483647;
      return seed / 2147483647;
    };
  }

  function shuffle(list, rnd) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }

  function join(b, cells, allowed, rnd) {
    while (!connected(b, cells)) {
      const part = flood(b, cells.values().next().value, cells);
      const from = new Map([...part].map(c => [c, null]));
      const queue = shuffle([...part], rnd);
      let hit = null;
      for (let i = 0; i < queue.length && hit === null; i++) {
        for (const n of shuffle(neighbours(b, queue[i]), rnd)) {
          if (from.has(n) || !allowed.has(n)) continue;
          from.set(n, queue[i]);
          if (cells.has(n)) { hit = n; break; }
          queue.push(n);
        }
      }
      if (hit === null) return false;
      for (let c = hit; c !== null; c = from.get(c)) cells.add(c);
    }
    return true;
  }

  function findRoom(puzzle, state, pieces, tries = 60) {
    const b = board(puzzle);
    const front = state.frontDoor.cell;
    const allowed = minus(b.inside, roomCells(state), doorOutsides(b, state), new Set([front]));
    const required = new Set(pieces.flatMap(p => [...p.cells, ...p.clear]));
    if (![...required].every(c => allowed.has(c))) return null;
    const around = [...new Set(pieces.flatMap(p => p.cells.flatMap(c => neighbours(b, c))))].filter(c => allowed.has(c));
    const rnd = random(12345);
    const laterSeen = new Map();

    let spare = null;
    if (required.size === 0) {
      const hall = minus(b.inside, roomCells(state));
      const keep = doorOutsides(b, state);
      keep.add(front);
      spare = reserve(b, hall, keep, front, puzzle.rooms.length - state.room);
    }

    for (let t = 0; t < tries; t++) {
      const cells = new Set(required);
      if (t % 3 === 1) around.forEach(c => cells.add(c));
      if (t % 3 === 2) around.forEach(c => { if (rnd() < 0.5) cells.add(c); });
      if (spare && t < spare.length) spare[t].forEach(c => cells.add(c));
      if (cells.size === 0) cells.add([...allowed][Math.floor(rnd() * allowed.size)]);
      if (!join(b, cells, allowed, rnd)) continue;
      while (cells.size < MIN_ROOM) {
        const next = [...cells].flatMap(c => neighbours(b, c)).filter(n => allowed.has(n) && !cells.has(n));
        if (next.length === 0) break;
        cells.add(next[Math.floor(rnd() * next.length)]);
      }
      // Pockets cut off from the front door become part of the room.
      const hall = minus(b.inside, roomCells(state), cells);
      const main = flood(b, front, hall);
      for (const c of hall) if (!main.has(c) && allowed.has(c)) cells.add(c);

      if (shapeProblem(puzzle, state, cells, pieces)) continue;
      for (const cell of cells) {
        for (const side of Object.keys(SIDES)) {
          const door = { cell, side };
          if (doorProblem(puzzle, state, cells, door, pieces)) continue;
          const key = `${[...cells].sort((x, y) => x - y).join()}|${step(b, cell, side)}`;
          if (!laterSeen.has(key)) laterSeen.set(key, laterRoomsFit(puzzle, state, cells, door));
          if (laterSeen.get(key)) return { cells: [...cells], door };
        }
      }
    }
    return null;
  }

  // ---- actions: each returns { state } or { error } ----
  function placeFrontDoor(puzzle, state, cell, side) {
    const b = board(puzzle);
    if (state.status !== 'door') return { error: 'The front door is already placed.' };
    const out = step(b, cell, side);
    if (!b.inside.has(cell) || (out >= 0 && b.inside.has(out))) return { error: 'The front door goes into an outer wall.' };
    const next = { ...state, frontDoor: { cell, side }, status: 'furnishing' };
    next.witness = findRoom(puzzle, next, []);
    return next.witness ? { state: next } : { error: 'The rooms would not fit with the front door there.' };
  }

  function variant(puzzle, state, index) {
    return puzzle.rooms[state.room].cards[state.card][index];
  }

  // Cheap checks, usable for a hover preview.
  function pieceAt(puzzle, state, index, turns, mirrored, anchor) {
    const b = board(puzzle);
    const item = variant(puzzle, state, index);
    const ax = anchor % b.width, ay = Math.floor(anchor / b.width);
    const piece = { room: state.room, name: item.name, kind: item.kind, cells: [], clear: [] };
    const taken = roomCells(state);
    const furniture = new Set(state.pieces.flatMap(p => p.cells));
    const kept = new Set(state.pieces.flatMap(p => p.clear));
    let error = null;
    for (const { x, y, ch } of orient(item.shape, turns, mirrored)) {
      const cx = ax + x, cy = ay + y;
      const c = cy * b.width + cx;
      if (cx >= b.width || cy >= b.height || !b.inside.has(c)) { error = 'That does not fit inside the flat.'; continue; }
      (ch === '#' ? piece.cells : piece.clear).push(c);
      if (taken.has(c)) error = 'That space belongs to a finished room.';
      else if (c === state.frontDoor.cell) error = 'Keep the square inside the front door free.';
      else if (furniture.has(c)) error = 'Something already stands there.';
      else if (ch === '#' && kept.has(c)) error = 'That square has to stay free for another piece.';
    }
    return { piece, error };
  }

  function advance(puzzle, state) {
    return state.card + 1 >= puzzle.rooms[state.room].cards.length
      ? { ...state, status: 'closing' }
      : { ...state, card: state.card + 1 };
  }

  function place(puzzle, state, index, turns, mirrored, anchor) {
    if (state.status !== 'furnishing') return { error: 'No furniture can be placed now.' };
    const { piece, error } = pieceAt(puzzle, state, index, turns, mirrored, anchor);
    if (error) return { error };
    const pieces = [...state.pieces, piece];
    const witness = findRoom(puzzle, state, piecesOfRoom({ pieces }, state.room));
    if (!witness) return { error: 'No legal room could be drawn around that. Try another spot.' };
    return { state: advance(puzzle, { ...state, pieces, witness }) };
  }

  function skip(puzzle, state) {
    if (state.status !== 'furnishing') return { error: 'There is no card to skip.' };
    return { state: advance(puzzle, state) };
  }

  function metWishes(puzzle, state) {
    const b = board(puzzle);
    const distance = (p, q) => Math.min(...p.cells.flatMap(c => q.cells.map(d =>
      Math.abs(c % b.width - d % b.width) + Math.abs(Math.floor(c / b.width) - Math.floor(d / b.width)))));
    return puzzle.wishes.filter(w => {
      const mine = state.pieces.filter(p => p.kind === w.kind);
      if (w.type === 'at_least') return mine.length >= w.amount;
      if (w.type === 'in_room') return mine.some(p => puzzle.rooms[p.room].name === w.room);
      return mine.some(p => state.pieces.some(q => q.kind === w.other && distance(p, q) <= w.amount));
    });
  }

  function score(puzzle, state) {
    const squares = state.pieces.reduce((s, p) => s + p.cells.length, 0);
    const met = metWishes(puzzle, state);
    const bonus = met.reduce((s, w) => s + w.bonus, 0);
    const empty = state.rooms.filter((_, i) => piecesOfRoom(state, i).length === 0).length;
    return { squares, bonus, wishesMet: met.length, empty, total: Math.max(0, squares + bonus - empty * EMPTY_PENALTY) };
  }

  function closeRoom(puzzle, state, cells, door) {
    if (state.status !== 'closing') return { error: 'Finish the cards of this room first.' };
    const error = roomProblem(puzzle, state, cells, door);
    if (error) return { error };
    const next = { ...state, rooms: [...state.rooms, { cells: [...cells], door }] };
    if (next.rooms.length === puzzle.rooms.length) {
      next.status = 'finished';
      next.witness = null;
      next.result = score(puzzle, next);
    } else {
      next.room = state.room + 1;
      next.card = 0;
      next.status = 'furnishing';
      next.witness = findRoom(puzzle, next, []);
    }
    return { state: next };
  }

  const api = {
    SIDES, board, step, orient, newGame, variant, pieceAt, placeFrontDoor, place,
    skip, closeRoom, roomProblem, findRoom, score, metWishes,
  };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Engine = api;
})(this);
