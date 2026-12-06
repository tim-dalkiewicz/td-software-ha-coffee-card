# Contributing

Thanks for helping with the TD - Coffee Card! Bug reports, ideas, reports about
other coffee machines and pull requests are all welcome. How to install and configure the card is
described in the [README](README.md); this file is about working on the card itself.

## Reporting bugs, ideas and devices

Keep issues short and to the point: one topic per issue, with the details that help to understand
or reproduce it – but nothing a reader has to dig through. Open an
[issue](../../issues/new/choose) and pick one of the forms:

- **Bug report** – something on the card does not work as expected.
- **Feature request** – an idea or improvement.
- **Device report** – the card works (or partly works) with a coffee machine not yet listed under
  _Tested devices_ in the README. The checklist below shows what to try.

Problems with the Home Connect integration itself (missing entities, failing Home Connect actions
outside this card) belong to the [Home Assistant core repository](https://github.com/home-assistant/core/issues).

### Testing on a real machine

1. The card appears in the card picker; after selecting the coffee machine its entities are
   discovered automatically.
2. Machine off → only "Turn on"; one tap turns it on.
3. While warming up/rinsing → favorites visible, greyed out, state "Warming up / rinsing…" (not
   "Brewing"). The ⏻ icon in the top right turns the machine off.
4. Ready → favorites enabled. Create "Café Crema" (coffee, 150 ml, strong); **place a cup**; one
   tap brews.
5. While brewing → drink name, progress, "Stop" works.
6. Disable remote start on the machine → favorites locked, reason shown.
7. Water tank empty → notice shown and favorites locked.
8. Enable "Ask for confirmation before brewing" → the confirmation prompt appears.

## Development setup

You need Node.js 22 or newer.

```bash
npm ci                # installs dependencies and the commit-msg hook
npm test              # unit tests (Vitest)
npm run coverage      # tests with coverage report (coverage/index.html) and updated coverage badge
npm run typecheck     # TypeScript check (strict)
npm run lint          # ESLint: typescript-eslint (recommended + stylistic, type-checked) + Lit rules
npm run format        # Prettier formats all files
npm run check         # typecheck, lint, format check and tests at once
npm run build         # → dist/td-software-coffee-card.js
```

**Preview without Home Assistant:** after `npm run build`, run `python3 -m http.server` in the
project folder and open `http://localhost:8000/demo/`. The demo page shows the card in several
states with demo data.

**Trying it in your Home Assistant:** install the built file as described under _Option B: manual_
in the README, and raise the `?v=` number of the resource after every new build.

## Project structure

```
src/
  index.ts                  registers card and editor with Home Assistant
  constants.ts              element names and card picker texts
  card/                     the dashboard card (component + styles)
  editor/                   the visual editor; card-form.ts and favorite-form.ts hold the pure form logic
  home-connect/             everything specific to the home_connect integration
    keys.ts                 translation keys and prefixes the card relies on
    discovery.ts            finds a device's entities and the coffee machines
    machine-state.ts        derives off / warming / ready / brewing / blocked
    catalog.ts              static program and option data of the Home Connect API
    programs.ts             programs and option ranges, from the machine or the catalog
    labels.ts               display names of programs and option values
    start-favorite.ts       starts a favorite
  i18n/localize.ts          English and German UI texts
  types/                    Home Assistant API types and the card's config types
test/                       mirrors src/; fixtures.ts builds a fake `hass`
scripts/                    coverage badge generator
demo/index.html             preview page with demo data
```

## Code rules

- **Readable first:** code should explain itself. Use meaningful names for functions, variables and
  CSS classes, keep functions small and focused, and prefer the simple solution. Keep it concise,
  but never at the cost of readability for humans – no cryptic abbreviations or clever one-liners.
  Comments explain _why_, not _what_.
- **Style** is enforced, not discussed: `.editorconfig` (LF, 2 spaces, UTF-8), Prettier
  (`.prettierrc.json`, line length 100) and ESLint (`eslint.config.js`). Run `npm run format`
  before committing.
- **Tests:** every new or changed behaviour gets a test. Coverage must stay at or above 90 % for
  lines, statements, functions and branches; `npm run coverage` fails otherwise. It also updates
  `docs/images/coverage.svg` – commit it, CI checks that it is current.
- **Home Assistant keys** (translation keys, program and option prefixes) live only in
  `src/home-connect/keys.ts`.
- **UI texts** go into `src/i18n/localize.ts` in English and German.
- **Visible changes** to the card or the editor: add before/after screenshots to the pull request,
  and update the README if users see or configure something new.

## Commits and pull requests

Commit messages and pull request titles follow
[Conventional Commits](https://www.conventionalcommits.org/), because release-please derives the
version and the changelog from them:

| Type        | Use for                                   | In the changelog |
| ----------- | ----------------------------------------- | ---------------- |
| `feat:`     | new features                              | Features         |
| `fix:`      | bug fixes                                 | Bug Fixes        |
| `perf:`     | performance improvements                  | Performance      |
| `docs:`     | documentation only                        | –                |
| `refactor:` | code changes without behaviour change     | –                |
| `test:`     | tests only                                | –                |
| `ci:`       | GitHub workflows                          | –                |
| `chore:`    | tooling, dependencies, other housekeeping | –                |

A breaking change (existing dashboards need changes) is marked with `!` (`feat!: …`) or a
`BREAKING CHANGE:` footer, and the pull request explains how to migrate.

The `commit-msg` hook (husky + commitlint) rejects other messages locally. CI checks `npm run check`,
coverage, the build, the commit messages of a pull request and its title – the title becomes the
commit message when squash-merging.

## Releases

Releases are made by [release-please](https://github.com/googleapis/release-please); do not change
the version in `package.json` by hand. release-please keeps a release pull request open with the
next version and the updated `CHANGELOG.md`. Merging it tags the release, and the release workflow
attaches `td-software-coffee-card.js` for HACS.

| Commit                                   | Next version (before 1.0) | Next version (from 1.0) |
| ---------------------------------------- | ------------------------- | ----------------------- |
| `fix:`                                   | 0.1.0 → 0.1.1             | 1.2.0 → 1.2.1           |
| `feat:`                                  | 0.1.0 → 0.2.0             | 1.2.0 → 1.3.0           |
| `feat!:` or a `BREAKING CHANGE:` footer  | 0.1.0 → 0.2.0             | 1.2.0 → 2.0.0           |
| `docs:`, `refactor:`, `test:`, `chore:`… | no release on their own   | no release on their own |

Dependabot opens weekly update pull requests (`.github/dependabot.yml`). Updates of `lit`, which is
bundled into the card, are committed as `fix(deps):` and lead to a patch release; dev tooling
(`chore(deps-dev):`) and GitHub Actions (`ci:`) updates do not.
