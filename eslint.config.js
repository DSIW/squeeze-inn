const globals = require('globals');

// Browser files are classic scripts that share window.Engine and window.UI,
// so a misspelt name is a runtime error: no-undef catches it here.
const rules = {
  'no-undef': 'error', 'no-unused-vars': 'error', eqeqeq: 'error', 'no-shadow': 'error',
  complexity: ['error', 15], 'max-depth': ['error', 3],
  'max-lines-per-function': ['error', { max: 80, skipBlankLines: true, skipComments: true }],
};

module.exports = [
  { ignores: ['node_modules/**', 'test-results/**', 'playwright-report/**'] },
  { files: ['game/*.js', 'game/engine/*.js', 'game/ui/*.js'], languageOptions: { sourceType: 'script', globals: { ...globals.browser, ...globals.node } }, rules },
  { files: ['tests/browser/*.js'], languageOptions: { sourceType: 'commonjs', globals: { ...globals.node, ...globals.browser } } },
  { files: ['game/test/**/*.js', 'tests/**/*.js', 'scripts/*.js', '*.js'], languageOptions: { sourceType: 'commonjs', globals: globals.node },
    rules: { ...rules, 'max-lines-per-function': 'off', complexity: 'off', 'max-depth': 'off' } },
];
