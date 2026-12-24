// The engine files also run as plain scripts in the browser, where there is no
// `module`. The rule tests load them with require(), so this is the only place
// the browser way of loading is exercised without a browser.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const FILES = ['config'];

// Runs a file the way a <script> tag would: no `module`, `this` is the page.
function loadAsScript(name, page) {
  // The mutation run switches mutants on through this shared object; a fresh page would never see it.
  page.__stryker__ = globalThis.__stryker__;
  const source = fs.readFileSync(path.join(__dirname, '../engine', `${name}.js`), 'utf8');
  return vm.runInNewContext(source, page, { filename: `${name}.js` });
}

for (const name of FILES) {
  const exported = require(`../engine/${name}.js`);

  test(`${name}.js as a script: puts everything on Engine`, () => {
    const page = {};
    loadAsScript(name, page);
    assert.strictEqual(Object.keys(page.Engine).sort().join(), Object.keys(exported).sort().join());
    for (const key of Object.keys(exported)) assert.strictEqual(JSON.stringify(page.Engine[key]), JSON.stringify(exported[key]));
  });

  test(`${name}.js as a script: keeps what other files already put on Engine`, () => {
    const earlier = { fromAnotherFile: 1 };
    const page = { Engine: earlier };
    loadAsScript(name, page);
    assert.strictEqual(page.Engine, earlier);
    assert.strictEqual(page.Engine.fromAnotherFile, 1);
    for (const key of Object.keys(exported)) assert.ok(key in page.Engine, `${key} is missing`);
  });

  test(`${name}.js as a script: does not touch module`, () => {
    const page = {};
    loadAsScript(name, page);
    assert.strictEqual(typeof page.module, 'undefined');
  });
}
