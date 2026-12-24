// The actions of a game, one by one: what they change and what they say when refused.
const test = require('node:test');
const assert = require('node:assert');
const E = require('../engine/index.js');
const { list } = require('../challenges.js');

const f = (name, ...shape) => ({ name, shape });
const walled = {
  walls: true,
  outline: ['######', '######', '######', '######'],
  rooms: [
    { name: 'A', cards: [[f('sofa', '##', 'oo'), f('chair', '#', 'o')], [f('plant', '#'), f('big plant', '##')]] },
    { name: 'B', cards: [[f('sofa', '##', 'oo'), f('chair', '#', 'o')]] },
  ],
};
const t = (x, y) => y * 6 + x;
const ok = result => { assert.strictEqual(result.error, undefined); return result.state; };
const doorGame = () => E.newGame(walled);
const furnishing = () => ok(E.placeFrontDoor(walled, doorGame(), 0, 'w'));
const roomA = [t(4, 2), t(5, 2), t(4, 3), t(5, 3)];
// Room A built (sofa placed, second card skipped), room B ready for its card.
const inRoomB = () => {
  let s = ok(E.place(walled, furnishing(), 0, 0, t(4, 2)));
  s = ok(E.skip(walled, s));
  return ok(E.closeRoom(walled, s, roomA, { cell: t(4, 3), side: 'w' }));
};
const closingA = () => ok(E.skip(walled, ok(E.place(walled, furnishing(), 0, 0, t(4, 2)))));

test('the front door goes into an outer wall square, facing out', () => {
  assert.strictEqual(E.placeFrontDoor(walled, doorGame(), t(0, 0), 'n').error, undefined);
  assert.strictEqual(E.placeFrontDoor(walled, doorGame(), t(5, 2), 'e').error, undefined);
  assert.match(E.placeFrontDoor(walled, doorGame(), t(2, 2), 'n').error, /goes into an outer wall/);
  assert.match(E.placeFrontDoor(walled, doorGame(), t(0, 1), 'e').error, /goes into an outer wall/);
});

test('a refused placing says every reason, in one sentence, and names the squares', () => {
  const s = furnishing();
  assert.deepStrictEqual(E.place(walled, s, 0, 0, t(5, 0)), { error: 'Part of the sofa would be outside the flat.', cells: [] });
  assert.deepStrictEqual(E.place(walled, s, 1, 0, t(0, 0)), { error: 'Keep the square inside the door free.', cells: [t(0, 0)] });
  // Turned a quarter at the corner: part outside, and the first square on the front door square.
  assert.deepStrictEqual(E.place(walled, s, 0, 1, t(0, 0)), {
    error: 'Part of the sofa would be outside the flat. Keep the square inside the door free.',
    cells: [t(0, 0)],
  });
});

test('what is left of a card is counted: cards here and cards in later rooms', () => {
  assert.deepStrictEqual(E.remaining(walled, doorGame()), { here: 2, later: 1 });
  assert.deepStrictEqual(E.remaining(walled, furnishing()), { here: 1, later: 1 });
  const second = ok(E.skip(walled, furnishing()));
  assert.deepStrictEqual(E.remaining(walled, second), { here: 0, later: 1 });
  assert.deepStrictEqual(E.remaining(walled, closingA()), { here: 0, later: 1 });
  assert.deepStrictEqual(E.remaining(walled, inRoomB()), { here: 0, later: 0 });
  const box = list.find(c => c.id === 'box-room');
  let over = E.newGame(box);
  for (let i = 0; i < box.rooms[0].cards.length; i++) over = ok(E.skip(box, over));
  assert.deepStrictEqual(E.remaining(box, over), { here: 0, later: 0 });
  assert.deepStrictEqual(E.remaining(box, ok(E.finish(box, over))), { here: 0, later: 0 });
});

