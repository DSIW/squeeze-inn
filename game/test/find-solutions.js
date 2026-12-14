// Searches a good game for every challenge and records it in solutions.json.
// Run after changing a challenge: node game/test/find-solutions.js [width]
const fs = require('node:fs');
const path = require('node:path');
const { solve } = require('./solver.js');
const { list } = require('../challenges.js');

const file = path.join(__dirname, 'solutions.json');
const width = Number(process.argv[2] || 80);
const known = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};

for (const c of list) {
  const started = Date.now();
  let best = null;
  for (const seed of [1, 2, 3]) {
    const found = solve(c, { width, seed });
    if (found && (!best || found.state.result.total > best.state.result.total)) best = found;
  }
  const r = best.state.result;
  if (!known[c.id] || r.total > known[c.id].score) known[c.id] = { score: r.total, actions: best.actions };
  console.log(`${c.id}: found ${r.total} (left out ${r.leftOut}), ${Math.round((Date.now() - started) / 1000)}s`);
}
fs.writeFileSync(file, JSON.stringify(known) + '\n');
