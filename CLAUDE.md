# Squeeze Inn

An original room-furnishing puzzle with fixed challenges. Working title.
Requirements: `docs/prd.md`. The prototype still lags behind the spec.

## Layout

- `squeeze-inn.allium`: what the game does. The source of truth for behaviour.
- `prototype/engine.js`: rules, no DOM. `prototype/app.js`: screen and input.
- `prototype/test/`: rule tests. `tests/browser/`: phone and desktop tests.
- The repository is public: no secrets or personal data in files or commits.
- `docs/plan.md`, `docs/software-factory.md`: where this is going.

## Commands

    npm ci
    npm test                    # rule tests
    npm run test:browser        # needs: npx playwright install chromium
    npm run check:spec          # needs the allium CLI, 3.6.1

The game itself has no build step: open `prototype/index.html`.

## Done means

- A change in behaviour updates the spec in the same pull request.
- All three checks pass. Never remove or weaken a test to get there.
- For screen changes, look at the screenshots in `test-results/`.
- The game keeps working when opened from disk: no build step, no modules.

## Keep it original

Own name, art, rule text and puzzles. Do not copy another game's content.

## Merging

Only the owner merges. Agents open pull requests and never push to `main`.
