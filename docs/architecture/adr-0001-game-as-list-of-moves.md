# ADR 0001 — A game is its list of moves

* **Status:** accepted
* **Date:** 2026-12-04
* **Applies to:** `src/domain/game.ts`, the saved-game format (`SCHEMA_VERSION` 1)

## Context

After every move the app has to show where every piece is, whose turn it is,
whether the player rolls again, a pending bonus advance, who has finished and
the statistics of the game. It also has to undo any number of moves, save the
game after every change and recover it when the page is reopened, possibly
from data that was truncated, edited by hand or written by an older version.

Bozó Placar, the sibling app, solved the same problem by storing the moves
only. Ludo adds a twist: the turn order is not fixed. A 6, a capture (with the
"jogada extra" rule) or a bonus advance keeps the same player, a voided third
6 passes the turn, and players who finished are skipped.

## Options

1. **Store the state** (piece positions, current player, counters) and update
   it on every move; undo needs a separate history.
2. **Store the moves, derive the state.** Keep only the configuration (players
   and colors, rules) and the ordered list of moves; replay them to get the
   rest, the turn order included.
3. **Store the moves with their player**, so the turn need not be derived.

## Decision

Option 2. `Game` is `{ config, moves[] }`. A move records what the physical
die showed and which piece was moved with it (`move`), a roll no piece could
use (`pass`), or the piece that took a bonus advance (`bonus`). `getState`
replays the moves and derives everything else, including whose turn it is.

* `play` validates a move against the replayed state (it must be one of the
  options `legalMoves` or `bonusMoves` offers, and a `pass` is legal only when
  there is none) and returns a new game with the move appended.
* `undo` is `moves.slice(0, -1)`.
* `loadGame` rebuilds a save by replaying every move through `play`.
* Games are immutable, so each game's replay is cached (a `WeakMap`), and
  `play` applies one move to the previous replay instead of starting over.

Option 3 was rejected: the player of a move is fully determined by the rules,
so storing it would only add a field that can disagree with them.

## Consequences

* **The saved state cannot contradict itself**, and a save that breaks the
  rules is reported as invalid, never shown as an impossible board.
* **Undo is unlimited**, back to the first move, also after the game ended.
* **The rules decide the turn order.** Changing a rule about extra rolls
  changes how existing saves replay; that needs a `SCHEMA_VERSION` bump.
* **Cost:** a full game is a few hundred to about a thousand moves. Replaying
  them once on load is instant; the cache keeps each move O(1) afterwards.
* Never add stored fields that duplicate derived state (see the invariants
  in `AGENTS.md`).
