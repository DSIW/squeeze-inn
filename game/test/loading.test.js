// The engine files also run as plain scripts in the browser, where there is no
// `module`. The rule tests load them with require(), so this is the only place
// the browser way of loading is exercised without a browser.
// The page is another realm, so values are compared as JSON.
const test = require('node:test');
const assert = require('node:assert');
const { ORDER, loadWithEarlierFiles } = require('./script-page.js');

const FILES = ['config', 'geometry', 'state', 'reach', 'placing', 'score', 'walls', 'saved', 'play'];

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
