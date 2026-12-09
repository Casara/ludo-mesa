# AGENTS.md

Guidance for AI coding agents working in this repository. `CLAUDE.md`
imports this file (`@AGENTS.md`) rather than duplicating it, so Codex,
Cursor and Claude Code all read the same instructions from one place.
See [README.md](README.md) / [README.pt-BR.md](README.pt-BR.md) for the
user-facing overview, [docs/regras.md](docs/regras.md) for the rules and
every option (in Portuguese), and [docs/conceito.md](docs/conceito.md) for
the original idea.

## What this is

**Ludo Mesa** is a Ludo board for games played around a table with a real
die: players roll the die and tap the number; the app shows the movable
pieces and their destinations, applies the agreed house rules and keeps the
game. It never rolls a die. It is a static PWA (React + TypeScript + Vite)
hosted on GitHub Pages, with no backend: the game lives in the browser's
localStorage and works offline.

It is the sibling of Bozó Placar (`../BozoPlacar`, `Casara/bozo-placar`)
and shares its structure, tooling and conventions. When something here
looks like Bozó Placar, it was copied from there on purpose; keep the two
in step when a shared piece (storage, theme, share, toast, install hint,
CI) improves.

The interface, the rules text and all user-facing strings are in Brazilian
Portuguese. Code, comments, commits and this file are in English.

## Commands

```sh
make install     # npm ci
make dev         # dev server at http://localhost:5173/ludo-mesa/ (also on the LAN: --host)
make check       # typecheck + lint + test + build: what CI runs
make preview     # build, then serve dist/ under /ludo-mesa/ like GitHub Pages
make lint-md     # markdownlint
make icons       # regenerate public/icons/*.png from the SVGs (ImageMagick 7)
make screenshots # retake docs/screenshots from the built site (Chrome/Chromium)
make design      # rebuild design/ludo-mesa.figcraft and public/og.png (figcraft-cli)
```

Always finish with `make check`. A wrong `base` path only shows up in the
built site, so check UI work with `make preview` too, not just `make dev`.

## Architecture

```text
src/domain/      game rules: plain TypeScript, no React, no browser APIs
  board.ts         geometry: colors, the 52-square track, starts, stars, home columns, bases
  rules.ts         Rules (one field per option of the manual), PRESETS, DEFAULT_RULES
  game.ts          Game = config + moves[]; getState, legalMoves, bonusMoves, play, undo
  ranking.ts       final ranking (order of finishing) and highlights
src/storage/     localStorage, behind a KeyValueStore interface (testable)
  persistence.ts   save/load/clear the game (validated by replay), last setup
  theme.ts         theme preference (light | dark | system)
  store.ts         KeyValueStore, key prefix, in-memory fallback
src/ui/          React: App (screen flow), screens/, components/, hooks/
  format.ts        every rule's wording (RULE_GROUPS), move and event texts
  components/Board.tsx  the SVG board, drawn from board.ts
src/styles/      theme.css (design tokens per theme), app.css (layout)
scripts/         screenshots.mjs, design.mjs, examples.mjs (example games for both)
```

ESLint enforces the boundaries (`eslint.config.js`): `src/domain` imports
nothing else from `src` and no React; `src/storage` imports no React or UI.

## Invariants

- **The game is its moves.** `Game` stores only the config (players with
  their colors, rules, `autoMove`) and the ordered `moves[]`. Piece
  positions, whose turn it is, extra rolls, a pending bonus, the 6s in a
  row, who finished and the statistics are all derived by replaying the
  moves (`getState`). Never add stored fields that duplicate derived state:
  undo drops moves from the end (the last move a player made, with the
  locked turns after it) and relies on this.
- **The turn is derived, not positional.** Unlike Bozó Placar, move `i` is
  not player `i % n`: a 6, a capture with "jogada extra" or a bonus keep the
  same player, and finished players are skipped. Only the replay knows.
- **A move records the die, not the result.** `{kind: 'move', roll, piece}`
  says what the physical die showed and which piece moved; `pass` is a roll
  no piece could use (legal only then); `bonus` is the piece that took a
  bonus advance. `play` accepts only what `legalMoves`/`bonusMoves` offer.
