# Architecture

Rule: add nothing until version 1 needs it.

## Decisions

| # | Decision | Why | Revisit when |
|---|---|---|---|
| 1 | Static web page: HTML, CSS, plain JavaScript | No server to run; works on phone and desktop | A native app is wanted |
| 2 | No framework, no build step, classic scripts | Opens straight from disk; nothing to upgrade | The screen code gets hard to follow (around 1,000 lines) |
| 3 | Rules in `engine.js`, no DOM; the screen only draws state and sends actions | Rules are testable; the screen can be redone | Never |
| 4 | Game state is plain data | Saving and undo are trivial; a result can be shared | Never |
| 5 | One SVG board, redrawn in full | Small board, simple code | Redraw is visibly slow |
| 6 | Challenges are data files, checked by a test | Adding a challenge needs no code | An editor is wanted |
| 7 | Results in `localStorage`, no accounts | Nothing personal to store or protect | Results must follow the player |
| 8 | Hosting on GitHub Pages | Free, deploys from `main` | A server is needed |
| 9 | Tests: `node:test`, Playwright (phone and desktop), `allium check` | Covers rules, screens and spec | |

## Deliberately not decided yet

Backend, TypeScript, offline or app-store packaging, translations, sound, and
how live Duett play works. Asynchronous Duett needs none of these: two players
open the same challenge and compare scores.

## Prototype or product?

Do not rewrite. The split between rules and screen is what a product needs, so
this code becomes the implementation.

Promote it once this set of changes is merged, in one small change of its own:
rename `prototype/` to `game/` and drop the word "prototype". From then on it is
held to product standards: every change has tests and matches the spec.

Still missing for version 1: challenges and levels, rule introductions, the
challenge list and target scores. If playtests show the core loop is not fun,
change the rules, not the architecture.
