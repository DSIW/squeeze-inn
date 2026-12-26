# Threat note

Short on purpose: the game is a static page with no server, no accounts and no data collection.

## What the page does

- Loads only its own files: `game/index.html`, `game/engine/*.js`, `game/challenges.js`, `game/ui/*.js`. No third-party script, font, image or request.
- Stores one thing: the saved game, as text in the browser's `localStorage`. It never leaves the device.
- Runs from `file://` and from GitHub Pages with no build step.

## Protections

- **Content-Security-Policy** (meta tag in `game/index.html`): scripts only from the page's own files, no outside requests (`connect-src 'none'`), no `<base>`, no forms. Inline styles are allowed because the page has a `<style>` block; inline scripts and event attributes are not. A browser test (`tests/browser/page.spec.js`) checks that an injected script does not run and an outside request is blocked.
- **Damaged or old saved data** starts over instead of crashing (`game/engine/saved.js`, tests in `saved.test.js`, `saved-fields.test.js` and `page.spec.js`).
- **No data collection:** no analytics, error tracking or cookies. Adding any needs the owner's decision first.

## Known and accepted

- **Names from saved data reach `innerHTML`.** A saved piece's `name` is checked to be a string, then drawn into the board (`game/ui/footprint.js`). Someone who can write this site's `localStorage` can already run script on it, so this adds nothing for an attacker, and the CSP stops injected markup from running script anyway. If saved names are ever shared between people (export, share links), escape them or check them against the challenge's own names first.
- **`npm audit` reports 4 moderate findings, all in dev dependencies** (checked 2026-12-26): `@stryker-mutator/core` and `minimatch` (denial of service through glob patterns) and `typed-rest-client` and `qs` (denial of service in query-string handling). None ships in `game/`, none handles input from outside the repository (Stryker reads this repository's own files), and `npm audit fix` finds no safe update. The only offered fix is `npm audit fix --force`, which downgrades Stryker to 6.4.1 and loses the mutation tests' current setup. Accepted until Stryker releases a fixed dependency; look again when `npm audit` changes.

## Out of scope

Servers, accounts, payments and personal data do not exist here. If any is added, this note is wrong and needs a new look.