- **Pieces store progress, not squares.** `null` = base, 0–50 = track (0 is
  the color's start square), 51–55 = home column, 56 = center. Squares come
  from `cellOf`/`trackIndex` in `board.ts`; only track squares can be shared
  by colors.
- **Rules live in the domain only.** The UI draws what `getState`,
  `legalMoves` and `bonusMoves` say and never decides a rule. The wording of
  each option is in `RULE_GROUPS` (`src/ui/format.ts`): keep it, the rules
  dialog and `docs/regras.md` in step with the domain.
- **Saved games are replayed, not trusted.** `loadGame` rebuilds the game by
  replaying every saved move through `play`, so a corrupt save is reported
  as invalid. The rules are saved with the game. Changing the saved shape,
  or how an existing rule replays, means bumping `SCHEMA_VERSION`.
- **Games are immutable**; `game.ts` caches each game's replay in a
  `WeakMap`, so never mutate a `Game` or its `moves`.
- **Storage keys are prefixed** with `ludo-mesa:`. On GitHub Pages every
  project site of a user shares the `<user>.github.io` origin and its
  localStorage.
- **The base path `/ludo-mesa/` is set once**, in `vite.config.ts` (`base`,
  manifest `start_url`/`scope`, the service worker's navigation fallback, and
  `siteUrl`, used by the link-preview tags). `index.html` uses relative URLs
  and code uses `import.meta.env.BASE_URL`; never hard-code `/` paths.
- **The theme key `ludo-mesa:theme`** is read twice: by `src/storage/theme.ts`
  and by the inline script in `index.html` that applies the theme before the
  first paint. Keep them in step.
- **Colors only come from CSS custom properties** in `src/styles/theme.css`
  (`:root` = light, `[data-theme='dark']` = dark). The board's colors are in
  `:root` only: the board looks the same in both themes. Two exceptions,
  outside the stylesheet: the inline `<style>` in `index.html` copies
  `--color-bg` of each theme, and the manifest in `vite.config.ts` sets the
  brand navy as `theme_color` and `background_color`. `public/favicon.svg`
  and `scripts/icons.svg` use the board's colors as fixed values.

## Decisions (and why)

The larger decisions are recorded as ADRs in
[docs/architecture/](docs/architecture/):

- [0001](docs/architecture/adr-0001-game-as-list-of-moves.md) a game is its list of moves (turn derived by replay)
- [0002](docs/architecture/adr-0002-no-backend-local-storage.md) no backend: localStorage
- [0003](docs/architecture/adr-0003-sha256-repository.md) the Git repository uses SHA-256
- [0004](docs/architecture/adr-0004-ranking-and-end-of-game.md) play on after the winner; rank by order of finishing
- [0005](docs/architecture/adr-0005-physical-dice-only.md) physical dice only
- [0006](docs/architecture/adr-0006-configurable-rules.md) the manual's options, as presets and a custom set
- [0007](docs/architecture/adr-0007-svg-board-seats-by-color.md) the board in SVG; players sit at their color
- [0008](docs/architecture/adr-0008-locked-turns.md) locked turns pass without a roll

Write a new ADR (next number, same format) for a decision that had real
alternatives or would be costly to reverse; smaller ones stay in the list
below. ADRs are not edited to change a decision: a new one supersedes them.

- **No library beyond React and the build tooling**, as in Bozó Placar:
  Vite, Vitest, `vite-plugin-pwa`, ESLint + typescript-eslint + react-hooks.
  The property tests use a seeded PRNG written in the test, not a library.
- **TypeScript is pinned to `~6.0`**: typescript-eslint does not yet
  support TypeScript 7. Lift the pin with the matching `ignore` entry in
  `.github/dependabot.yml`. `@types/node` majors follow `.tool-versions`.
- **`glob` is overridden under `workbox-build`** (`overrides` in
  `package.json`). `vite-plugin-pwa → workbox-build` asks for `glob` 11,
  which (with its `minimatch`) has moderate advisories that are only fixed
  from `glob` 14.0.6; Dependabot cannot update past the range, and the fix
  npm suggests is a downgrade to `vite-plugin-pwa` 1.x. `workbox-build`
  only calls `globSync`, whose API is the same in `glob` 14, and the
  service worker's precache list was checked to be identical. It is
  build-time code either way: nothing from that chain ships in `dist/`.
  Remove the override once `workbox-build` accepts `glob` 14 or later.
- **No commercial names.** The manual's "Padrão Ludo King" preset is
  "Dinâmico" in the app; the board is the classic, generic one. Never put
  another app's name or look in the UI.
- **Moving is mandatory**; a roll with no possible move is recorded as a
  pass at once, with a toast. A voided third 6 also passes.
- **A locked player's turn passes without a roll** (ADR 0008): when no
  number lets them move, `passLocked` records a `locked` move after each
  move and on resume. `play` itself stays a single move, so saves replay
  as played. The UI never applies a move without `passLocked` after it.
- **"Mover sozinho quando só há um movimento"** is a setting in the config,
  not a rule: off by default, so everyone sees the move.
- **Combinations the manual does not detail** are decided in the domain and
  listed in `docs/regras.md`: a 6 plus a capture give one extra roll; a
  bonus nobody can use is lost; a bonus can capture and chain; a tower
  blocks rivals only, never its owner, and never the owner of a start
  square leaving its base; finished players' pieces leave play.
- **Same-place pieces are one option.** `legalMoves` offers the first piece
  of each position (base or square), so the list never shows duplicates.
- **The app offers its own installation** (`useInstallPrompt`), **shares
  with the Web Share API** (or copies), and **keeps the screen awake**
  during a game, as in Bozó Placar. `resultShareText` (`src/ui/share.ts`)
  is unit-tested.
- **The service worker auto-updates.** The game is saved after every move.

## Testing

`src/**/*.test.ts`, run by Vitest in Node (no DOM).

- `game.test.ts`: every option of the manual and every combination in
  `docs/regras.md`, built from real sequences of rolls.
- `property.test.ts`: 40 seeded random games under random rules, and 40
  four-player classic games (where towers lock players), up to 3000 moves
  each, played as the app does (`passLocked` after every move): pieces stay
  on the board, replaying a JSON copy gives the same state, undo matches
  the shorter replay, every locked turn was legal, captures equal pieces
  lost. A failure names its seed.
- `ranking.test.ts`, `persistence.test.ts` (with `memoryStore()`, never the
  real localStorage), `share.test.ts`.

There are no automated UI tests yet. UI changes are checked by hand (or with
a headless browser) on a phone (390 × 844) and a landscape tablet
(1180 × 820), in both themes. Check under `make dev` as well as `make
preview`: React's StrictMode (dev only) runs effect cleanups at once, so
also walk away from each screen (result → rematch / new setup).

React effects must use a braced body: a shorthand arrow returns its
expression, and React calls anything returned as the cleanup. ESLint
enforces this (`no-restricted-syntax` in `eslint.config.js`).

## Screenshots

`docs/screenshots/*.png` are used by both READMEs. They are generated by
`scripts/screenshots.mjs` (`make screenshots`), which loads example games
from `scripts/examples.mjs` (played with the real domain from fixed seeds)
through localStorage and captures the built site on a phone (390 × 844, 2×)
and a tablet (1180 × 820), with a fixed locale and time zone.

**The READMEs show every screen and state of the app, always current**
(the owner's standing request). After any visible UI change, in the same
change:

- retake the screenshots (`make screenshots`) and look at them;
- a new screen, dialog or state gets its own shot in `screenshots.mjs` and
  a place in both READMEs' screenshot sections, with alt text;
- update `scripts/design.mjs` and run `make design`, so the FigCraft file
  has it too.

`playwright-core` is installed on demand into `.cache/tools` (ignored by
git), not added to `package.json`. If port 4173 is taken (a preview of
Bozó Placar, say), `make screenshots` fails: free it first.

## Design

The board follows the classic Ludo board: four colored bases, a white
track, colored start squares and home columns, stars halfway. The UI around
it (navy header, cards, the turn bar) follows Bozó Placar. The icon is the
board's four corners around a die (`public/favicon.svg`; the maskable
variant is `scripts/icons.svg`).

- **`design/ludo-mesa.figcraft`** holds every screen in both themes. It is
  generated, not hand-drawn: `scripts/design.mjs` emits a FigCraft script
  and `make design` runs it headless with `figcraft-cli`. Colors are
  variables made from `theme.css` (collection "Tema", modes Claro and
  Escuro; the board's colors are fixed), icons are the paths of
  `Icons.tsx`, the board is drawn from `board.ts`, and the games and texts
  come from the real domain and `format.ts`. The output is byte-for-byte
  reproducible. `make design` runs twice: FigCraft's grid does not stretch
  a cell to its row as CSS does, so a first run measures the preset cards
  (`scripts/design-measure.mjs`) and the second gives each row the tallest
  card's height (`DESIGN_MEASURED`). `DESIGN_PREVIEW=dir node scripts/design.mjs` also exports
  every frame as PNG, to look at the result.
- **The code is the source of truth.** Explore in FigCraft, then bring the
  decision back into `theme.css` and the components, and rebuild the file.
- **`public/og.png`** (the link preview, 1200 × 630) is exported from the
  file's "Compartilhamento" page by the same run; `index.html` points
  `og:image` at it through `%SITE_URL%`. It is left out of the precache.
- **The FigCraft MCP server** is set up per machine in `.mcp.json` (ignored
  by git): `figcraft-cli mcp --attach 7979`, attached to the app started
  with `figcraft --control 7979`.

## Conventions

- Commits follow Conventional Commits (`feat:`, `fix:`, `docs:`,
  `chore(deps):` ...).
- User-facing documentation is bilingual: `README.md` (English) and
  `README.pt-BR.md` (Portuguese). Change both together.
- `CHANGELOG.md` follows Keep a Changelog.
- `.editorconfig`: 2 spaces, LF, final newline.
