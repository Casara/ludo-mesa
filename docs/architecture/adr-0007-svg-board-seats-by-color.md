# ADR 0007 — The board in SVG; players sit at their color

* **Status:** accepted
* **Date:** 2026-12-04
* **Applies to:** `src/ui/components/Board.tsx`, `src/domain/board.ts`, the setup screen

## Context

The board must be legible from across a table on a tablet and still usable
on a phone, in both themes, and the app must highlight the movable pieces
and their destinations.

## Options

1. **HTML/CSS grid** of 225 squares.
2. **Canvas**: fast, but no DOM to tap or to style with the theme tokens.
3. **SVG** drawn from the domain's geometry.

## Decision

SVG. `src/domain/board.ts` holds the geometry (the 52 track squares, the
start squares, the stars, the home columns, the bases), and `Board.tsx`
draws it in a 15 × 15 view box that scales to any size. Colors come from
CSS custom properties; the board keeps the same colors in both themes, as a
real board does.

* Pieces are SVG groups moved with a CSS transform, so a move animates
  (and does not, with reduced motion).
* Only the current options can be tapped, on the piece or on its
  destination, with hit areas larger than the drawing. A list of buttons
  under the board ("Peão 2: anda 3, come o peão de Caio") is the accessible
  way to move.
* **Tablet first:** in landscape the board takes the left side, as large as
  the screen allows, with the die and the move list on the right. On a
  phone the board is on top.
* **Players sit at their color's corner and play clockwise**, as around a
  real board. The setup screen picks which colors play and who starts; it
  needs no reorder list (Bozó Placar's pointer-events list, its ADR 0005).

## Consequences

* The same geometry feeds the rules (who shares a square), the app and the
  FigCraft design file (`scripts/design.mjs`).
* On a phone with four players a square is about 24 px; the larger hit areas
  and the move list keep it usable.
