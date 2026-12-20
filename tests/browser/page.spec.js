// Cheap checks of the page itself: it loads cleanly from disk, and it is accessible.
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { test, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;
const { list } = require('../../game/challenges.js');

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

// What older versions, other tabs or a bad edit may have left in the browser.
const damaged = {
  'not json at all': '{oops',
  'a number': '42',
  'a list': '[1, 2]',
  'unknown challenge and odd values': JSON.stringify({ current: 'gone', seen: ['x'], records: { gone: {}, 'box-room': 'x' } }),
  'a record without a game': JSON.stringify({ current: 'box-room', seen: [1], records: { 'box-room': { attempt: 1, best: null } } }),
  'a game in an impossible state': JSON.stringify({ current: 'box-room', seen: [1], records: { 'box-room': { game: { status: 'flying' }, attempt: 1, best: null } } }),
};

for (const [name, value] of Object.entries(damaged)) {
  test(`damaged saved data (${name}) starts over without errors`, async ({ page }) => {
    const problems = watch(page);
    await page.addInitScript(v => localStorage.setItem('squeeze-inn:v3', v), value);
    await page.goto(PAGE);
    const back = page.getByRole('button', { name: 'All challenges' });
    if (await back.isVisible()) await back.click();
    await expect(page.locator('#levels .challenge')).toHaveCount(10);
    expect(problems).toEqual([]);
  });
}

test('furniture symbols: every symbol exists, and most pieces have one', async ({ page }) => {
  await page.goto(PAGE);
  const names = [...new Set(list.flatMap(c => c.rooms.flatMap(r => r.cards.flat().map(p => p.name))))];
  const result = await page.evaluate(n => ({
    broken: n.filter(x => window.UI.glyphOf(x) && typeof window.UI.glyphs[window.UI.glyphOf(x)] !== 'string'),
    without: n.filter(x => !window.UI.glyphOf(x)),
  }), names);
  expect(result.broken).toEqual([]);
  expect(result.without.length / names.length).toBeLessThan(0.15);
});
