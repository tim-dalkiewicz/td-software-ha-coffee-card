# Instructions for AI coding agents

This is a Home Assistant Lovelace card for Home Connect coffee machines (TypeScript + Lit),
distributed via HACS. What the card does is described in [README.md](README.md); how to work on it
(setup, commands, project structure, code rules, commit and release conventions) in
[CONTRIBUTING.md](CONTRIBUTING.md). Read both before changing anything. The points below only add
what is specific to working as an agent.

## Workflow

- Work on a branch, never directly on `main`. Merge into `main` only when the owner asks for it.
- Write the failing test first, then the code (test-driven).
- Before every commit: `npm run check` must pass. After code changes also run `npm run coverage`
  and commit the updated `docs/images/coverage.svg`.
- Report results as they are: name failing checks, skipped steps and anything you could not verify.

## Things to know

- There is no access to a real Home Assistant or coffee machine. The owner tests on the device;
  verify changes with tests and, for layout, the demo page (`demo/index.html`). Say explicitly when
  a change still needs a test on the real machine.
- Facts about the `home_connect` integration (translation keys, action fields, entity states) must
  come from the Home Assistant core source, not from memory. Record new keys only in
  `src/home-connect/keys.ts`.
- Behaviour visible to users needs English and German texts and, where users see or configure
  something new, a README update.
- Do not edit `CHANGELOG.md` or the version in `package.json`; release-please maintains both.
- Do not publish anything (push, create the GitHub repository, tag a release) without the owner's
  explicit go-ahead.
