const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { test, expect } = require('@playwright/test');

const PAGE = pathToFileURL(path.join(__dirname, '../../prototype/index.html')).href;

// SVG lines have an empty box on one axis, so aim at the middle by coordinates.
async function press(page, selector, touch) {
  const box = await page.locator(selector).last().boundingBox();
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  if (touch) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}

const game = page => page.evaluate(() => JSON.parse(localStorage.getItem('squeeze-inn:Prototype 1')).game);

test('a whole game can be played on screen', async ({ page, hasTouch }, info) => {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(PAGE);
  const shot = name => page.screenshot({ path: info.outputPath(`${name}.png`), fullPage: true });

  await expect(page.locator('#heading')).toHaveText('Place the front door');
  await shot('1-front-door');
  await press(page, '[data-door="0:w"]', hasTouch);
  await expect(page.locator('#heading')).toContainText('Living room');

  // Touch previews on the first tap and places on the second.
  await press(page, 'rect.cell[data-cell="87"]', hasTouch);
  if (hasTouch) await press(page, 'rect.cell[data-cell="87"]', hasTouch);
  expect((await game(page)).pieces).toHaveLength(1);
  await shot('2-furniture');

  for (let room = 0; room < 3; room++) {
    while ((await game(page)).status === 'furnishing') await page.getByRole('button', { name: 'Skip card' }).click();
    await page.getByRole('button', { name: 'Suggest walls' }).click();
    await shot(`3-walls-room-${room + 1}`);
    await press(page, 'line.edge.hint', hasTouch);
    await expect(page.locator('#message')).toHaveText('');
  }

  await expect(page.locator('#heading')).toContainText('Finished');
  await shot('4-finished');
  expect(errors).toEqual([]);
});

test('the page never scrolls sideways', async ({ page }) => {
  await page.goto(PAGE);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});
