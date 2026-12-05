# ADR 0002 — No backend: the game lives in the browser's localStorage

* **Status:** accepted
* **Date:** 2026-12-04
* **Applies to:** `src/storage/`, hosting on GitHub Pages

## Context

The game is played around one table, on one tablet or phone. As in Bozó
Placar, there are no accounts and no server, and the app must work offline.
What is stored is small: the current game (configuration plus its moves, see
[ADR 0001](adr-0001-game-as-list-of-moves.md)), the last setup and the theme.

## Options

1. **localStorage**: synchronous, string-only, a few megabytes per origin.
2. **IndexedDB**: asynchronous, structured, much larger quotas.
3. **A backend with sync**: an account system and hosting costs for a game
   played in one room.

## Decision

localStorage, behind the `KeyValueStore` interface (`src/storage/store.ts`),
so the storage code is tested against an in-memory store. A long game is
about 30 KB of JSON: IndexedDB would add asynchronous code for nothing.

## Consequences

* **The game exists on one device only**, and clearing the browser data
  erases it. The setup screen and both READMEs say so.
* **The origin is shared.** GitHub Pages serves every project site of an
  account from `casara.github.io`, with one localStorage. Every key is
  prefixed with `ludo-mesa:`, and nothing sensitive is stored.
* **Storage can be missing or full.** `browserStore()` falls back to memory
  and the setup screen warns that the game will not survive a reload.
* **Offline is the default**: the service worker precaches the build.
