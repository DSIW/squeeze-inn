# Pass: docs consistency

Find places where the docs say something the code, the spec or another doc does not.

- Compare commands, file and folder names, counts and limits in `README.md`,
  `CLAUDE.md`, `game/README.md` and `docs/` with the repository (`package.json`
  scripts, real paths, `scripts/check-size.js`, `eslint.config.js`).
- Compare `docs/prd.md` and `docs/architecture.md` with `squeeze-inn.allium` and
  the code: rules, levels, targets, statuses and decisions.
- Check links and issue or pull request numbers that the docs mention.
- Run `npm run check:spec` and report anything that fails.
