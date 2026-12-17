// Fails when a source file grows too large. Raise a limit only on purpose, in a reviewed change.
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const limits = [
  { dir: 'game', depth: 0, max: 300, skip: ['challenges.js'] },      // challenges are data
  { dir: 'game/engine', max: 300 },
  { dir: 'game/ui', max: 300 },
  { dir: 'game/test', max: 400, skip: ['solutions.json'] },
  { dir: 'tests/browser', max: 400 },
];
let failed = false;
for (const { dir, max, skip = [] } of limits) {
  for (const f of fs.readdirSync(path.join(root, dir))) {
    if (!f.endsWith('.js') || skip.includes(f)) continue;
    const lines = fs.readFileSync(path.join(root, dir, f), 'utf8').split('\n').length;
    if (lines > max) { console.error(`${dir}/${f}: ${lines} lines, limit ${max}`); failed = true; }
  }
}
if (failed) process.exit(1);
console.log('All files within their size limits.');
