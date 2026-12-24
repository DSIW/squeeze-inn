// Loads engine files the way the page does: as plain scripts, no `module`, `this` is the page.
// Shared by the tests that check the browser way of loading.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// The order of the <script> tags in the page: a file may use what comes before it.
const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const ORDER = [...html.matchAll(/<script src="engine\/(\w+)\.js">/g)].map(m => m[1]);

function loadAsScript(name, page) {
  const source = fs.readFileSync(path.join(__dirname, '../engine', `${name}.js`), 'utf8');
  // The mutation run switches mutants on through this shared object; a fresh page would never see it.
  page.__stryker__ = globalThis.__stryker__;
  return vm.runInNewContext(source, page, { filename: `${name}.js` });
}

// Loads the files before `name`, then `name` itself.
function loadWithEarlierFiles(name, page) {
  for (const earlier of ORDER.slice(0, ORDER.indexOf(name))) loadAsScript(earlier, page);
  loadAsScript(name, page);
}

module.exports = { ORDER, loadAsScript, loadWithEarlierFiles };
