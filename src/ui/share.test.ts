import { describe, expect, it } from 'vitest';

import { DEFAULT_RULES, createGame, playRoll, type Game, type Roll } from '../domain/index.ts';
import { resultShareText } from './share.ts';

function finishedGame(): Game {
  let game = createGame({
    players: [
      { name: 'Ana', color: 'red' },
      { name: 'Bia', color: 'green' },
      { name: 'Caio', color: 'yellow' },
    ],
    rules: { ...DEFAULT_RULES, piecesToWin: 1, stopAtWinner: true },
    autoMove: false,
  });
  // Ana takes a piece home; Bia brings one out; Caio passes.
  const rolls: Roll[] = [6, 6, 6, 6, 6, 6, 6, 6, 6, 5, 1, 2, 3];
  for (const roll of rolls) game = playRoll(game, roll);
  return game;
}

describe('result share text', () => {
  it('lists the ranking, the rules and the highlights', () => {
    expect(resultShareText(finishedGame()).split('\n')).toEqual([
      'Ludo Mesa · Personalizado · 13 jogadas',
      'Ana venceu!',
      '1º Ana (vermelho)',
      '2º Bia (verde): 0 peões no centro',
      '3º Caio (amarelo): 0 peões no centro',
      'Mais 6: Ana (9)',
    ]);
  });
});
