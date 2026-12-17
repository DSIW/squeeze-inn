// How tight a flat is, judged by a finished game: how many squares nobody uses
// and whether a card that was skipped could still be placed. Used by the tests
// and by find-solutions.js.
const E = require('../engine/index.js');

const furnitureSquares = f => f.shape.join('').split('#').length - 1;

// The most points the cards could give if every larger piece fit and scored.
function ceiling(c) {
  return c.rooms.reduce((t, r) => t + r.cards.reduce((u, card) => u + Math.max(...card.map(furnitureSquares)), 0), 0);
}

// Spare squares allowed: a hallway and the odd gap, three per room.
const allowedSpare = c => E.CONFIG.spareSquaresPerRoom * c.rooms.length;

// Hallway squares that are not needed to walk from the front door to every
// room door: whatever the shortest walks do not cross.
function wastedHallway(c, state) {
  const b = E.board(c);
  const rooms = new Set(state.rooms.flatMap(r => r.cells));
  const hall = new Set([...b.inside].filter(x => !rooms.has(x)));
  const from = new Map([[state.frontDoor.cell, null]]);
  const queue = [state.frontDoor.cell];
  for (let i = 0; i < queue.length; i++) {
    for (const side of Object.keys(E.SIDES)) {
      const n = E.step(b, queue[i], side);
      if (hall.has(n) && !from.has(n)) { from.set(n, queue[i]); queue.push(n); }
    }
  }
  const needed = new Set([state.frontDoor.cell]);
  for (const r of state.rooms) {
    for (let x = E.step(b, r.door.cell, r.door.side); x !== null && x !== undefined; x = from.get(x)) needed.add(x);
  }
  return hall.size - needed.size;
}

// Squares nobody uses: room squares without furniture or free squares, and
// (when walls are drawn) hallway beyond the walks to the doors.
function spareSquares(c, state) {
  const used = new Set(state.pieces.flatMap(p => [...p.cells, ...p.clear]));
  if (!c.walls) return E.board(c).inside.size - used.size;
  const rooms = state.rooms.flatMap(r => r.cells);
  return rooms.filter(x => !used.has(x)).length + wastedHallway(c, state);
}

function measure(c, state) {
  const b = E.board(c);
  const spare = spareSquares(c, state);
  const before = E.score(c, state).total;
  const addable = [];
  c.rooms.forEach((room, r) => {
    if (state.leftOut.includes(r)) return;
    const own = new Set(c.walls ? state.rooms.find(x => x.room === r).cells : b.inside);
    room.cards.forEach((card, k) => {
      if (state.pieces.some(p => p.room === r && p.card === k)) return;
      const probe = { ...state, room: r, card: k, status: 'furnishing' };
      const fits = [0, 1].some(v => [0, 1, 2, 3].some(turns => [...b.inside].some(anchor => {
        const { piece, problems } = E.pieceAt(c, probe, v, turns, anchor);
        return !problems.length
          && [...piece.cells, ...piece.clear].every(x => own.has(x))
          && E.score(c, { ...state, pieces: [...state.pieces, piece] }).total > before;
      })));
      if (fits) addable.push({ room: r, card: k });
    });
  });
  return { area: b.inside.size, spare, addable, score: before, ceiling: ceiling(c) };
}

module.exports = { measure, ceiling, allowedSpare };
