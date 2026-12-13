# Squeeze Inn

Rules: `../squeeze-inn.allium`. Requirements: `../docs/prd.md`.
Architecture: `../docs/architecture.md`.

Play: open `index.html` in a browser. No build step, no server.

## Files

- `engine.js`: rules, no screen code
- `challenges.js`: the ten challenges and the level introductions
- `app.js`: screen and input
- `test/`: rule tests. `solutions.json` holds a winning game per challenge.

After changing a challenge, run `node game/test/find-solutions.js` from the
repository root, check its `complete` and `master` scores, and run `npm test`.

## Feedback

"Copy game report" copies the challenge and every move. Paste it with a
screenshot and one sentence about what you expected.
