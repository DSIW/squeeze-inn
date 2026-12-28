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

test('the page allows only its own scripts and makes no outside requests (CSP)', async ({ page }) => {
  await page.goto(PAGE);
  const result = await page.evaluate(() => new Promise(resolve => {
    const violations = [];
    document.addEventListener('securitypolicyviolation', e => violations.push(e.violatedDirective));
    const script = document.createElement('script');
    script.textContent = 'window.injectedRan = true';
    document.body.appendChild(script);
    fetch('https://example.invalid/').catch(() => {});
    setTimeout(() => resolve({ ran: window.injectedRan === true, violations }), 300);
  }));
  expect(result.ran).toBe(false);
  expect(result.violations.join(' ')).toContain('script-src');
  expect(result.violations.join(' ')).toContain('connect-src');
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

test('furniture symbols: every piece has a drawing', async ({ page }) => {
  await page.goto(PAGE);
  const names = [...new Set(list.flatMap(c => c.rooms.flatMap(r => r.cards.flat().map(p => p.name))))];
  const without = await page.evaluate(n => n.filter(x => !window.UI.drawings[window.UI.kindOf(x)]), names);
  expect(without).toEqual([]);
});

// Draws a card of the challenges as it is when placed turned `turns` quarters on a 4-wide board, and
// says where a marker of the drawing lies from the middle of the furniture squares, and where the
// free squares lie: both as a direction (-1, 0 or 1 each way). Squares are 48 px.
const markerSide = (page, name, turns, selector) => page.evaluate(([n, t, sel]) => {
  const item = window.CHALLENGES.list.flatMap(c => c.rooms.flatMap(r => r.cards.flat())).find(p => p.name === n);
  const cells = window.Engine.orient(item.shape, t);
  const w = 4;
  const index = c => (c.y + 1) * w + c.x + 1;
  const solid = cells.filter(c => c.ch === '#'), free = cells.filter(c => c.ch === 'o');
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 192 288');
  svg.setAttribute('width', '192');
  svg.innerHTML = window.UI.drawPiece({ name: n, shape: item.shape, turns: t, cells: solid.map(index), clear: free.map(index) }, w, false);
  document.body.appendChild(svg);
  const mid = squares => ({ x: squares.reduce((a, c) => a + c.x, 0) / squares.length, y: squares.reduce((a, c) => a + c.y, 0) / squares.length });
  const from = mid(solid), to = mid(free);
  const box = svg.querySelector('g.furniture').getBoundingClientRect();
  const m = svg.querySelector(sel).getBoundingClientRect();
  const origin = svg.getBoundingClientRect();
  svg.remove();
  const at = v => Math.sign(Math.round(v * 4));
  // The marker's position in squares on the board, and the middle of the furniture squares on it.
  const mx = (m.x + m.width / 2 - origin.x) / 48 - 1, my = (m.y + m.height / 2 - origin.y) / 48 - 1;
  return { marker: [at(mx - from.x - 0.5), at(my - from.y - 0.5)], free: [at(to.x - from.x), at(to.y - from.y)], box: box.width > 0 };
}, [name, turns, selector]);

const away = ([x, y]) => [0 - x, 0 - y];

test('furniture symbols: a toilet faces its free square, however the piece is turned', async ({ page }) => {
  await page.goto(PAGE);
  for (const turns of [0, 1, 2, 3]) {
    const { marker, free } = await markerSide(page, 'toilet', turns, 'ellipse.o');
    expect([turns, marker]).toEqual([turns, free]);
  }
});

test('furniture symbols: a basin has its tap on the side away from its free square', async ({ page }) => {
  await page.goto(PAGE);
  for (const name of ['washbasin', 'double basin']) {
    for (const turns of [0, 1, 2, 3]) {
      const { marker, free } = await markerSide(page, name, turns, 'circle.k');
      expect([name, turns, marker]).toEqual([name, turns, away(free)]);
    }
  }
});

test('furniture symbols: pieces that are not a rectangle get one whole drawing', async ({ page }) => {
  await page.goto(PAGE);
  const pieces = list.flatMap(c => c.rooms.flatMap(r => r.cards.flat()));
  const missing = await page.evaluate(ps => ps.filter(p => {
    const cells = [];
    p.shape.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === '#') cells.push(y * 8 + x); }));
    const cols = cells.map(c => c % 8), rows = cells.map(c => Math.floor(c / 8));
    const w = Math.max(...cols) - Math.min(...cols) + 1, h = Math.max(...rows) - Math.min(...rows) + 1;
    return w * h !== cells.length && !window.UI.drawCorner(window.UI.kindOf(p.name), cells, 8);
  }).map(p => p.name), pieces);
  expect(missing).toEqual([]);
});
