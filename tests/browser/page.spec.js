// Cheap checks of the page itself: it loads cleanly from disk, and it is accessible.
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { test, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;

// No web server: the game must work when opened from disk.
const PAGE = pathToFileURL(path.join(__dirname, '../../game/index.html')).href;
const first = 'rect.cell[data-cell="9"]';

// Collects everything that goes wrong while the page loads and plays.
function watch(page) {
  const problems = [];
  page.on('console', m => { if (m.type() === 'error') problems.push(`console: ${m.text()}`); });
  page.on('pageerror', e => problems.push(`exception: ${e.message}`));
  page.on('requestfailed', r => problems.push(`request failed: ${r.url()}`));
  return problems;
}

test('opened from disk the page loads and a first move works, without errors', async ({ page }) => {
  const problems = watch(page);
  expect(PAGE.startsWith('file://')).toBe(true);
  await page.goto(PAGE);
  await expect(page.locator('#levels .challenge')).toHaveCount(10);
  await page.locator('[data-challenge="box-room"]').click();
  await page.getByRole('button', { name: /got it/i }).click();
  await expect(page.locator('#heading')).toContainText('card 1');
  await page.locator(first).click({ force: true });
  await page.getByRole('button', { name: 'Place', exact: true }).click();
  await expect(page.locator('#heading')).toContainText('card 2');
  expect(problems).toEqual([]);
});

// Any problem axe reports fails the test. Nothing is excused.
async function accessible(page, where) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  const bad = violations
    .map(v => `${where}: ${v.id} (${v.impact}) ${v.nodes.map(n => n.target.join(' ')).join(' | ')}`);
  expect(bad).toEqual([]);
}

test('the list, an introduction and a game screen are accessible', async ({ page }) => {
  await page.goto(PAGE);
  await accessible(page, 'list');
  await page.locator('[data-challenge="box-room"]').click();
  await accessible(page, 'introduction');
  await page.getByRole('button', { name: /got it/i }).click();
  await accessible(page, 'game');
});
