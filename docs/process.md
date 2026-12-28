# Process

How work moves from idea to release, who decides, and what runs on their
own. Issues are the tracker: labels follow `/triage`.

## Commits and titles

[Conventional Commits](https://www.conventionalcommits.org): `type(scope): summary`,
types `feat`, `fix`, `docs`, `test`, `refactor`, `perf`, `build`, `ci`, `chore`,
`revert`; `!` after the type marks a breaking change. Pull requests are squash-merged,
so the **pull request title** is the commit on `main` and CI checks it
(`scripts/check-title.js`). Reference the issue in the body (`closes #12`).
Commits on a branch should follow it too, but only the title is enforced.

## Trunk-based development

`main` is the trunk and is always releasable: every merge publishes to Pages.

- **Short-lived branches.** One change per branch, from the current `main`,
  merged within a day. Use `type/short-name` (`fix/door-undo`, `docs/process`).
- **No stacking.** Do not build a pull request on another unmerged one. Split
  the work so each piece can merge alone, or merge the first piece before
  starting the next.
- **Small pull requests.** If a change cannot merge in a day, cut it smaller.
- **Unfinished work hides behind a flag**, never on a long-lived branch. A flag
  is a `?lab=name` URL parameter read in one place (`game/ui/main.js`); no flag
  exists yet, add the mechanism with the first feature that needs it. Remove the
  flag when the feature is finished.
- **No direct pushes to `main`.** The pull request is still the unit of CI and
  review; trunk-based means small and fast, not unreviewed.
- **Fix forward or revert.** A red `main` is fixed or reverted within the hour
  (see Rollback).

## Principles

- Everything that is cheap to undo runs without a person. A merge to `main` is
  cheap to undo (revert), so agents may merge, but only through the gate below.
- The tests are the confidence. If a risk is not covered by a check, the answer
  is a new check, not a person looking harder.
- Nothing personal goes into this public repository.

## Flow

1. **Find.** A person or the housekeeping task files an issue: `idea`, `needs-triage`.
2. **Triage.** `/triage` checks scope (`SCOPE.md`), duplicates and
   `.out-of-scope/`, and recommends a state. **Human gate:** the owner decides.
3. **Brief.** `ready-for-agent` issues carry an agent brief: acceptance
   criteria and what is out of scope.
4. **Build.** An agent works the issue on a branch and opens a pull request that
   closes it. Behaviour changes update the spec in the same pull request.
5. **Check.** CI runs lint and file sizes, rule tests, browser tests and the
   spec check. An independent review (`/code-review`) must have no open finding.
6. **Merge.** If the merge gate below is met, the agent squash-merges. Otherwise
   the pull request stays open for the owner and carries `needs-human`.
7. **Watch.** After a merge, CI and the Pages deploy on `main` must go green.
   If not, the agent reverts first and investigates afterwards.

## Merge gate

An agent may merge its own pull request into `main` only when all of these hold:

- Every CI check is green on the final commit.
- No test was removed or weakened, and no lint or size limit was raised.
- Behaviour changed only with tests that cover it.
- The independent review has no unresolved finding.
- The change is not on the human list below.

## Human gates

These always wait for the owner. The pull request gets `needs-human`.

- Changes to `SCOPE.md`, `docs/prd.md`, level design and challenge targets.
- Changes to the meaning of a rule in `squeeze-inn.allium` (wording fixes are fine).
- Anything outward-facing or hard to reverse: releases, the final name and trademark
  check, licences, legal pages, repository settings, secrets, branch protection.
- Raising a limit, removing a check, changing CI or this process.
- Moving an issue to `ready-for-agent`, and closing one as `wontfix`.
- Playtest feedback: whether it is fun is not a check.

## Who filed an issue

All issues are filed through the owner's GitHub account, so the author does not
tell them apart. Labels do:

| Label | Filed by |
|---|---|
| `by: housekeeping` | the weekly housekeeping task (its body ends with the pass and date) |
| `by: claude` | Claude in a session with the owner |
| none of these | the owner, or anyone else |

Agents add their label when they create an issue. Triage keeps it.

## Housekeeping

One scheduled task, weekly on Saturday mornings (08:00 UTC), keeps the repository in order. It finds
work and never changes code or docs: each run files at most two issues per pass
(six in all while the bug hunt is paused), labelled `idea` and `needs-triage`, after checking open issues
and `.out-of-scope/` for duplicates. A quiet pass files nothing. Instructions:
`docs/housekeeping/housekeeping.md`.

| Pass | Looks at |
|---|---|
| Architecture | file sizes, complexity, the engine/screen split, dead code |
| Docs consistency | docs that contradict the code, the spec or each other |
| Docs improvements | what a newcomer would miss; answered open questions |
| Bug hunt (paused) | many more seeded random games than CI plays, with fresh seeds; each bug comes with its seed |

Split a pass into its own task if it needs a different schedule (the bug hunt is
the likeliest). Later passes: balance check, spec drift, feature ideas.

## Confidence

What gives enough confidence to merge without a person:

| Covered today | Not yet covered |
|---|---|
| Rules: unit tests, ten recorded winning games, seeded random games, invariants, undo | Property-based and fuzz tests (#40) |
| Rules: every engine file has at least 90% of lines, branches and functions covered (`npm run test:coverage`) | Performance guard (#19) |
| Rules: mutation testing; every mutant of the engine is caught (100%, 796 mutants; started at 81.6%, #38) | |
| Challenges: solvable, tight, targets from a solver; one data test for all of them | |
| Saved games: damaged or old data starts over; spec constants match the code | |
| Screen: ten games played on desktop, two on phone; gestures; refusals | |
| Page: clean load, from disk, accessibility | |
| Spec: `allium check` | |

The mutation run (`.github/workflows/mutation.yml`, `npm run test:mutation`) takes about 4 minutes on GitHub
(about an hour on a two-core laptop). The weekly run reuses the previous result and only re-tests what changed,
and a pull request that changes engine files tests only those files. It fails when any mutant survives
(`thresholds.break` 100). A survivor is fixed with a test, with removal of code that cannot matter, or, for a
mutant no test can tell apart, with a `// Stryker disable` comment that says why (an owner decision).

The "not yet covered" column is the backlog that matters most. Work from it
before widening what agents may merge.

## Rollback

A revert pull request is the first response to a red `main`. Reverts of agent
merges may be merged by the agent straight away once CI is green.

## Weekly loops

Two more scheduled tasks run on Mondays (the second an hour after the first). Like housekeeping they only file issues, at most five per run, and never push or open pull requests. Instructions are in `docs/loops/`.

| Loop | Looks at |
|---|---|
| Architecture review | missing domain concepts, spec and code agreeing on the model, one word per idea, engine/screen boundaries |
| Bug hunt | many seeded random games, recorded solutions, undo, save and restore |

Issues that would add, rename or remove a domain entity are labelled `needs-human`.
