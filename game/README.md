# Squeeze Inn

Rules: `../squeeze-inn.allium`. Requirements: `../docs/prd.md`.
Architecture: `../docs/architecture.md`.

Play: open `index.html` in a browser. No build step, no server.

## Files

- `engine/`: rules, no screen code: `geometry` (grid), `state`, `placing`, `reach`, `walls`, `score`, `play` (actions); `index.js` joins them for Node
- `challenges.js`: the ten challenges and the level introductions
- `ui/`: screen and input: `state` (screen state, preview), `feedback`, `board` and `panel` (drawing), `texts`, `gestures` (pointer state machine), `main` (wiring)
- `test/`: rule and play tests. `solutions.json` holds a winning game per challenge.
  `play.test.js` replays them and plays seeded random games; the same seed is
  always the same game. It also checks that every flat is tight.

After changing a challenge, run `node game/test/find-solutions.js [width] [id...]`
from the repository root. It prints the best score found, how many squares stay
spare and whether a skipped card still fits. Set the `complete` and `master`
scores (about 70% and 90% of the best), then run `npm test`. Delete a
challenge's entry in `solutions.json` first if it should be searched afresh.

## Feedback

"Copy game report" copies the challenge and every move. Paste it with a
screenshot and one sentence about what you expected.
