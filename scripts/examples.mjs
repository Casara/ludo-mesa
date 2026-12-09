// Example games for the screenshots and the design file, played with the
// real domain. The rolls come from a seeded generator, so every run builds
// the same games: legal, realistic boards, never drawn by hand.

import {
  CENTER,
  PRESETS,
  bonusMoves,
  createGame,
  getState,
  legalMoves,
  passLocked,
  play,
} from '../src/domain/index.ts';

export const PLAYERS = [
  { name: 'Ana', color: 'red' },
  { name: 'Bia', color: 'green' },
  { name: 'Caio', color: 'yellow' },
  { name: 'Duda', color: 'blue' },
];

export const preset = (id) => PRESETS.find((p) => p.id === id).rules;

/** mulberry32: a small, well-known seeded PRNG. */
function generator(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Players who play like people do: capture when they can, else any piece. */
function choose(random, options) {
  const captures = options.filter((o) => o.captures.length > 0);
  const pool = captures.length > 0 && random() < 0.8 ? captures : options;
  return pool[Math.floor(random() * pool.length)];
}

/**
 * Plays from a new game until `stop(game)` says so (checked before each
 * move) or the game ends.
 */
export function playUntil(config, seed, stop) {
  const random = generator(seed);
  let game = createGame(config);
  while (getState(game).status === 'playing' && !stop(game)) {
    const state = getState(game);
    if (state.phase === 'bonus') {
      game = play(game, choose(random, bonusMoves(game)).move);
      continue;
    }
    const roll = 1 + Math.floor(random() * 6);
    const options = legalMoves(game, roll);
    // As the app does: players who cannot move with any number are passed.
    game = passLocked(play(game, options.length === 0 ? { kind: 'pass', roll } : choose(random, options).move));
  }
  return game;
}

const config = (rules, players = PLAYERS) => ({ players, rules, autoMove: false });

/** A roll, other than 6, that gives the current player a capture and another choice. */
function captureRoll(game) {
  if (getState(game).phase !== 'roll') return null;
  for (const roll of [1, 2, 3, 4, 5]) {
    const options = legalMoves(game, roll);
    if (options.length >= 2 && options.some((o) => o.captures.length > 0)) return roll;
  }
  return null;
}

/** Mid-game, Ana to play, and some roll lets her capture. */
export function midGame() {
  const game = playUntil(config(preset('classico')), 7, (g) => {
    const state = getState(g);
    return g.moves.length > 120 && state.currentPlayer === 0 && captureRoll(g) !== null;
  });
  return { game, roll: captureRoll(game) };
}

/** A capture under "avanço bônus": waiting for the bonus move. */
export function bonusGame() {
  return playUntil(config({ ...preset('classico'), capture: 'bonus' }), 11, (g) => {
    const state = getState(g);
    return g.moves.length > 60 && state.phase === 'bonus' && bonusMoves(g).length >= 2;
  });
}

/** Just before the first player finishes: a roll takes their last piece home. */
export function beforeFirstFinish() {
  const finishingRoll = (g) => {
    const state = getState(g);
    if (state.phase !== 'roll' || state.finishOrder.length > 0) return null;
    for (const roll of [1, 2, 3, 4, 5, 6]) {
      for (const option of legalMoves(g, roll)) {
        if (option.to !== CENTER) continue;
        const after = getState(play(g, option.move));
        if (after.finishOrder.length === 1 && after.status === 'playing') return { roll, option };
      }
    }
    return null;
  };
  const game = playUntil(config(preset('classico')), 5, (g) => finishingRoll(g) !== null);
  return { game, ...finishingRoll(game) };
}

/** A finished full game. */
export function finishedGame() {
  return playUntil(config(preset('classico')), 3, () => false);
}

/** A finished Turbo game with three players, stopped at the winner. */
export function turboGame() {
  return playUntil(config(preset('turbo'), [PLAYERS[0], PLAYERS[2], PLAYERS[3]]), 2, () => false);
}

/** A move whose result locks the next player: the app passes their turn. */
function lockingMove(g) {
  if (getState(g).phase !== 'roll') return null;
  for (const roll of [1, 2, 3, 4, 5, 6]) {
    for (const option of legalMoves(g, roll)) {
      const after = play(g, option.move);
      if (passLocked(after) !== after) return { roll, option };
    }
  }
  return null;
}

/** Classic rules, four players: the next move locks a player behind a tower. */
export function beforeLock() {
  for (let seed = 1; seed < 400; seed++) {
    const game = playUntil(config(preset('classico')), seed, (g) => lockingMove(g) !== null);
    const found = lockingMove(game);
    if (found !== null) return { game, ...found };
  }
  throw new Error('no locking move found');
}
