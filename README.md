# Squeeze Inn

An original room-furnishing puzzle (working title). Fit furniture cards onto a
floor plan, then draw walls and doors so every piece you use can be reached.
Ten fixed challenges in five levels, from one ready-made room to a three-room flat.

**Play it: https://dsiw.github.io/squeeze-inn/** (phone and desktop)

## How it plays

- A card shows two pieces. Place one or skip the card; pieces can be turned, not mirrored.
- Drag a piece onto the plan (or tap a square), tap the preview to turn it, hold it or press Place.
- Dashed squares must stay free and reachable. Everything unreachable scores 0.
- From level 3 you place the front door first, then draw each room's walls and door.
- Undo works within the current room. Leaving a room out costs 3 points.
- Reach the target score to complete a challenge, a higher one to master it.

The game is made by an AI agent working with its owner. The rules, art and puzzles are our own.

## Run it

Open `game/index.html` in a browser. No build step, no server, works from disk.

## Develop

    npm ci
    npm run lint                # ESLint and file sizes
    npm test                    # rule and play tests
    npm run test:coverage       # the same, and at least 90% of each engine file covered
    npm run test:mutation       # StrykerJS on the engine; fails on any surviving mutant; about an hour on a laptop; CI runs it weekly and on engine changes
    npm run test:browser        # needs: npx playwright install chromium
    npm run check:spec          # needs the allium CLI, 3.6.1

| Where | What |
|---|---|
| `squeeze-inn.allium` | What the game does: the source of truth for behaviour |
| `docs/prd.md` | Requirements |
| `docs/architecture.md` | Decisions and why |
| `docs/plan.md`, `docs/software-factory.md` | Where this is going, how it is built |
| `game/` | The game: `engine/` (rules), `ui/` (screen), `challenges.js`, tests; see `game/README.md` |
| `tests/browser/` | Phone and desktop tests |

CI runs all four checks on every pull request. Merging to `main` publishes the
game to GitHub Pages.

See `CLAUDE.md` for the rules agents follow. Agents may merge their own pull request when the gate in `docs/process.md` is met; changes to scope, requirements, rule meaning, CI and releases wait for the owner.
