// Deterministic checks of playing: recorded games, seeded games and the
// tightness of every flat. Nothing here depends on luck or on the screen.
const test = require('node:test');
const assert = require('node:assert');
const E = require('../engine/index.js');
const { list } = require('../challenges.js');
const { apply, solve } = require('./solver.js');
const { randomGame, broken } = require('./player.js');
const { measure, ceiling, allowedSpare } = require('./tightness.js');
const solutions = require('./solutions.json');

const json = x => JSON.stringify(x);
const clone = x => JSON.parse(json(x));
const total = r => r.here + r.later;

function replay(c) {
  const steps = [];
  let state = E.newGame(c);
  for (const action of solutions[c.id].actions) {
    const result = apply(c, state, action);
    assert.ok(result.state, `${c.id}: ${json(action)} refused: ${result.error}`);
    steps.push({ action, before: state, after: result.state });
    state = result.state;
  }
  return { steps, state };
}

// Undoing a placed or skipped card gives back exactly the position before it.
function undoIsExact(c, { action, before, after }) {
  if (!['place', 'skip'].includes(action.type) || before.status !== 'furnishing') return;
  if (after.status === 'finished' || after.room !== before.room) return;
  assert.deepStrictEqual(E.undo(c, after).state, before, 'undo is the exact inverse');
}

for (const c of list) {
  test(`${c.id}: the recorded game is replayed the same way every time`, () => {
    const first = replay(c), second = replay(c);
    assert.strictEqual(json(first.state), json(second.state));
    assert.strictEqual(first.state.status, 'finished');
    assert.strictEqual(first.state.result.total, solutions[c.id].score);
    assert.strictEqual(first.state.result.total, E.score(c, first.state).total);
    for (const step of first.steps) {
      // Actions leave their input alone, and a saved and loaded game goes on identically.
      const snapshot = json(step.before);
      assert.strictEqual(json(apply(c, step.before, step.action).state), json(step.after));
      assert.strictEqual(json(step.before), snapshot, 'the state was changed');
      assert.strictEqual(json(apply(c, clone(step.before), step.action).state), json(step.after));
      assert.deepStrictEqual(broken(c, step.after), []);
      undoIsExact(c, step);
    }
  });

  test(`${c.id}: the cards still to come are counted down`, () => {
    const cards = c.rooms.reduce((t, r) => t + r.cards.length, 0);
    const { steps, state } = replay(c);
    assert.strictEqual(total(E.remaining(c, steps[0].before)), c.walls ? cards : cards - 1);
    let last = Infinity;
    for (const { after } of steps) {
      const now = total(E.remaining(c, after));
      assert.ok(now <= last, 'the count never goes up');
      last = now;
    }
    assert.deepStrictEqual(E.remaining(c, state), { here: 0, later: 0 });
  });

  test(`${c.id}: the flat is tight, nothing more fits`, () => {
    const { state } = replay(c);
    const m = measure(c, state);
    assert.deepStrictEqual(m.addable, [], 'a skipped card could still be placed');
    assert.ok(m.spare <= allowedSpare(c), `${m.spare} unused squares of ${m.area}, at most ${allowedSpare(c)} allowed`);
    assert.ok(m.score <= ceiling(c));
  });

  test(`${c.id}: seeded games end and keep every rule`, () => {
    for (let seed = 1; seed <= 12; seed++) {
      const { steps, state } = randomGame(c, seed);
      assert.strictEqual(state.status, 'finished');
      assert.ok(state.result.total >= 0 && state.result.total <= ceiling(c));
      for (const step of steps) {
        const snapshot = json(step.before);
        assert.strictEqual(json(apply(c, step.before, step.action).state), json(step.after));
        assert.strictEqual(json(step.before), snapshot, 'the state was changed');
        assert.deepStrictEqual(broken(c, step.after), [], `seed ${seed}`);
        undoIsExact(c, step);
      }
      // The same seed gives the same game.
      assert.strictEqual(json(randomGame(c, seed).state), json(state));
    }
  });
}

test('the search is repeatable', () => {
  const c = list[0];
  assert.strictEqual(json(solve(c, { width: 20, seed: 1 }).actions), json(solve(c, { width: 20, seed: 1 }).actions));
});