test('closing a room needs the right door: both the square and the side', () => {
  const s = closingA();
  const options = E.doorOptions(walled, s, roomA);
  const good = options[0];
  const other = options.find(o => o.cell !== good.cell && o.side !== good.side);
  const sameCell = options.find(o => o.cell === good.cell && o.side !== good.side);
  const sameSide = options.find(o => o.side === good.side && o.cell !== good.cell);
  for (const d of [other, sameCell, sameSide].filter(Boolean)) assert.strictEqual(E.closeRoom(walled, s, roomA, d).error, undefined, JSON.stringify(d));
  assert.match(E.closeRoom(walled, s, roomA, { cell: good.cell, side: good.side === 'n' ? 's' : 'n' }).error, /door must lead into the hallway/);
  assert.match(E.closeRoom(walled, s, roomA, { cell: t(0, 3), side: good.side }).error, /door must lead into the hallway/);
  assert.match(E.closeRoom(walled, s, roomA, { cell: t(0, 3), side: 'w' }).error, /door must lead into the hallway/);
  assert.strictEqual(E.closeRoom(walled, s, roomA, good).error, undefined);
});

test('leaving a room out removes its pieces, keeps the others, and notes the room', () => {
  let s = ok(E.place(walled, inRoomB(), 0, 0, t(1, 1)));
  assert.strictEqual(s.status, 'closing');
  const left = ok(E.leaveRoomOut(walled, s));
  assert.deepStrictEqual(left.leftOut, [1]);
  assert.deepStrictEqual(left.pieces.map(p => p.room), [0]);
  assert.strictEqual(left.status, 'finished');
});

test('a room can be left out while furnishing or closing, not before the door, not afterwards', () => {
  assert.strictEqual(E.leaveRoomOut(walled, furnishing()).error, undefined);
  assert.strictEqual(E.leaveRoomOut(walled, closingA()).error, undefined);
  assert.match(E.leaveRoomOut(walled, doorGame()).error, /no room to leave out/);
  const finished = ok(E.leaveRoomOut(walled, inRoomB()));
  assert.match(E.leaveRoomOut(walled, finished).error, /no room to leave out/);
  assert.match(E.leaveRoomOut(list[0], E.newGame(list[0])).error, /no room to leave out/);
});

test('a ready-made room with nothing placed is left out when looked over', () => {
  const box = list.find(c => c.id === 'box-room');
  let s = E.newGame(box);
  for (let i = 0; i < box.rooms[0].cards.length; i++) s = ok(E.skip(box, s));
  assert.strictEqual(s.status, 'review');
  const done = ok(E.finish(box, s));
  assert.deepStrictEqual(done.leftOut, [0]);
  assert.strictEqual(done.status, 'finished');
});

test('looking a ready-made room over turns it into one built room with the front door', () => {
  const box = list.find(c => c.id === 'box-room');
  const anchor = [...Array(box.outline.length * box.outline[0].length).keys()].find(a => !E.place(box, E.newGame(box), 0, 0, a).error);
  let s = ok(E.place(box, E.newGame(box), 0, 0, anchor));
  for (let i = 1; i < box.rooms[0].cards.length; i++) s = ok(E.skip(box, s));
  const done = ok(E.finish(box, s));
  assert.strictEqual(done.rooms.length, 1);
  assert.strictEqual(done.rooms[0].cells.length, box.outline.join('').split('#').length - 1);
  assert.deepStrictEqual(done.rooms[0].door, done.frontDoor);
  assert.strictEqual(done.status, 'finished');
});

test('a refused room says every wall problem, in one sentence, and names every square', () => {
  assert.deepStrictEqual(E.closeRoom(walled, closingA(), [t(0, 0), t(1, 0)], { cell: t(0, 0), side: 'w' }), {
    error: 'A room needs at least 4 squares; you have marked 2. The square inside the front door belongs to the hallway. '
      + 'Include the whole sofa and its free space in the room.',
    cells: [t(0, 0), t(4, 2), t(5, 2), t(4, 3), t(5, 3)],
  });
});

test('after the last room is left out nothing is left to come, whatever card it was on', () => {
  const one = { walls: true, outline: walled.outline, rooms: [{ name: 'A', cards: walled.rooms[0].cards }] };
  const left = ok(E.leaveRoomOut(one, ok(E.placeFrontDoor(one, E.newGame(one), 0, 'w'))));
  assert.strictEqual(left.status, 'finished');
  assert.deepStrictEqual(E.remaining(one, left), { here: 0, later: 0 });
});
