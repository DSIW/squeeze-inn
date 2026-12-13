const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { test, expect } = require('@playwright/test');
const E = require('../../game/engine.js');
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

// Touch previews on the first tap and places on the second.
async function place(page, c, touch) {
  await cell(page, c, touch);
  if (touch) await cell(page, c, touch);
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
    if (a.type === 'place') {
      await page.locator(`[data-variant="${a.variant}"]`).click();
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

test('problems are explained: refusal, preview, unreachable and walls', async ({ page, hasTouch }, info) => {
  const shot = shooter(page, info), message = page.locator('#message');
  await page.goto(PAGE);
  await openChallenge(page, 'first-office');
  await press(page, '[data-door="0:w"]', hasTouch);

  await place(page, 0, hasTouch);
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

test('an unfinished game is still there after a reload', async ({ page, hasTouch }) => {
  await page.goto(PAGE);
  await openChallenge(page, 'studio');
  await page.locator('[data-variant="1"]').click();
  await place(page, 9, hasTouch);
  await page.reload();
  await expect(page.locator('#title')).toContainText('Studio');
  expect((await record(page, 'studio')).game.pieces).toHaveLength(1);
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
