# Software factory

Goal: you describe a change, an agent builds it, machines check it, you judge it.

    issue -> agent writes branch + pull request -> automatic checks
          -> preview link -> you play and merge -> deploy

## What we need

| Part | Purpose | Today |
|---|---|---|
| Specification | What the game does; agents change it first | `squeeze-inn.allium` |
| Agent instructions (`CLAUDE.md`) | Commands, conventions, what "done" means | Missing |
| Backlog (GitHub Issues + template) | One small change with acceptance criteria each | Missing |
| Rule tests | Catch broken rules | 9 engine tests |
| Spec check (`allium check`) | Catch a broken specification | Run by hand |
| Browser tests (Playwright, phone and desktop) | Catch broken screens; screenshots for review | Missing |
| CI (GitHub Actions) | Run all checks on every pull request | Missing |
| Agent runner (Claude Code GitHub Action) | Turn an issue into a pull request | Missing |
| Automated code review | Second look before yours | Missing |
| Preview and hosting | Play each change on your phone | Manual claude.ai page |
| Merge gate | Nothing reaches `main` unchecked | Missing |

## Needed from you

1. **Agent credential**, stored as a repository secret: either
   `CLAUDE_CODE_OAUTH_TOKEN` (from `claude setup-token`, uses your subscription)
   or `ANTHROPIC_API_KEY` (billed per use). Never paste it into a chat or file.
2. **GitHub token permissions** for this repo: Contents, Issues, Pull requests
   and Workflows, read and write. Allow Actions to open pull requests.
3. **Hosting choice.** On GitHub Free, Pages needs a public repository. To stay
   private, use a host that deploys from private repos (e.g. Cloudflare Pages).
4. **A budget limit** for agent runs and CI minutes.

## Rules for the factory

- Only you merge. GitHub may not enforce this on a free private repository.
- A change to game behaviour updates the specification in the same pull request.
- Agents do not weaken or delete tests to get a pass.
- Fun, difficulty and looks are judged by people, not by tests.

## Build order

1. `CLAUDE.md` and CI with the existing tests and spec check
2. Browser tests with screenshots
3. Preview hosting
4. Agent on issues, with a turn limit per run
5. Automated review
