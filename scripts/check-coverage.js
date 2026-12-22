// Runs the rule tests with coverage and fails when a file of game/engine is
// below the floor for lines, branches or functions. Browser-only lines are
// marked with node:coverage comments in the engine; nothing else is excluded.
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const FLOOR = 90;
const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'cov-')), 'lcov.info');
const run = spawnSync(process.execPath, [
  '--test', '--experimental-test-coverage', '--test-coverage-include=game/engine/*.js',
  '--test-reporter=dot', '--test-reporter-destination=stdout',
  '--test-reporter=lcov', `--test-reporter-destination=${out}`,
  ...fs.readdirSync('game/test').filter(f => f.endsWith('.test.js')).map(f => `game/test/${f}`),
], { stdio: ['ignore', 'inherit', 'inherit'] });
if (run.status !== 0) process.exit(run.status || 1);

const files = [];
let cur;
for (const line of fs.readFileSync(out, 'utf8').split('\n')) {
  const [key, value] = [line.split(':')[0], line.slice(line.indexOf(':') + 1)];
  if (key === 'SF') files.push(cur = { file: path.relative(process.cwd(), value), n: {} });
  else if (cur && ['LF', 'LH', 'BRF', 'BRH', 'FNF', 'FNH'].includes(key)) cur.n[key] = Number(value);
}
const pct = (hit, all) => (all ? (100 * hit) / all : 100);
let failed = false;
for (const { file, n } of files) {
  const got = { lines: pct(n.LH, n.LF), branches: pct(n.BRH, n.BRF), functions: pct(n.FNH, n.FNF) };
  const low = Object.keys(got).filter(k => got[k] < FLOOR);
  console.log(`${low.length ? 'FAIL' : 'ok  '} ${file}: lines ${got.lines.toFixed(1)}, branches ${got.branches.toFixed(1)}, functions ${got.functions.toFixed(1)}`);
  if (low.length) { failed = true; console.log(`     below ${FLOOR}%: ${low.join(', ')}`); }
}
if (failed) process.exit(1);
console.log(`Every engine file has at least ${FLOOR}% lines, branches and functions covered.`);
