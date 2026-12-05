# ADR 0005 — Physical dice only: the app never rolls

* **Status:** accepted
* **Date:** 2026-12-04
* **Applies to:** the whole app; `Move` in `src/domain/game.ts`

## Context

Ludo apps roll a virtual die. This one is for playing around a table with a
real die: rolling it is part of the fun, and nobody can claim the app
cheats. Bozó Placar takes the same approach with its five dice.

## Options

1. **Physical dice only**: the player taps the number that came up.
2. **A virtual die as an option**, for when the die is missing.

## Decision

Option 1 for the first version. A move records the number the player says
was rolled; the app is the board and the referee, never the die. A virtual
die can be added later as a hidden option, never as the default.

## Consequences

* **The die pad shows faces, not digits**: what the player sees on the
  table.
* **A wrong tap is cheap to fix:** before moving, tapping another number
  replaces it; after moving, undo.
* **A roll with no possible move is recorded at once as a pass**, with a
  toast, so nobody has to tap twice. A mistaken number can be undone.
* **The app cannot detect cheating** and does not try: the die is on the
  table, in front of everyone.
