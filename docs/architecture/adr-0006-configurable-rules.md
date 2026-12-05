# ADR 0006 — The rules manual's options, as presets and a custom set

* **Status:** accepted
* **Date:** 2026-12-04
* **Applies to:** `src/domain/rules.ts`, the setup screen, the rules dialog

## Context

Ludo is played with many house rules, and arguing about them is the most
common quarrel at the table. The rules manual the owner provided (not
distributed with the project; `docs/regras.md` covers it) lists the
variations in groups (exit from the base, three 6s, safe squares, captures,
towers, reaching the center, victory) and three presets. One preset is named after a commercial app, and
the summary leaves some options of the presets undefined.

## Options

1. **One fixed rule set**: simple, but it would be "the app's rules", not the
   table's.
2. **Every option of the manual, with presets.**

## Decision

Option 2. `Rules` has one field per group, plus the bonus size (+10 or +20)
and the end of game (ADR 0004). The setup screen offers three presets and
"Personalizado"; the rules editor shows every group as a single choice, and
any change from a preset becomes "Personalizado".

* The presets are **Clássico brasileiro** (default), **Dinâmico** and
  **Turbo**. The manual's second preset appears as "Dinâmico": the app does
  not use another app's name.
* Where the manual is silent, the choices are ours and documented in
  `docs/regras.md`: e.g. no limit on 6s in Clássico, "anula" in the others;
  "só imunidade" towers in Turbo.
* Combinations the manual does not detail (a 6 and a capture give one extra
  roll; a bonus nobody can use is lost; a bonus can capture and chain) are
  decided once in the domain and covered by tests, including property tests
  that play thousands of random moves under random rules.
* Moving is mandatory; passing is only possible when no piece can move.
* "Mover sozinho quando só há um movimento" is a setting, not a rule: off by
  default, so everyone sees what happens.

## Consequences

* **The domain is the largest part of the app**, and its tests the most
  valuable part. A new option needs its tests and its text in
  `src/ui/format.ts` (`RULE_GROUPS`).
* **The rules are saved with the game**, so a saved game replays under the
  rules it was played with.
