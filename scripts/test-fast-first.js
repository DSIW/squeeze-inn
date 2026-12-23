// Runs the rule tests one file at a time, quickest first, and stops at the
// first failure. The mutation run uses it: a mutant is usually caught by a
// quick file, so only the survivors pay for the slow play tests.
const { spawnSync } = require('node:child_process');

const ORDER = ['saved', 'errors', 'config', 'engine', 'challenges', 'play'];
for (const name of ORDER) {
  const run = spawnSync(process.execPath, ['--test', `game/test/${name}.test.js`], { stdio: 'ignore' });
  if (run.status !== 0) process.exit(1);
}
