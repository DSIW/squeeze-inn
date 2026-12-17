# Squeeze Inn

An original room-furnishing puzzle with fixed challenges. Working title.
Requirements: `docs/prd.md`.

## Layout

- `squeeze-inn.allium`: what the game does. The source of truth for behaviour.
- `game/engine/`: rules, no DOM, one small file per topic. `game/ui/`: the screen, one small file per job (state, feedback, board, texts, panel, gestures, main).
- `game/challenges.js`: the challenges. After a change: `node game/test/find-solutions.js`.
- `game/test/`: rule tests. `tests/browser/`: phone and desktop tests.
- The repository is public: no secrets or personal data in files or commits.
- `docs/plan.md`, `docs/software-factory.md`: where this is going.

## Commands

    npm ci
    npm test                    # rule tests
    npm run test:browser        # needs: npx playwright install chromium
    npm run lint                # ESLint and file sizes (300 lines per source file)
    npm run check:spec          # needs the allium CLI, 3.6.1

The game itself has no build step: open `game/index.html`.

## Done means

- A change in behaviour updates the spec in the same pull request.
- All four checks pass (lint, rule tests, browser tests, spec). Never remove or weaken a test, or raise a size or lint limit, to get there.
- For screen changes, look at the screenshots in `test-results/`.
- The game keeps working when opened from disk: no build step, no modules.

## Keep it original

Own name, art, rule text and puzzles. Do not copy another game's content.

## Commits

Conventional Commits: `type(scope): summary`. Pull request titles follow it too; CI checks them.

## Merging

Never push to `main`. Agents open pull requests and may squash-merge their own
when the merge gate in `docs/process.md` is met. Changes on its human list
(scope, requirements, rule meaning, CI, releases, settings) wait for the owner.
