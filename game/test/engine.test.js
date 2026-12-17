const test = require('node:test');
const assert = require('node:assert');
const E = require('../engine/index.js');
const puzzle = require('./fixture.js');

const b = E.board(puzzle);
const at = (x, y) => y * b.width + x;
const start = () => E.placeFrontDoor(puzzle, E.newGame(puzzle), at(0, 0), 'w').state;
const ok = result => { assert.strictEqual(result.error, undefined); return result.state; };
const skips = (state, n) => { for (let i = 0; i < n; i++) state = ok(E.skip(puzzle, state)); return state; };

// A small flat for exact cases: one room, a 2x1 sofa with free squares, a plant.
const f = (name, ...shape) => ({ name, shape });
const tiny = {
  walls: true,
  outline: ['######', '######', '######', '######'],
  rooms: [{ name: 'Room', cards: [
    [f('sofa', '##', 'oo'), f('chair', '#', 'o')],
    [f('plant', '#'), f('big plant', '##')],
    [f('shelf', '#'), f('long shelf', '###')],
  ] }],
};
const tinyStart = () => E.placeFrontDoor(tiny, E.newGame(tiny), 0, 'w').state;
const t = (x, y) => y * 6 + x;

test('front door must be in an outer wall', () => {
  assert.ok(E.placeFrontDoor(puzzle, E.newGame(puzzle), at(4, 3), 'n').error);
  assert.ok(start());
});

test('turning keeps the number of squares', () => {
  for (let turns = 0; turns < 4; turns++) assert.strictEqual(E.orient(['###', '#o.'], turns).length, 5);
});

test('the tapped square is part of the piece, also after turning', () => {
  for (let turns = 0; turns < 4; turns++) {
    const { piece } = E.pieceAt(puzzle, start(), 1, turns, at(5, 4));
    assert.ok(piece.cells.includes(at(5, 4)), `turns ${turns}`);
  }
});

test('refusals name the cause and the squares', () => {
  assert.match(E.place(puzzle, start(), 0, 0, at(0, 0)).error, /inside the door free/);
  assert.match(E.place(puzzle, start(), 0, 0, at(10, 0)).error, /long sofa would be outside/);
  const s = ok(E.place(tiny, tinyStart(), 0, 0, t(2, 1)));
  const onSofa = E.place(tiny, s, 0, 0, t(2, 1));
  assert.match(onSofa.error, /sofa already stands there/);
  assert.deepStrictEqual(onSofa.cells, [t(2, 1)]);
  assert.match(E.place(tiny, s, 0, 0, t(2, 2)).error, /sofa needs that square free/);
});

test('an unreachable piece with free squares is accepted and scores nothing', () => {
  // Sofa in the lower right corner, free squares above it, then walled in.
  let s = ok(E.place(tiny, tinyStart(), 0, 2, t(4, 3)));
  assert.strictEqual(E.unreachable(tiny, s).length, 0);
  s = ok(E.place(tiny, s, 1, 0, t(2, 2)));   // big plant on (2,2) (3,2)
  s = ok(E.place(tiny, s, 1, 0, t(3, 1)));   // long shelf on (3,1) (4,1) (5,1)
  assert.strictEqual(s.status, 'closing');
  const [lost] = E.unreachable(tiny, s);
  assert.strictEqual(lost.piece.name, 'sofa');
  assert.match(lost.message, /cannot be reached/);
  assert.strictEqual(E.score(tiny, s).squares, 5);
  assert.strictEqual(E.score(tiny, s).notReachable, 2);
});

test('pieces without free squares score even when boxed in', () => {
  let s = skips(tinyStart(), 1);
  s = ok(E.place(tiny, s, 0, 0, t(5, 3)));   // plant in the corner
  s = ok(E.place(tiny, s, 0, 0, t(4, 3)));   // shelf beside it
  assert.strictEqual(E.unreachable(tiny, s).length, 0);
  assert.strictEqual(E.score(tiny, s).squares, 2);
});

test('undo steps back one card, placed or skipped, within the room', () => {
  let s = start();
  assert.ok(E.undo(puzzle, s).error);
  s = ok(E.place(puzzle, s, 0, 0, at(7, 7)));
  s = skips(s, 3);
  assert.strictEqual(s.status, 'closing');
  s = ok(E.undo(puzzle, s));
  assert.deepStrictEqual([s.status, s.card, s.pieces.length], ['furnishing', 3, 1]);
  for (let i = 0; i < 3; i++) s = ok(E.undo(puzzle, s));
  assert.deepStrictEqual([s.card, s.pieces.length], [0, 0]);
  assert.ok(E.undo(puzzle, s).error);
});

test('a room with nothing in it is left out', () => {
  const s = skips(start(), 4);
  assert.deepStrictEqual([s.room, s.leftOut, s.status], [1, [0], 'furnishing']);
});

test('leaving a room out removes its pieces', () => {
  let s = ok(E.place(puzzle, start(), 0, 0, at(7, 7)));
  s = ok(E.leaveRoomOut(puzzle, s));
  assert.deepStrictEqual([s.room, s.pieces.length, s.leftOut], [1, 0, [0]]);
});

test('a game with nothing placed scores zero, never less', () => {
  const s = skips(start(), 12);
  assert.strictEqual(s.status, 'finished');
  assert.deepStrictEqual([s.result.leftOut, s.result.total], [3, 0]);
});

