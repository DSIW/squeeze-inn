// Runs the rule tests one file at a time, quickest first, and stops at the
// first failure. The mutation run uses it: a mutant is usually caught by a
// quick file, so only the survivors pay for the slow play tests.
const fs = require('node:fs');
const { spawnSync } = require('node:child_process');

// Every test file runs. The slow ones go last; a new file goes first.
const SLOW = ['engine', 'challenges', 'play'];
const names = fs.readdirSync('game/test').filter(f => f.endsWith('.test.js')).map(f => f.replace('.test.js', ''));
const rank = n => (SLOW.includes(n) ? SLOW.indexOf(n) + 1 : 0);
for (const name of names.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b))) {
  const run = spawnSync(process.execPath, ['--test', `game/test/${name}.test.js`], { stdio: 'ignore' });
  if (run.status !== 0) process.exit(1);
}
