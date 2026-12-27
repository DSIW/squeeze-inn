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

// Where a marker of a drawn piece lies from the middle of the piece, as a direction (-1, 0 or 1 each way).
// Squares are 48 px; the board here is 3 squares wide.
const markerSide = (page, piece, selector) => page.evaluate(([pc, sel]) => {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 144 192');
  svg.setAttribute('width', '144');
  svg.innerHTML = window.UI.drawPiece(pc, 3, false);
  document.body.appendChild(svg);
  const box = svg.querySelector('g.furniture').getBoundingClientRect();
  const m = svg.querySelector(sel).getBoundingClientRect();
  svg.remove();
  const at = v => Math.sign(Math.round(v * 4));
  return [at((m.x + m.width / 2 - box.x - box.width / 2) / 48), at((m.y + m.height / 2 - box.y - box.height / 2) / 48)];
}, [piece, selector]);

const AROUND = { right: [1, 0], down: [0, 1], left: [-1, 0], up: [0, -1] };

test('furniture symbols: a toilet faces its free square, however the piece is turned', async ({ page }) => {
  await page.goto(PAGE);
  for (const [name, [dx, dy]] of Object.entries(AROUND)) {
    const side = await markerSide(page, { name: 'toilet', cells: [4], clear: [4 + dx + 3 * dy] }, 'ellipse.o');
    expect([name, side]).toEqual([name, [dx, dy]]);
  }
});

test('furniture symbols: a basin has its tap on the side away from its free square', async ({ page }) => {
  await page.goto(PAGE);
  for (const [name, [dx, dy]] of Object.entries(AROUND)) {
    const one = await markerSide(page, { name: 'washbasin', cells: [4], clear: [4 + dx + 3 * dy] }, 'circle.k');
    expect([name, one]).toEqual([name, [0 - dx, 0 - dy]]);
  }
  // A double basin is two squares tall here, with its free squares on the left or on the right.
  for (const dx of [-1, 1]) {
    const two = await markerSide(page, { name: 'double basin', cells: [4, 7], clear: [4 + dx, 7 + dx] }, 'circle.k');
    expect([dx, two]).toEqual([dx, [0 - dx, 0]]);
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
