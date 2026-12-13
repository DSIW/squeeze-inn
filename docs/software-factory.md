# Software factory

Goal: you describe a change, an agent builds it, machines check it, you judge it.

    issue -> agent writes branch + pull request -> automatic checks
          -> preview link -> you play and merge -> deploy

## What we need

| Part | Purpose | Today |
|---|---|---|
| Specification | What the game does; agents change it first | `squeeze-inn.allium` |
| Agent instructions (`CLAUDE.md`) | Commands, conventions, what "done" means | Done |
| Backlog (GitHub Issues + template) | One small change with acceptance criteria each | Template done |
| Rule tests | Catch broken rules | 9 engine tests, in CI |
| Spec check (`allium check`) | Catch a broken specification | In CI |
| Browser tests (Playwright, phone and desktop) | Catch broken screens; screenshots for review | In CI |
| CI (GitHub Actions) | Run all checks on every pull request | Done |
| Agent runner (Claude Code GitHub Action) | Turn an issue into a pull request | Set up, switched off |
| Automated code review | Second look before yours | Set up, switched off |
| Preview and hosting | Play `main` on your phone; screenshots per pull request | GitHub Pages, to be switched on |
| Merge gate | Nothing reaches `main` unchecked | Branch protection, to be switched on |

## Needed from you

1. **Agent credential**, stored as a repository secret: either
   `CLAUDE_CODE_OAUTH_TOKEN` (from `claude setup-token`, uses your subscription)
   or `ANTHROPIC_API_KEY` (billed per use). Never paste it into a chat or file.
2. **GitHub token permissions** for this repo: Contents, Issues, Pull requests
   and Workflows, read and write. Allow Actions to open pull requests.
3. **Hosting:** the repository is public. Set Settings -> Pages -> Source to
   "GitHub Actions" once.
4. **A budget limit** for agent runs and CI minutes.

## Rules for the factory

- Only you merge. Changes reach `main` through a pull request that passes CI.
- A change to game behaviour updates the specification in the same pull request.
- Agents do not weaken or delete tests to get a pass.
- Fun, difficulty and looks are judged by people, not by tests.

## Build order

1. `CLAUDE.md` and CI with the existing tests and spec check
2. Browser tests with screenshots
3. Preview hosting
4. Agent on issues, with a turn limit per run
5. Automated review

## Switching the agent on

1. Install the Claude GitHub App on this repository: https://github.com/apps/claude
2. `claude setup-token`, then `gh secret set CLAUDE_CODE_OAUTH_TOKEN` (paste at
   the prompt)
3. `gh variable set CLAUDE_ENABLED --body true`
