# Squeeze Inn prototype

One hand-made puzzle, to find out whether the game is fun. Rules: `../squeeze-inn.allium`.

Play: open `index.html` in a browser. No build step, no server.

Test: `node --test test/engine.test.js`

## Differences from the spec

- One fixed puzzle: no daily generation, no new day, no past days.
- The dead-end check searches for one legal room with a capped, partly random
  (but repeatable) search. A move is accepted only once
  a legal room has been found, so there are no dead ends, but the search may
  refuse a placement that an unusual room would allow.
- Results are stored in the browser only.
