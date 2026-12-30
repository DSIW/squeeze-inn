const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { test, expect } = require('@playwright/test');
const E = require('../../game/engine/index.js');
const { list } = require('../../game/challenges.js');
const solutions = require('../../game/test/solutions.json');

const PAGE = pathToFileURL(path.join(__dirname, '../../game/index.html')).href;
const challenge = id => list.find(c => c.id === id);

// SVG lines have an empty box on one axis, so aim at the middle by coordinates.
async function press(page, selector, touch) {
  await page.locator(selector).last().scrollIntoViewIfNeeded().catch(() => {});
  const box = await page.locator(selector).last().boundingBox();
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  if (touch) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}

const cell = (page, c, touch) => press(page, `rect.cell[data-cell="${c}"]`, touch);

// A tap previews, Place fixes it.
async function place(page, c, touch) {
  await cell(page, c, touch);
  await click(page, 'Place');
}

// Tapping the chosen card turns it, so only tap the other one.
async function choose(page, variant) {
  const card = page.locator(`[data-variant="${variant}"]`);
  if (await card.getAttribute('aria-pressed') !== 'true') await card.click();
}

async function centre(page, selector) {
  const box = await page.locator(selector).boundingBox();
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

// A real finger (through the browser's own touch input) or the mouse.
async function dragBetween(page, from, to, touch) {
  const steps = [1, 2, 3, 4, 5, 6].map(i => ({ x: from.x + (to.x - from.x) * i / 6, y: from.y + (to.y - from.y) * i / 6 }));
  if (!touch) {
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    for (const p of steps) await page.mouse.move(p.x, p.y);
    return page.mouse.up();
  }
  const session = await page.context().newCDPSession(page);
  const send = (type, points) => session.send('Input.dispatchTouchEvent', { type, touchPoints: points });
  await send('touchStart', [from]);
  for (const p of steps) await send('touchMove', [p]);
  await send('touchEnd', []);
}

const click = (page, name) => page.getByRole('button', { name, exact: true }).click();
const record = (page, id) => page.evaluate(i => JSON.parse(localStorage.getItem('squeeze-inn:v3')).records[i], id);

async function openChallenge(page, id) {
  await page.locator(`[data-challenge="${id}"]`).click();
  const intro = page.getByRole('button', { name: 'Got it' });
  if (await intro.isVisible()) await intro.click();
}

// Plays a recorded solution through the screen, the way a player would.
async function replay(page, c, touch) {
  const b = E.board(c);
  let state = E.newGame(c);
  for (const a of solutions[c.id].actions) {
    if (a.type === 'door') await press(page, `[data-door="${a.cell}:${a.side}"]`, touch);
    if (a.type === 'skip') await click(page, 'Skip card');
    if (a.type === 'finish') await click(page, 'Finish');
    if (a.type === 'place') {
      await choose(page, a.variant);
      for (let i = 0; i < a.turns; i++) await click(page, 'Turn (R)');
      await place(page, a.anchor, touch);
    }
    if (a.type === 'close') {
      // Mark or unmark until the squares match, then choose the door.
      const marked = new Set(state.pieces.filter(p => p.room === state.room).flatMap(p => [...p.cells, ...p.clear]));
      const want = new Set(a.cells);
      for (const x of b.inside) if (marked.has(x) !== want.has(x)) await cell(page, x, touch);
      await press(page, `[data-door="${a.door.cell}:${a.door.side}"]`, touch);
    }
    state = a.type === 'door' ? E.placeFrontDoor(c, state, a.cell, a.side).state
      : a.type === 'skip' ? E.skip(c, state).state
      : a.type === 'finish' ? E.finish(c, state).state
      : a.type === 'place' ? E.place(c, state, a.variant, a.turns, a.anchor).state
      : E.closeRoom(c, state, a.cells, a.door).state;
  }
}

function watchErrors(page) {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  return errors;
}

const shooter = (page, info) => name => page.screenshot({ path: info.outputPath(`${name}.png`), fullPage: true });

test('the list leads through an introduction into a first challenge and records it', async ({ page, hasTouch }, info) => {
  const errors = watchErrors(page), shot = shooter(page, info);
  await page.goto(PAGE);
  await expect(page.locator('.challenge')).toHaveCount(10);
  await shot('1-list');

  await page.locator('[data-challenge="box-room"]').click();
  await expect(page.locator('#intro-title')).toHaveText('Placing and turning');
  await shot('2-introduction');
  await click(page, 'Got it');
  await expect(page.locator('#game')).toBeVisible();
  await shot('3-ready-made-room');

  await replay(page, challenge('box-room'), hasTouch);
  await expect(page.locator('#heading')).toContainText('Mastered');
  await shot('4-mastered');
  await click(page, 'All challenges');
  await expect(page.locator('[data-challenge="box-room"]')).toContainText('Mastered');

  // The introduction shows once per level, and can be reopened.
  await page.locator('[data-challenge="attic"]').click();
  await expect(page.locator('#intro')).toBeHidden();
  await click(page, 'How this works');
  await expect(page.locator('#intro')).toBeVisible();
  expect(errors).toEqual([]);
});

test('a challenge with walls can be mastered on screen', async ({ page, hasTouch }, info) => {
  const errors = watchErrors(page), shot = shooter(page, info);
  await page.goto(PAGE);
  await openChallenge(page, 'two-rooms');
  await replay(page, challenge('two-rooms'), hasTouch);
  await expect(page.locator('#heading')).toContainText('Mastered');
  await shot('finished');
  await click(page, 'Next: Home and work');
  await expect(page.locator('#title')).toContainText('Home and work');
  expect(errors).toEqual([]);
});

test('the leave-out button names the penalty from the config (#75)', async ({ page, hasTouch }) => {
  const c = challenge('two-rooms'), penalty = E.CONFIG.leftOutRoomPenalty;
  await page.goto(PAGE);
  await openChallenge(page, c.id);
  const door = solutions[c.id].actions[0];
  await press(page, `[data-door="${door.cell}:${door.side}"]`, hasTouch);
  await expect(page.getByRole('button', { name: `Leave room out (-${penalty})`, exact: true })).toBeVisible();
});

test('the finished screen names the penalty from the config (#75)', async ({ page, hasTouch }) => {
  const c = challenge('two-rooms');
  await page.goto(PAGE);
  await openChallenge(page, c.id);
  await replay(page, c, hasTouch);
  await expect(page.locator('#help')).toContainText(`left out at -${E.CONFIG.leftOutRoomPenalty} each`);
});

// The recorded game of every other challenge is played through the screen too;
// the phone project already plays two of them, the screen is the same.
for (const c of list.filter(k => !['box-room', 'two-rooms'].includes(k.id))) {
  test(`${c.id} can be mastered on screen`, async ({ page, hasTouch }) => {
    test.skip(hasTouch, 'the phone project plays two challenges');
    const errors = watchErrors(page);
    await page.goto(PAGE);
    await openChallenge(page, c.id);
    await replay(page, c, false);
    await expect(page.locator('#heading')).toContainText('Mastered');
    expect(errors).toEqual([]);
  });
}

test('problems are explained: refusal, preview, unreachable and walls', async ({ page, hasTouch }, info) => {
  const shot = shooter(page, info), message = page.locator('#message');
  await page.goto(PAGE);
  await openChallenge(page, 'first-office');
  await press(page, '[data-door="0:w"]', hasTouch);

  await cell(page, 0, hasTouch);
  await expect(page.getByRole('button', { name: 'Place', exact: true })).toBeDisabled();
  await expect(message).toContainText('inside the door free');
  await expect(page.locator('rect.problem')).not.toHaveCount(0);
  await shot('1-refused');

  // The desk in the lower left corner, then skip to the walls.
  await place(page, 8, hasTouch);
  await click(page, 'Undo');
  expect((await record(page, 'first-office')).game.pieces).toHaveLength(0);
  await place(page, 8, hasTouch);
  for (let i = 0; i < 4; i++) await click(page, 'Skip card');
  await expect(page.locator('#heading')).toContainText('draw the walls');
  await cell(page, 8, hasTouch);
  await expect(message).toContainText('Include the whole desk');
  await expect(page.locator('line.edge')).toHaveCount(0);
  await shot('2-walls-problem');
});

test('a piece is dragged onto the plan, turned by tapping, then placed', async ({ page, hasTouch }, info) => {
  const errors = watchErrors(page), shot = shooter(page, info);
  const placeButton = page.getByRole('button', { name: 'Place', exact: true });
  const ghost = page.locator('rect.ghost-ok, rect.ghost-warn, rect.ghost-bad');
  const pieces = async () => (await record(page, 'studio'))?.game.pieces ?? [];
  const size = () => ghost.evaluateAll(rects => {
    const x = rects.map(r => +r.getAttribute('x')), y = rects.map(r => +r.getAttribute('y'));
    return [Math.max(...x) - Math.min(...x), Math.max(...y) - Math.min(...y)];
  });
  await page.goto(PAGE);
  await openChallenge(page, 'studio');
  await expect(placeButton).toBeDisabled();

  const scrolled = await page.evaluate(() => scrollY);
  const target = await centre(page, 'rect.cell[data-cell="10"]');
  // A finger carries the piece above itself.
  if (hasTouch) target.y += 90;
  await dragBetween(page, await centre(page, '[data-variant="1"]'), target, hasTouch);
  expect(await page.evaluate(() => scrollY)).toBe(scrolled);
  await expect(page.locator('[data-variant="1"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(ghost).not.toHaveCount(0);
  expect(await pieces()).toHaveLength(0);
  await shot('1-dropped');

  // Repeated taps on one square turn the piece all the way round.
  const first = await size();
  const [at] = await ghost.evaluateAll(r => r.map(e => [+e.getAttribute('x'), +e.getAttribute('y'), +e.getAttribute('width')]));
  const square = Math.floor((at[1] + at[2] / 2) / 48) * 4 + Math.floor((at[0] + at[2] / 2) / 48);
  await cell(page, square, hasTouch);
  expect(await size()).not.toEqual(first);
  for (let i = 0; i < 3; i++) await cell(page, square, hasTouch);
  expect(await size()).toEqual(first);

  await placeButton.click();
  expect(await pieces()).toHaveLength(1);
  await expect(ghost).toHaveCount(0);
  await shot('2-placed');
  expect(errors).toEqual([]);
});

async function hold(page, selector, touch) {
  const at = await centre(page, selector);
  if (!touch) {
    await page.mouse.move(at.x, at.y);
    await page.mouse.down();
    await page.waitForTimeout(800);
    return page.mouse.up();
  }
  const session = await page.context().newCDPSession(page);
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at] });
  await page.waitForTimeout(800);
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

test('holding the preview places it, unless it does not fit', async ({ page, hasTouch }) => {
  const errors = watchErrors(page);
  const game = async () => (await record(page, 'studio'))?.game;
  await page.goto(PAGE);
  await openChallenge(page, 'studio');

  // On the door square nothing fits: holding neither places nor turns.
  await cell(page, 0, hasTouch);
  const before = await page.locator('#board').innerHTML();
  await hold(page, 'rect.cell[data-cell="0"]', hasTouch);
  expect((await game()).pieces).toHaveLength(0);
  expect(await page.locator('#board').innerHTML()).toBe(before);

  await cell(page, 9, hasTouch);
  await hold(page, 'rect.cell[data-cell="9"]', hasTouch);
  expect((await game()).pieces).toHaveLength(1);
  expect((await game()).card).toBe(1);
  expect(errors).toEqual([]);
});

test('turning one card leaves the other as it was', async ({ page }) => {
  await page.goto(PAGE);
  await openChallenge(page, 'studio');
  const picture = i => page.locator(`[data-variant="${i}"] svg`).evaluate(e => e.outerHTML);
  const first = await picture(0), second = await picture(1);
  await click(page, 'Turn (R)');
  expect(await picture(0)).not.toBe(first);
  expect(await picture(1)).toBe(second);
  await page.locator('[data-variant="1"]').click();
  await page.locator('[data-variant="1"]').click();
  expect(await picture(1)).not.toBe(second);
});

test('carrying a preview off the plan removes it', async ({ page, hasTouch }) => {
  await page.goto(PAGE);
  await openChallenge(page, 'studio');
  await cell(page, 9, hasTouch);
  await expect(page.locator('rect[class^="ghost"]')).not.toHaveCount(0);
  const help = await centre(page, '#help');
  if (hasTouch) help.y += 60;
  await dragBetween(page, await centre(page, 'rect.cell[data-cell="9"]'), help, hasTouch);
  await expect(page.locator('rect[class^="ghost"]')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Place', exact: true })).toBeDisabled();
});

test('an unfinished game is still there after a reload', async ({ page, hasTouch }) => {
  await page.goto(PAGE);
  await openChallenge(page, 'studio');
  await page.locator('[data-variant="1"]').click();
  await place(page, 9, hasTouch);
  await page.reload();
  await expect(page.locator('#title')).toContainText('Studio');
  expect((await record(page, 'studio')).game.pieces).toHaveLength(1);
});

test('the last card of a ready-made room can still be undone', async ({ page, hasTouch }, info) => {
  await page.goto(PAGE);
  await openChallenge(page, 'studio');
  for (let i = 0; i < 4; i++) await click(page, 'Skip card');
  await place(page, 9, hasTouch);
  await expect(page.locator('#heading')).toContainText('all cards used');
  await shooter(page, info)('last-look');
  await click(page, 'Undo');
  await expect(page.locator('#heading')).toContainText('card 5 of 5');
  expect((await record(page, 'studio')).game.pieces).toHaveLength(0);
  await click(page, 'Skip card');
  await click(page, 'Finish');
  await expect(page.locator('#heading')).toContainText('points');
});

test('the cards still to come are counted, not named', async ({ page, hasTouch }) => {
  const remaining = page.locator('#remaining');
  await page.goto(PAGE);
  await openChallenge(page, 'studio');
  await expect(remaining).toHaveText('After this card: 4 pieces here.');
  await click(page, 'Skip card');
  await expect(remaining).toHaveText('After this card: 3 pieces here.');
  for (let i = 0; i < 3; i++) await click(page, 'Skip card');
  await expect(remaining).toHaveText('This is the last card.');
  await click(page, 'Undo');
  await expect(remaining).toHaveText('After this card: 1 piece here.');

  await page.getByRole('button', { name: 'All challenges' }).click();
  await openChallenge(page, 'two-rooms');
  await expect(remaining).toHaveText('Still to come: 4 pieces in the first room, 4 pieces in later rooms.');
  await press(page, '[data-door="0:w"]', hasTouch);
  await expect(remaining).toHaveText('After this card: 3 pieces here, 4 pieces in later rooms.');
});

test('a game report carries the challenge and the moves', async ({ page, hasTouch }) => {
  await page.goto(PAGE);
  await openChallenge(page, 'studio');
  await place(page, 9, hasTouch);
  await click(page, 'Copy game report');
  const text = await page.locator('#report-text').inputValue();
  const report = JSON.parse(text.slice(text.indexOf('{')));
  expect(report.challenge).toBe('studio');
  expect(report.game.pieces).toHaveLength(1);
});

test('the way back to the list is readable', async ({ page }) => {
  await page.goto(PAGE);
  await openChallenge(page, 'studio');
  const back = page.getByRole('button', { name: 'All challenges' });
  const [color, background] = await back.evaluate(e => [getComputedStyle(e).color, getComputedStyle(e).backgroundColor]);
  expect(color).not.toBe(background);
});

test('no screen scrolls sideways', async ({ page }) => {
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  await page.goto(PAGE);
  expect(await overflow()).toBeLessThanOrEqual(0);
  await openChallenge(page, 'corner-house');
  expect(await overflow()).toBeLessThanOrEqual(0);
});
