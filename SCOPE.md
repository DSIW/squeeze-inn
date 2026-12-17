# Scope

What Squeeze Inn is, and what it is not. Triage and reviews judge requests
against this file. Details: `docs/prd.md` (requirements) and
`docs/architecture.md` (decisions); this file points to them and does not repeat them.

## Purpose

An original room-furnishing puzzle with fixed challenges, for solo play on phone
and desktop. Players fit furniture into flats, then draw rooms around it.

## In scope for version 1

- Fixed challenges in five levels, with a short introduction to each new rule.
- Undo within a room, and a clear explanation whenever a move is refused.
- Phone and desktop play, opened from a web page or from disk.
- Quality checks and tooling that keep this working: tests, lint, spec, CI.

## Planned later, not now

- A daily puzzle.
- Duett mode: two players fill the same flat and compare scores. Asynchronous first.
- Bonus rules ("client wishes").

These are welcome as ideas. They are not accepted into version 1.

## Out of scope

- Anything copied from another game: name, art, rule text or puzzles. This is a hard rule.
- Accounts, leaderboards and a backend, until `docs/architecture.md` changes.
- Mirroring pieces.
- A build step, a framework or ES modules: the game must work from disk.
- Real-time play.
- Ads and tracking.

## Deciding borderline requests

- A change in behaviour needs a spec update in the same pull request.
- Nothing personal goes into this public repository.
- Quality checks should run in seconds, not minutes.

## Changing this file

Only the owner changes it. A rejected idea may come back if the scope changes.
Rejected feature requests are recorded in `.out-of-scope/`, one file per idea,
and linked from the issue.
