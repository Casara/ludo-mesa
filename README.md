# Ludo Mesa

[![CI](https://github.com/Casara/ludo-mesa/actions/workflows/ci.yml/badge.svg)](https://github.com/Casara/ludo-mesa/actions/workflows/ci.yml)
[![Deploy](https://github.com/Casara/ludo-mesa/actions/workflows/pages.yml/badge.svg)](https://github.com/Casara/ludo-mesa/actions/workflows/pages.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

A Ludo board for playing **around a table with a real die**. You roll the
die; the app is the board and the referee. It shows which pieces can move
and where each one would land, applies the house rules you agreed on, and
never rolls a die itself.

Leia isto em [português (Brasil)](README.pt-BR.md).

**Open it:** <https://casara.github.io/ludo-mesa/>

## Features

- Tap the number the die shows; the movable pieces get a ring, and their
  destinations a dashed circle (red when the move captures). Tap the piece,
  its destination or the move in the list under the board. Each piece
  shows its number, the one the moves and the log use ("Peão 2: anda 3").
- Every option of the rules manual ([docs/regras.md](docs/regras.md)):
  leaving the base with 6 or with 1 and 6, a quick start with one piece out,
  three 6s in a row, safe squares, what a capture gives (nothing, another
  roll, or a +10/+20 bonus advance), towers, exact count or bounce back at
  the center, full or quick game.
- Three presets: **Clássico brasileiro**, **Dinâmico** and **Turbo**, plus
  **Personalizado**. The rules of the game in progress are one tap away.
- A roll that no piece can use is passed on its own, with a notice. Moving
  is mandatory otherwise.
- A player who cannot move with any number (every piece stuck behind a
  tower, say) has the turn passed without rolling, until they can move.
- 2 to 4 players, each at their color's corner, playing clockwise.
- Play goes on after the winner to rank everyone (or stops at the winner,
  as in Turbo). The result lists the order of finishing and the highlights:
  most captures, most 6s, most pieces lost.
- Undo as many moves as you like, even after the game ends. The game is
  saved after every move.
- Share the app, or a game's result as text, through the phone's share
  sheet (WhatsApp, Telegram, e-mail...); where there is none, the text is
  copied.
- Made for a tablet lying on the table, and works on a phone. Light, dark
  and system themes; the board keeps its colors in both.
- Installable as an app (PWA), works offline, keeps the screen on during a
  game.

## The rules in short

| Preset | Leaving the base | Three 6s | Safe squares | Capture | Towers | Center | Wins with |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Clássico brasileiro | 1 or 6 | no limit | start squares | nothing | block | exact | 4 pieces |
| Dinâmico | 6 only | void | starts and stars | extra roll | immune | exact | 4 pieces |
| Turbo | 1 or 6, one piece out | void | start squares | nothing | immune | bounce back | 2 pieces |

Every option, and what the app does where the manual is silent, is in
[docs/regras.md](docs/regras.md) (Portuguese).

## Screenshots

Every screen of the app, retaken from the code by `make screenshots`.

### Setup

Players sit at their color's corner; choose who starts and the rules.
The "Personalizado" card opens every option of the manual, starting from
the rules chosen.

| Phone | Dark theme | Adjusting the rules |
| :---: | :---: | :---: |
| <img src="docs/screenshots/setup-phone.png" width="240" alt="Setup screen: four colors with names, who starts, the presets"> | <img src="docs/screenshots/setup-phone-dark.png" width="240" alt="Setup screen in the dark theme"> | <img src="docs/screenshots/rules-editor-phone.png" width="240" alt="The rules editor: one single choice per group of the manual"> |

<img src="docs/screenshots/setup-tablet.png" alt="Setup screen on a tablet">

### Game

On a tablet lying on the table, the board fills the left side. Ana rolled a
3: two pieces can move, and one of them captures Caio's piece (red dashed
circle).

<img src="docs/screenshots/game-tablet.png"
  alt="Game on a tablet: the board, Ana's movable pieces with rings, the die pad with 3 selected and the two moves">

<img src="docs/screenshots/game-tablet-dark.png" alt="Game on a tablet in the dark theme">

On a phone the board is on top:

| Waiting for the die | Choosing a piece | Dark theme | Bonus advance |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/game-phone.png" width="190" alt="Game on a phone: whose turn it is and the die pad"> | <img src="docs/screenshots/game-phone-pick.png" width="190" alt="A 3 selected: the movable pieces and their destinations"> | <img src="docs/screenshots/game-phone-dark.png" width="190" alt="Game on a phone in the dark theme"> | <img src="docs/screenshots/game-phone-bonus.png" width="190" alt="After a capture with the bonus rule: choose a piece to move 20 squares"> |

When someone finishes and the game goes on for the other places:

<img src="docs/screenshots/game-tablet-finish.png" alt="Duda finished first: a dialog announces it, and the game goes on">

When a move leaves the next player with no number that moves (here, Ana's
tower on the red start blocks Bia's last piece), their turn passes on its own:

<img src="docs/screenshots/game-tablet-locked.png" alt="Ana's tower blocks Bia's piece: Bia's turn passes">

### Result

The order of finishing and the highlights of the game.

| Result | Dark theme | Turbo, stopped at the winner |
| :---: | :---: | :---: |
| <img src="docs/screenshots/result-phone.png" width="240" alt="Result: the ranking, highlights and the final board"> | <img src="docs/screenshots/result-phone-dark.png" width="240" alt="Result in the dark theme"> | <img src="docs/screenshots/result-phone-turbo.png" width="240" alt="Result of a Turbo game, the others ranked by pieces home and squares covered"> |

Where there is no share sheet, "Compartilhar resultado" copies the text:

<img src="docs/screenshots/result-tablet.png" alt="Result on a tablet, with the message Resultado copiado">

### Rules, saved games, confirmations

| Rules | Saved game | Unreadable save | Discarding a game |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/rules-phone.png" width="190" alt="Rules: how to play and the options chosen"> | <img src="docs/screenshots/resume-phone.png" width="190" alt="Startup with a saved game: continue it or discard it"> | <img src="docs/screenshots/invalid-save-phone.png" width="190" alt="Startup with a saved game that could not be read, offering to discard it"> | <img src="docs/screenshots/discard-phone.png" width="190" alt="Confirmation before discarding the current game, in the dark theme"> |

<img src="docs/screenshots/rules-tablet.png" alt="The rules of the game in progress, on a tablet in the dark theme">

## Your data stays on the device

There is no server and no account. The current game is saved in the
browser's storage after every move, on that device only: it does not sync
between devices. Clearing the browser data erases it.

The app makes no network requests of its own after loading: no analytics,
no cookies, no fonts or scripts from other sites.

## Development

Requires Node.js 22 or newer (see `.tool-versions`).

```sh
make install   # npm ci
make dev       # http://localhost:5173/ludo-mesa/, also on your local network
make check     # typecheck, lint, tests, build
make preview   # serve the production build as GitHub Pages will
make screenshots  # retake docs/screenshots (needs Chrome or Chromium)
make design    # rebuild design/ludo-mesa.figcraft and public/og.png (needs FigCraft)
make help      # every target
```

The game rules live in `src/domain/` as plain TypeScript, independent of
React and covered by unit tests and by property tests that play thousands
of random moves under random rules. See [AGENTS.md](AGENTS.md) for the
architecture, invariants and design decisions, and
[docs/architecture/](docs/architecture/) for the architecture decision
records (ADRs). The idea behind the app is in
[docs/conceito.md](docs/conceito.md) (Portuguese).

Every screen, in both themes, is also in
[design/ludo-mesa.figcraft](design/ludo-mesa.figcraft), a FigCraft file
rebuilt from the code by `make design`: its colors are variables made from
the app's theme, and its board and games come from the real domain.

Ludo Mesa is the sibling of [Bozó Placar](https://github.com/Casara/bozo-placar),
a score keeper for the dice game General Bozó, and shares its structure.

## Deploying to GitHub Pages

Every push to `main` builds, tests and publishes the site
(`.github/workflows/pages.yml`). Once, after creating the repository:

1. Create `https://github.com/Casara/ludo-mesa` with **SHA-256** as the
   object format (see [ADR 0003](docs/architecture/adr-0003-sha256-repository.md))
   and push the code.
2. In the repository, open **Settings → Pages** and under **Build and
   deployment → Source** choose **GitHub Actions**.
3. Push to `main` (or run **Deploy to GitHub Pages** by hand from the
   **Actions** tab).

The site is served from `/ludo-mesa/`. If the repository gets another name,
change `base` in `vite.config.ts`.

## Security

See [SECURITY.md](SECURITY.md) to report a vulnerability privately.

## License

[MIT](LICENSE)
