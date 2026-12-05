# ADR 0004 — Play on after the winner; rank by order of finishing

* **Status:** accepted
* **Date:** 2026-12-04
* **Applies to:** `src/domain/game.ts` (end of game), `src/domain/ranking.ts`

## Context

The rules manual defines the winner (the first to take 4 pieces home, or 1 or
2 in a quick game) but not the other places. On a real board, families
usually play on until only one player is left. A quick game, on the other
hand, wants to end at the winner.

## Options

1. **Stop at the winner** and rank the others by their progress.
2. **Play on until one player is left**, ranking by order of finishing.
3. **Both, as a rule option.**

## Decision

Option 3. The rule "Depois do vencedor" is part of `Rules` (`stopAtWinner`):
off in Clássico brasileiro and Dinâmico, on in Turbo.

* Players who finish are skipped in the turn order. Their pieces still on the
  board (in a quick game) stop counting as obstacles or targets, and are drawn
  faded.
* When a player finishes and the game goes on, the app announces it in a
  dialog; the game ends when one player is left, or at the winner.
* `ranking` lists the finishers in the order they finished. The others, when
  the game stopped early, are ordered by pieces in the center, then by
  squares covered. Players level on both share a position and the next one is
  skipped (1, 2, 2, 4): standard competition ranking, as in Bozó Placar.
  There is no tie-breaker beyond that, so none is invented.

## Consequences

* **No ties among finishers**: one player moves at a time.
* **A full game can be long**, which is why the option exists and Turbo
  stops at the winner.
* Changing what ends a game changes how saves replay (see ADR 0001).
