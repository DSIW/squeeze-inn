// The engine files also run as plain scripts in the browser, where there is no
// `module`. The rule tests load them with require(), so this is the only place
// the browser way of loading is exercised without a browser.
// The page is another realm, so values are compared as JSON.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const FILES = ['config', 'reach'];

// The order of the <script> tags in the page: a file may use what comes before it.
const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const ORDER = [...html.matchAll(/<script src="engine\/(\w+)\.js">/g)].map(m => m[1]);

// Runs a file the way a <script> tag does: no `module`, `this` is the page.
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

test('the page lists the engine files in the order the tests assume', () => {
  for (const name of FILES) assert.ok(ORDER.includes(name), `${name} is not in index.html`);
});

for (const name of FILES) {
  const exported = require(`../engine/${name}.js`);

  test(`${name}.js as a script: puts everything on Engine`, () => {
    const page = {};
    loadWithEarlierFiles(name, page);
    for (const key of Object.keys(exported)) {
      assert.strictEqual(typeof page.Engine[key], typeof exported[key], `${key} is missing`);
      if (typeof exported[key] !== 'function') assert.strictEqual(JSON.stringify(page.Engine[key]), JSON.stringify(exported[key]));
    }
  });

  test(`${name}.js as a script: keeps what other files already put on Engine`, () => {
    const earlier = { fromAnotherFile: 1 };
    const page = { Engine: earlier };
    loadWithEarlierFiles(name, page);
    assert.strictEqual(page.Engine, earlier);
    assert.strictEqual(page.Engine.fromAnotherFile, 1);
    for (const key of Object.keys(exported)) assert.ok(key in page.Engine, `${key} is missing`);
  });

  test(`${name}.js as a script: does not touch module`, () => {
    const page = {};
    loadWithEarlierFiles(name, page);
    assert.strictEqual(typeof page.module, 'undefined');
  });
}
