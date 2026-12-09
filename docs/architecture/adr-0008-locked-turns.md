# ADR 0008 — Locked turns pass without a roll

* **Status:** accepted
* **Date:** 2026-12-08
* **Applies to:** `src/domain/game.ts`, the saved-game format (`SCHEMA_VERSION` 2), `src/ui/App.tsx`

## Context

Under "bloqueio total" a tower stops rival pieces. A player can end up with
every piece stuck behind towers, so no number on the die lets them move.
The rules keep the turn order: they roll, nothing moves, they pass. That
roll cannot matter, and the owner, who hit it in a real game, asked for the
turn to pass by itself until the player can move again.

## Options

1. **Keep rolling** every turn, as on a real board.
2. **Derive the skip**: the replay jumps over a locked player without any
   recorded move. Turn order then depends on the board alone, but the
   passes recorded by earlier versions (a locked player rolling and
   passing) would be replayed as some other player's moves, and the saves
   made before would break.
3. **Record the skip** as a move of its own, `{ kind: 'locked' }`, with no
   roll, legal only when no roll from 1 to 6 gives the player a move.

## Decision

Option 3.

* `play` stays a single move, so a saved game is replayed exactly as it was
  played. `passLocked` records the locked turns in a row after each move,
  and when a game is resumed.
* When every player still in the game is locked, nothing is passed, and the
  turns go on with the die. That avoids a loop that never ends.
* `undo` takes back the last move a player made together with the locked
  turns after it, since they followed from it. Undoing only the locked turn
  would have it passed again at once.
* The result screen and the shared text count plays without locked turns
  (`countPlays`).
* The saved shape gains a move kind, so `SCHEMA_VERSION` is 2. A version 1
  save is a version 2 save without that move, so both load. An older app
  reports a version 2 save as incompatible instead of failing on the
  unknown move.

## Consequences

* Nobody rolls a die that cannot change anything, and the log says who was
  passed and why.
* The game is still its list of moves (ADR 0001): a locked turn is a
  recorded move, checked when replayed like any other.
* The property tests play four-player classic games, where towers block, to
  check every locked turn, the undo after it, and that the turn always
  rests with a player who can move.
