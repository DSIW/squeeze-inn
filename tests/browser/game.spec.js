const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { test, expect } = require('@playwright/test');

const PAGE = pathToFileURL(path.join(__dirname, '../../prototype/index.html')).href;
const at = (x, y) => y * 12 + x;

// SVG lines have an empty box on one axis, so aim at the middle by coordinates.
async function press(page, selector, touch) {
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

const game = page => page.evaluate(() => JSON.parse(localStorage.getItem('squeeze-inn:v2:Prototype 1')).game);
const click = (page, name) => page.getByRole('button', { name }).click();

test('a whole game can be played on screen', async ({ page, hasTouch }, info) => {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(PAGE);
  const shot = name => page.screenshot({ path: info.outputPath(`${name}.png`), fullPage: true });
  const message = page.locator('#message');

  await press(page, '[data-door="0:w"]', hasTouch);
  await expect(page.locator('#heading')).toContainText('Living room');

  // A refusal says why and marks the square.
  await place(page, at(0, 0), hasTouch);
  await expect(message).toContainText('front door');
  await expect(page.locator('rect.problem')).not.toHaveCount(0);
  await shot('1-refused');

  await place(page, at(3, 7), hasTouch);
  await expect(message).toHaveText('');
  expect((await game(page)).pieces).toHaveLength(1);

  await click(page, 'Undo');
  expect((await game(page)).pieces).toHaveLength(0);
  await place(page, at(3, 7), hasTouch);
  await shot('2-furniture');

  for (let i = 0; i < 3; i++) await click(page, 'Skip card');
  await expect(page.locator('#heading')).toContainText('draw the walls');

  // Unmarking part of the sofa is explained at once, and no door is offered.
  await cell(page, at(3, 7), hasTouch);
  await expect(message).toContainText('Include the whole long sofa');
  await expect(page.locator('line.edge')).toHaveCount(0);
  await shot('3-walls-problem');
  await cell(page, at(3, 7), hasTouch);
  await expect(page.locator('line.edge')).not.toHaveCount(0);
  await shot('4-walls-ok');
  await press(page, `[data-door="${at(3, 8)}:w"]`, hasTouch);

  // Second room left out, third skipped entirely.
  await expect(page.locator('#heading')).toContainText('Bedroom');
  await click(page, 'Leave room out (-3)');
  await click(page, 'Tap again to confirm');
  for (let i = 0; i < 4; i++) await click(page, 'Skip card');

  await expect(page.locator('#heading')).toContainText('Finished');
  await shot('5-finished');
  expect(errors).toEqual([]);
});

test('an unreachable piece is announced before and marked after placing', async ({ page, hasTouch }, info) => {
  // A sofa whose free squares have a single way out, at (6, 8).
  const state = {
    attempt: 1, best: null,
    game: {
      status: 'furnishing', room: 0, card: 2, frontDoor: { cell: 0, side: 'w' }, rooms: [], leftOut: [], result: null,
      pieces: [
        { room: 0, card: 0, name: 'long sofa', cells: [at(3, 7), at(4, 7), at(5, 7)], clear: [at(3, 8), at(4, 8), at(5, 8)] },
        { room: 0, card: 1, name: 'post', cells: [at(2, 8)], clear: [] },
      ],
    },
  };
  await page.addInitScript(s => localStorage.setItem('squeeze-inn:v2:Prototype 1', JSON.stringify(s)), state);
  await page.goto(PAGE);
  await page.getByRole('button', { name: 'side table' }).click();

  if (hasTouch) await cell(page, at(6, 8), true);
  else await page.locator(`rect.cell[data-cell="${at(6, 8)}"]`).hover();
  await expect(page.locator('#message')).toContainText('cuts off the long sofa');
  await page.screenshot({ path: info.outputPath('1-preview.png'), fullPage: true });

  await cell(page, at(6, 8), hasTouch);
  await expect(page.locator('#message')).toContainText('cannot be reached');
  await expect(page.locator('rect.piece.dead')).toHaveCount(3);
  await page.screenshot({ path: info.outputPath('2-marked.png'), fullPage: true });
});

test('the page never scrolls sideways', async ({ page }) => {
  await page.goto(PAGE);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});
