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
  DEFAULT_RULES,
  ROLLS,
  countPlays,
  createGame,
  getState,
  isLocked,
  legalMoves,
  passLocked,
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

function randomGame(seed: number, maxMoves: number, fixedRules?: Rules): Game {
  const random = generator(seed);
  const count = fixedRules ? 4 : pick(random, [2, 3, 4]);
  const colors = fixedRules ? [...COLORS] : ([...COLORS].sort(() => random() - 0.5).slice(0, count) as Color[]);
  let game = createGame({
    players: colors.map((color, i) => ({ name: `P${i}`, color })),
    rules: fixedRules ?? randomRules(random),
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
    // As the app does: a player who cannot move with any number is passed.
    game = passLocked(play(game, options.length === 0 ? { kind: 'pass', roll } : pick(random, options).move));
  }
  return game;
}

/** The moves without the trailing locked turns and the move before them: what undo leaves. */
function undone(moves: Game['moves']): Game['moves'] {
  let end = moves.length;
  while (moves[end - 1]?.kind === 'locked') end -= 1;
  return moves.slice(0, end - 1);
}

const SEEDS = Array.from({ length: 40 }, (_, i) => i + 1);

function expectCoherent(game: Game): void {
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

  // Undo gives back the state before the last move a player made.
  if (game.moves.length > 0) {
    const before = undone(copy.moves).reduce((g, move) => play(g, move), createGame(copy.config));
    expect(getState(undo(game))).toEqual(getState(before));
  }

  // Every locked turn was passed when no number could move a piece, and
  // the turn rests with a player who can move (or the game is over).
  copy.moves.reduce((g, move) => {
    if (move.kind === 'locked') {
      expect(ROLLS.every((roll) => legalMoves(g, roll).length === 0)).toBe(true);
    }
    return play(g, move);
  }, createGame(copy.config));
  if (state.status === 'playing' && state.phase === 'roll') expect(isLocked(game)).toBe(false);

  // Every player is ranked once, in positions 1..n.
  const ranked = ranking(game);
  expect(ranked.map((r) => r.player).sort()).toEqual(state.pieces.map((_, i) => i));
  expect(ranked[0]?.position).toBe(1);

  // Pieces captured and pieces lost add up.
  const captures = state.stats.reduce((sum, s) => sum + s.captures, 0);
  const lost = state.stats.reduce((sum, s) => sum + s.lost, 0);
  expect(captures).toBe(lost);
}

describe('random games', () => {
  it.each(SEEDS)('seed %i keeps the board coherent', (seed) => {
    expectCoherent(randomGame(seed, 3000));
  });

  it.each(SEEDS)('seed %i keeps the board coherent under the classic rules', (seed) => {
    expectCoherent(randomGame(seed, 3000, DEFAULT_RULES));
  });

  it('locked turns happen, are passed without a roll and are not counted as plays', () => {
    // Four players under the classic rules: towers block, so players get locked.
    const games = SEEDS.map((seed) => randomGame(seed, 3000, DEFAULT_RULES));
    const locked = games.flatMap((g) => getState(g).history.filter((e) => e.move.kind === 'locked'));
    expect(locked.length).toBeGreaterThan(0);
    for (const event of locked) {
      expect(event.roll).toBeNull();
      expect(event.again).toBe(false);
    }
    for (const g of games) {
      const { history } = getState(g);
      expect(countPlays(history)).toBe(history.length - history.filter((e) => e.move.kind === 'locked').length);
    }

    // Undo right after a move that locked the next players takes back the
    // move and the locked turns together.
    for (const g of games) {
      g.moves.forEach((move, i) => {
        if (move.kind !== 'locked' || g.moves[i + 1]?.kind === 'locked') return;
        const upTo = { ...g, moves: g.moves.slice(0, i + 1) };
        expect(undo(upTo).moves).toEqual(undone(upTo.moves));
        expect(undo(upTo).moves.at(-1)?.kind).not.toBe('locked');
      });
    }
  });

  it('a locked turn is refused while the player can move', () => {
    const game = createGame({ players: [{ name: 'A', color: 'red' }, { name: 'B', color: 'yellow' }], rules: DEFAULT_RULES, autoMove: false });
    expect(() => play(game, { kind: 'locked' })).toThrow();
    expect(passLocked(game)).toBe(game);
  });

  it('most random games reach the end', () => {
    const finished = SEEDS.filter((seed) => getState(randomGame(seed, 3000)).status === 'finished');
    expect(finished.length).toBeGreaterThan(SEEDS.length / 2);
  });
});
