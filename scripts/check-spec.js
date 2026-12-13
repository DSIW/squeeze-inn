// Runs `allium check` and fails on errors only; warnings and notes are printed.
const { spawnSync } = require('node:child_process');

const run = spawnSync('allium', ['check', 'squeeze-inn.allium'], { encoding: 'utf8' });
if (run.error) throw run.error;
const { diagnostics } = JSON.parse(run.stdout);
for (const d of diagnostics) console.log(`${d.severity}: ${d.location.file}:${d.location.line} ${d.message}`);
process.exit(diagnostics.some(d => d.severity === 'error') ? 1 : 0);
