# Architecture

Rule: add nothing until version 1 needs it.

## Decisions

| # | Decision | Why | Revisit when |
|---|---|---|---|
| 1 | Static web page: HTML, CSS, plain JavaScript | No server to run; works on phone and desktop | A native app is wanted |
| 2 | No framework, no build step, classic scripts | Opens straight from disk; nothing to upgrade | A single file passes about 300 lines, or a build step is wanted |
| 2b | The screen is split by job in `ui/`: state, feedback, drawing, texts, a pointer state machine (`gestures`: idle, pressed, holding, dragging) and `main` | Gestures are testable apart from the game; drawing has no event code | A framework is wanted |
| 3 | Rules in `engine/` (small files per topic), no DOM; the screen only draws state and sends actions | Rules are testable; the screen can be redone | Never |
| 4 | Game state is plain data | Saving and undo are trivial; a result can be shared | Never |
| 5 | One SVG board, redrawn in full | Small board, simple code | Redraw is visibly slow |
| 6 | Challenges are data files, checked by tests: solvable, tight, replayed on screen | Adding a challenge needs no code | An editor is wanted |
| 7 | Results in `localStorage`, no accounts | Nothing personal to store or protect | Results must follow the player |
| 8 | Hosting on GitHub Pages | Free, deploys from `main` | A server is needed |
| 9 | Tests: `node:test`, Playwright (phone and desktop), `allium check` | Covers rules, screens and spec. Play tests are deterministic: recorded games and seeded random games, never luck | |

## Deliberately not decided yet

Backend, TypeScript, offline or app-store packaging, translations, sound, and
how live Duett play works. Asynchronous Duett needs none of these: two players
open the same challenge and compare scores.

## From prototype to product

The first prototype was not rewritten: the split between rules and screen is
what a product needs. It now lives in `game/` and is held to product standards:
every change has tests and matches the spec.

Challenges, levels, rule introductions, the challenge list and target scores
are built. What is left for version 1 is in `docs/prd.md` (Status) and the open
issues: playtests with real people and a tighter level 5. If playtests show the
core loop is not fun, change the rules, not the architecture.
