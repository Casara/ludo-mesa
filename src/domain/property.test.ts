/**
 * Property tests: thousands of random legal moves, under random rules,
 * must always leave a coherent board. No library: a seeded generator keeps
 * every run identical, so a failure is reproducible from its seed.
 */
import { describe, expect, it } from 'vitest';

import {
  CENTER,
  COLORS,
  PIECES,
  bonusMoves,
  createGame,
  getState,
  legalMoves,
  play,
  ranking,
  undo,
  type Color,
  type Game,
  type Roll,
  type Rules,
} from './index.ts';

/** mulberry32: a small, well-known seeded PRNG. */
function generator(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(random: () => number, options: readonly T[]): T {
  const value = options[Math.floor(random() * options.length)];
  if (value === undefined) throw new Error('empty options');
  return value;
}

function randomRules(random: () => number): Rules {
  return {
    exit: pick(random, ['six', 'oneOrSix'] as const),
    startWithOneOut: pick(random, [true, false]),
    threeSixes: pick(random, ['void', 'unlimited'] as const),
    safe: pick(random, ['starts', 'startsAndStars', 'none'] as const),
    capture: pick(random, ['none', 'extraRoll', 'bonus'] as const),
    bonusSteps: pick(random, [10, 20] as const),
    towers: pick(random, ['block', 'immune', 'none'] as const),
    finish: pick(random, ['exact', 'bounce'] as const),
    piecesToWin: pick(random, [1, 2, 4] as const),
    stopAtWinner: pick(random, [true, false]),
  };
}

function randomGame(seed: number, maxMoves: number): Game {
  const random = generator(seed);
  const count = pick(random, [2, 3, 4]);
  const colors = [...COLORS].sort(() => random() - 0.5).slice(0, count) as Color[];
  let game = createGame({
    players: colors.map((color, i) => ({ name: `P${i}`, color })),
    rules: randomRules(random),
    autoMove: false,
  });
  for (let i = 0; i < maxMoves && getState(game).status === 'playing'; i++) {
    const state = getState(game);
    if (state.phase === 'bonus') {
      game = play(game, pick(random, bonusMoves(game)).move);
      continue;
    }
    const roll = pick(random, [1, 2, 3, 4, 5, 6] as Roll[]);
    const options = legalMoves(game, roll);
    game = play(game, options.length === 0 ? { kind: 'pass', roll } : pick(random, options).move);
  }
  return game;
}

const SEEDS = Array.from({ length: 40 }, (_, i) => i + 1);

describe('random games', () => {
  it.each(SEEDS)('seed %i keeps the board coherent', (seed) => {
    const game = randomGame(seed, 3000);
    const state = getState(game);

    for (const row of state.pieces) {
      expect(row).toHaveLength(PIECES);
      for (const progress of row) {
        if (progress !== null) {
          expect(progress).toBeGreaterThanOrEqual(0);
          expect(progress).toBeLessThanOrEqual(CENTER);
        }
      }
    }

    // Replaying the saved moves from scratch gives the same state.
    const copy: Game = JSON.parse(JSON.stringify(game)) as Game;
    const replayed = copy.moves.reduce((g, move) => play(g, move), createGame(copy.config));
    expect(getState(replayed)).toEqual(state);

    // Undo gives back the state before the last move.
    if (game.moves.length > 0) {
      const before = copy.moves.slice(0, -1).reduce((g, move) => play(g, move), createGame(copy.config));
      expect(getState(undo(game))).toEqual(getState(before));
    }

    // Every player is ranked once, in positions 1..n.
    const ranked = ranking(game);
    expect(ranked.map((r) => r.player).sort()).toEqual(state.pieces.map((_, i) => i));
    expect(ranked[0]?.position).toBe(1);

    // Pieces captured and pieces lost add up.
    const captures = state.stats.reduce((sum, s) => sum + s.captures, 0);
    const lost = state.stats.reduce((sum, s) => sum + s.lost, 0);
    expect(captures).toBe(lost);
  });

  it('most random games reach the end', () => {
    const finished = SEEDS.filter((seed) => getState(randomGame(seed, 3000)).status === 'finished');
    expect(finished.length).toBeGreaterThan(SEEDS.length / 2);
  });
});