test('walls that cut the hallway are explained with the lost squares', () => {
  const s = ok(E.place(tiny, skips(tinyStart(), 2), 0, 0, t(3, 0)));
  const wall = [t(3, 0), t(3, 1), t(3, 2), t(3, 3)];
  const [problem] = E.wallProblems(tiny, s, wall);
  assert.match(problem.message, /cut part of the hallway off/);
  assert.strictEqual(problem.cells.length, 8);
  assert.deepStrictEqual(E.doorOptions(tiny, s, wall), []);
});

test('only allowed doors are offered and the room can be closed with one', () => {
  const s = ok(E.place(tiny, skips(tinyStart(), 2), 0, 0, t(5, 3)));
  const cells = [t(4, 2), t(5, 2), t(4, 3), t(5, 3)];
  const doors = E.doorOptions(tiny, s, cells);
  assert.ok(doors.length > 0);
  assert.ok(doors.every(d => d.cell !== t(5, 3)), 'no door where furniture stands');
  assert.strictEqual(ok(E.closeRoom(tiny, s, cells, doors[0])).status, 'finished');
});

// Without a look-ahead, a room may become impossible; leaving it out must
// always get the player to the end.
test('random games can always be finished', () => {
  let seed = 99;
  const rnd = n => { seed = (seed * 48271) % 2147483647; return seed % n; };
  const cells = [...b.inside];
  for (let game = 0; game < 50; game++) {
    let s = null;
    while (!s) s = E.placeFrontDoor(puzzle, E.newGame(puzzle), cells[rnd(cells.length)], 'nesw'[rnd(4)]).state;
    let actions = 0;
    while (s.status !== 'finished') {
      assert.ok(++actions < 30, `game ${game} does not end`);
      if (s.status === 'closing') {
        const marked = s.pieces.filter(p => p.room === s.room).flatMap(p => [...p.cells, ...p.clear]);
        const [door] = E.doorOptions(puzzle, s, [...new Set(marked)]);
        s = ok(door ? E.closeRoom(puzzle, s, [...new Set(marked)], door) : E.leaveRoomOut(puzzle, s));
        continue;
      }
      let next = null;
      for (let i = 0; i < 20 && !next; i++) next = E.place(puzzle, s, rnd(2), rnd(4), cells[rnd(cells.length)]).state;
      s = next || ok(E.skip(puzzle, s));
    }
    assert.ok(s.result.total >= 0);
  }
});

// ---- the challenges ----
const { levels, list } = require('../challenges.js');
const { apply } = require('./solver.js');
const solutions = require('./solutions.json');

test('there are two challenges for each of the five levels', () => {
  assert.deepStrictEqual(list.map(c => c.level), [1, 1, 2, 2, 3, 3, 4, 4, 5, 5]);
  assert.strictEqual(levels.length, 5);
  assert.strictEqual(new Set(list.map(c => c.id)).size, list.length);
});

test('levels 1 and 2 are ready-made rooms; later levels draw walls', () => {
  for (const c of list) {
    assert.strictEqual(c.walls, c.level > 2, c.id);
    const free = c.rooms.some(r => r.cards.flat().some(f => f.shape.join('').includes('o')));
    assert.strictEqual(free, c.level > 1, `${c.id}: free squares start at level 2`);
    assert.strictEqual(c.rooms.length, [1, 1, 1, 2, 3][c.level - 1], c.id);
  }
});

// Each challenge is proven solvable: a recorded game builds every room and
// reaches the master score. Re-record with test/find-solutions.js.
for (const c of list) {
  test(`${c.id} can be mastered`, () => {
    assert.ok(c.complete < c.master);
    let s = E.newGame(c);
    for (const action of solutions[c.id].actions) s = ok(apply(c, s, action));
    assert.strictEqual(s.status, 'finished');
    assert.deepStrictEqual(s.leftOut, []);
    assert.ok(s.result.total >= c.master, `${s.result.total} < ${c.master}`);
  });
}

test('from level 2 on, everything but decoration needs access', () => {
  const decoration = ['plant', 'tall plant', 'plant corner', 'herb pot', 'globe', 'big rug chest',
    'cat bed', 'cat tree', 'speaker', 'offcuts'];
  for (const c of list.filter(c => c.level > 1)) {
    for (const f of c.rooms.flatMap(r => r.cards.flat())) {
      assert.strictEqual(f.shape.join('').includes('o'), !decoration.includes(f.name), `${c.id}: ${f.name}`);
    }
  }
});

test('a ready-made room can be undone after its last card, until it is finished', () => {
  const c = list[0];
  let s = E.newGame(c);
  assert.strictEqual(s.status, 'furnishing');
  assert.ok(E.leaveRoomOut(c, s).error);
  for (let i = 0; i < 4; i++) s = ok(E.skip(c, s));
  assert.strictEqual(s.status, 'review');
  assert.ok(E.leaveRoomOut(c, s).error);
  const back = ok(E.undo(c, s));
  assert.deepStrictEqual([back.status, back.card], ['furnishing', 3]);
  s = ok(E.finish(c, s));
  assert.deepStrictEqual([s.status, s.result.total], ['finished', 0]);
  assert.ok(E.undo(c, s).error);
});
