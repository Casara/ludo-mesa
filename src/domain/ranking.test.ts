import { describe, expect, it } from 'vitest';

import { DEFAULT_RULES, createGame, getState, highlights, playRoll, ranking, type Game, type Roll, type Rules } from './index.ts';

const CLASSICO = DEFAULT_RULES;

function newGame(rules: Partial<Rules>, colors: ('red' | 'green' | 'yellow' | 'blue')[]): Game {
  return createGame({
    players: colors.map((color, i) => ({ name: ['Ana', 'Bia', 'Caio'][i] ?? 'X', color })),
    rules: { ...CLASSICO, ...rules },
    autoMove: false,
  });
}

const rolls = (game: Game, ...steps: Roll[]) => steps.reduce((g, roll) => playRoll(g, roll), game);

describe('ranking', () => {
  it('puts who finished first, then the others by pieces home and distance', () => {
    // Red takes a piece home (quick game, stops at the winner); green has a
    // piece at 2, yellow at 0.
    const game = rolls(
      newGame({ piecesToWin: 1, stopAtWinner: true }, ['red', 'green', 'yellow']),
      6, 6, 6, 6, 6, 6, 6, 6, 6, 5,
      6, 2,
      1,
      3,
    );
    expect(getState(game).status).toBe('finished');
    expect(ranking(game).map((r) => [r.player, r.position, r.finished])).toEqual([
      [0, 1, true],
      [1, 2, false],
      [2, 3, false],
    ]);
  });

  it('level players who did not finish share a position (competition ranking)', () => {
    const game = rolls(newGame({ piecesToWin: 1, stopAtWinner: true }, ['red', 'green', 'yellow']), 6, 6, 6, 6, 6, 6, 6, 6, 6, 5, 2, 2, 3);
    expect(ranking(game).map((r) => r.position)).toEqual([1, 2, 2]);
  });
});

describe('highlights', () => {
  it('names who captured most, rolled most 6s and lost most pieces', () => {
    // Red at 23 captures yellow at track 27.
    const game = rolls(newGame({}, ['red', 'yellow']), 6, 6, 6, 6, 5, 6, 1, 4);
    expect(highlights(game)).toEqual([
      { kind: 'captures', players: [0], count: 1 },
      { kind: 'sixes', players: [0], count: 4 },
      { kind: 'lost', players: [1], count: 1 },
    ]);
  });

  it('leaves out what nobody did', () => {
    expect(highlights(newGame({}, ['red', 'yellow']))).toEqual([]);
  });
});
