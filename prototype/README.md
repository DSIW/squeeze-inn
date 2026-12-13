# Squeeze Inn prototype

One hand-made puzzle, to find out whether the game is fun. Rules: `../squeeze-inn.allium`.

Play: open `index.html` in a browser. No build step, no server.

Test: `node --test test/engine.test.js`

## Differences from the spec

The prototype predates version 1 of [`../docs/prd.md`](../docs/prd.md). It still:

- has one hand-made puzzle instead of levelled challenges
- has client wishes and mirroring
- refuses unreachable furniture and searches ahead for dead ends
- has no undo and cannot leave a room out
- requires one free square beside pieces that need no space
