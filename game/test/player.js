// A player that makes legal moves from a seed, and the facts that must hold
// in every position. Same seed, same game: the tests never depend on luck.
const E = require('../engine/index.js');
const { apply, closings, random } = require('./solver.js');

// Plays one whole game. Returns every step with the state before and after.
function randomGame(c, seed) {
  const rnd = random(seed);
  const pick = list => list[Math.floor(rnd() * list.length)];
  const b = E.board(c);
  const outer = [...b.inside].flatMap(cell => Object.keys(E.SIDES)
    .filter(side => !b.inside.has(E.step(b, cell, side))).map(side => ({ type: 'door', cell, side })));
  const inside = [...b.inside];
  let state = E.newGame(c);
  const steps = [];
  while (state.status !== 'finished') {
    if (steps.length > 200) throw new Error(`${c.id} seed ${seed} does not end`);
    let action;
    if (state.status === 'door') action = pick(outer);
    else if (state.status === 'review') action = { type: 'finish' };
    else if (state.status === 'closing') action = pick([...closings(c, state, rnd), { type: 'leave' }]);
    else if (rnd() < 0.2) action = { type: 'skip' };
    else {
      const turns = Math.floor(rnd() * 4), variant = Math.floor(rnd() * 2);
      // A few tries for a legal square; the engine decides what is legal.
      const options = Array.from({ length: 40 }, () => ({ type: 'place', variant, turns, anchor: pick(inside) }));
      action = options.find(a => apply(c, state, a).state) || { type: 'skip' };
    }
    const result = apply(c, state, action);
    if (!result.state) throw new Error(`${c.id} seed ${seed}: ${JSON.stringify(action)} refused: ${result.error}`);
    steps.push({ action, before: state, after: result.state });
    state = result.state;
  }
  return { steps, state };
}

// Everything that must be true of any position; returns the broken facts.
function broken(c, state) {
  const b = E.board(c);
  const found = [];
  const furniture = state.pieces.flatMap(p => p.cells);
  if (new Set(furniture).size !== furniture.length) found.push('furniture overlaps');
  if (![...furniture, ...state.pieces.flatMap(p => p.clear)].every(x => b.inside.has(x))) found.push('a piece leaves the flat');
  const free = new Set(state.pieces.flatMap(p => p.clear));
  if (furniture.some(x => free.has(x))) found.push('furniture stands on a free square');
  if (state.frontDoor && furniture.includes(state.frontDoor.cell)) found.push('furniture on the front door square');
  const rooms = state.rooms.flatMap(r => r.cells);
  if (new Set(rooms).size !== rooms.length) found.push('rooms overlap');
  const score = E.score(c, state);
  if (score.total < 0 || score.squares > furniture.length) found.push('impossible score');
  if (state.leftOut.some(r => state.pieces.some(p => p.room === r))) found.push('a left-out room keeps pieces');
  return found;
}

module.exports = { randomGame, broken };
