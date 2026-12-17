// Beam search for good games. Used to check that each challenge can be
// completed and mastered; it need not find the very best score.
const E = require('../engine/index.js');

function random(seed) {
  return () => (seed = (seed * 48271) % 2147483647) / 2147483647;
}

// A few different legal ways to close the current room.
function closings(c, state, rnd, tries = 160, limit = 10) {
  const b = E.board(c);
  const neighbours = cell => Object.keys(E.SIDES).map(s => E.step(b, cell, s)).filter(n => n >= 0);
  const taken = new Set(state.rooms.flatMap(r => r.cells));
  state.rooms.forEach(r => taken.add(E.step(b, r.door.cell, r.door.side)));
  taken.add(state.frontDoor.cell);
  const allowed = new Set([...b.inside].filter(x => !taken.has(x)));
  const required = state.pieces.filter(p => p.room === state.room).flatMap(p => [...p.cells, ...p.clear]);
  const found = [];
  const seen = new Set();
  for (let t = 0; t < tries && found.length < limit; t++) {
    const cells = new Set([required[0]]);
    // Join every required square by a randomised shortest path.
    for (const target of required) {
      if (cells.has(target)) continue;
      const from = new Map([...cells].map(x => [x, null]));
      const queue = [...cells].sort(() => rnd() - 0.5);
      for (let i = 0; i < queue.length && !from.has(target); i++) {
        for (const n of neighbours(queue[i]).sort(() => rnd() - 0.5)) {
          if (!from.has(n) && allowed.has(n)) { from.set(n, queue[i]); queue.push(n); }
        }
      }
      for (let x = target; x !== null && x !== undefined; x = from.get(x)) cells.add(x);
    }
    const extra = t % 3 === 0 ? 0 : 1 + Math.floor(rnd() * 5);
    for (let i = 0; i < 24 && (cells.size < 4 + extra || (i < extra)); i++) {
      const next = [...cells].flatMap(neighbours).filter(n => allowed.has(n) && !cells.has(n));
      if (next.length) cells.add(next[Math.floor(rnd() * next.length)]);
    }
    const key = [...cells].sort((x, y) => x - y).join();
    if (seen.has(key)) continue;
    seen.add(key);
    const doors = E.doorOptions(c, state, [...cells]).filter(d => !d.unreachable.length);
    if (doors.length) {
      const door = doors[Math.floor(rnd() * doors.length)];
      found.push({ type: 'close', cells: [...cells], door: { cell: door.cell, side: door.side } });
    }
  }
  return found;
}

function apply(c, state, a) {
  if (a.type === 'door') return E.placeFrontDoor(c, state, a.cell, a.side);
  if (a.type === 'place') return E.place(c, state, a.variant, a.turns, a.anchor);
  if (a.type === 'skip') return E.skip(c, state);
  if (a.type === 'finish') return E.finish(c, state);
  if (a.type === 'close') return E.closeRoom(c, state, a.cells, a.door);
  return E.leaveRoomOut(c, state);
}

// How promising a position is: points now, less the space it uses up.
function value(c, state) {
  const b = E.board(c);
  const lost = new Set(E.unreachable(c, state).map(u => u.piece));
  const squares = state.pieces.filter(p => !lost.has(p)).reduce((s, p) => s + p.cells.length, 0);
  const used = new Set(state.pieces.flatMap(p => [...p.cells, ...p.clear])).size
    + state.rooms.reduce((s, r) => s + r.cells.length, 0) * 0.3;
  // Furniture that touches walls or other furniture leaves room for more.
  let snug = 0;
  const filled = new Set(state.pieces.flatMap(p => p.cells));
  for (const cell of filled) {
    for (const s of Object.keys(E.SIDES)) {
      const n = E.step(b, cell, s);
      if (!b.inside.has(n) || filled.has(n)) snug++;
    }
  }
  return squares * 10 - used * 3 + snug - state.leftOut.length * 30;
}

function solve(c, { width = 80, seed = 1 } = {}) {
  const rnd = random(seed);
  const b = E.board(c);
  let beam = [{ state: E.newGame(c), actions: [] }];
  if (c.walls) {
    const doors = [...b.inside].flatMap(cell => Object.keys(E.SIDES)
      .filter(side => !b.inside.has(E.step(b, cell, side))).map(side => ({ type: 'door', cell, side })));
    beam = doors.map(a => ({ state: apply(c, E.newGame(c), a).state, actions: [a] }));
  }
  let best = null;
  while (beam.length) {
    const next = new Map();
    for (const node of beam) {
      const s = node.state;
      let actions;
      if (s.status === 'review') actions = [{ type: 'finish' }];
      else if (s.status === 'closing') actions = [...closings(c, s, rnd), { type: 'leave' }];
      else {
        actions = [{ type: 'skip' }];
        for (let variant = 0; variant < 2; variant++) {
          const shapes = new Set();
          for (let turns = 0; turns < 4; turns++) {
            const shape = JSON.stringify(E.orient(E.variant(c, s, variant).shape, turns));
            if (shapes.has(shape)) continue;
            shapes.add(shape);
            for (const anchor of b.inside) actions.push({ type: 'place', variant, turns, anchor });
          }
        }
      }
      for (const a of actions) {
        const result = apply(c, s, a);
        if (!result.state) continue;
        const child = { state: result.state, actions: [...node.actions, a] };
        if (child.state.status === 'finished') {
          if (!best || child.state.result.total > best.state.result.total) best = child;
          continue;
        }
        const t = child.state;
        const key = JSON.stringify([t.frontDoor, t.room, t.card, t.status, t.leftOut,
          t.pieces.map(p => p.cells.join()).sort(), t.rooms.map(r => r.cells.slice().sort().join())]);
        next.set(key, child);
      }
    }
    // A little noise keeps the beam from filling up with near-identical games.
    beam = [...next.values()].map(n => ({ ...n, rank: value(c, n.state) + rnd() * 8 }))
      .sort((x, y) => y.rank - x.rank).slice(0, width);
  }
  return best;
}

module.exports = { solve, apply, closings, random };
