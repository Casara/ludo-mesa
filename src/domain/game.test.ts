import { describe, expect, it } from 'vitest';

import {
  CENTER,
  PRESETS,
  bonusMoves,
  createGame,
  getState,
  isVoidedRoll,
  legalMoves,
  play,
  playRoll,
  rematch,
  undo,
  type Color,
  type Game,
  type Roll,
  type Rules,
} from './index.ts';

const preset = (id: string): Rules => {
  const found = PRESETS.find((p) => p.id === id);
  if (found === undefined) throw new Error(id);
  return found.rules;
};
const CLASSICO = preset('classico');
const DINAMICO = preset('dinamico');
const TURBO = preset('turbo');

function newGame(rules: Partial<Rules> = {}, colors: Color[] = ['red', 'yellow'], base: Rules = CLASSICO): Game {
  const names = ['Ana', 'Bia', 'Caio', 'Duda'];
  return createGame({
    players: colors.map((color, i) => ({ name: names[i] ?? 'X', color })),
    rules: { ...base, ...rules },
    autoMove: false,
  });
}

/** Plays rolls for whoever's turn it is: a number takes the first option (or passes), [roll, piece] picks the piece. */
function rolls(game: Game, ...steps: (Roll | [Roll, number])[]): Game {
  return steps.reduce<Game>(
    (current, entry) => (Array.isArray(entry) ? playRoll(current, entry[0], entry[1]) : playRoll(current, entry)),
    game,
  );
}

const pieces = (game: Game, player: number) => getState(game).pieces[player];
const current = (game: Game) => getState(game).currentPlayer;

/** Red (player 0) brings piece 0 to progress 23 in one turn of 6s (unlimited sixes). */
const RED_TO_23: Roll[] = [6, 6, 6, 6, 5];

describe('creating a game', () => {
  it('needs 2 to 4 named players with different colors', () => {
    expect(() => newGame({}, ['red'])).toThrow(/2 a 4/);
    expect(() => newGame({}, ['red', 'red'])).toThrow(/cor diferente/);
    expect(() =>
      createGame({ players: [{ name: ' ', color: 'red' }, { name: 'B', color: 'blue' }], rules: CLASSICO, autoMove: false }),
    ).toThrow(/nome/);
  });

  it('starts with every piece in the base and the first player to roll', () => {
    const state = getState(newGame());
    expect(state.pieces).toEqual([
      [null, null, null, null],
      [null, null, null, null],
    ]);
    expect(state.currentPlayer).toBe(0);
    expect(state.status).toBe('playing');
  });

  it('starts with one piece out under "início acelerado"', () => {
    const state = getState(newGame({}, ['red', 'yellow'], TURBO));
    expect(state.pieces).toEqual([
      [0, null, null, null],
      [0, null, null, null],
    ]);
  });

  it('rematch keeps players and rules and clears the moves', () => {
    const game = rolls(newGame(), 6, 3);
    expect(rematch(game)).toEqual(newGame());
  });
});

describe('1.1 leaving the base', () => {
  it('with "1 ou 6", a 1 takes a piece out and ends the turn', () => {
    const game = rolls(newGame(), 1);
    expect(pieces(game, 0)).toEqual([0, null, null, null]);
    expect(current(game)).toBe(1);
  });

  it('a 6 takes a piece out and gives another roll', () => {
    const game = rolls(newGame(), 6);
    expect(pieces(game, 0)).toEqual([0, null, null, null]);
    expect(current(game)).toBe(0);
  });

  it('with "apenas 6", a 1 does not take a piece out', () => {
    const game = newGame({ exit: 'six' });
    expect(legalMoves(game, 1)).toEqual([]);
    expect(current(rolls(game, 1))).toBe(1);
  });

  it('a roll with nothing to move is a pass, and passing with a move available is refused', () => {
    const game = newGame();
    expect(legalMoves(game, 3)).toEqual([]);
    const passed = play(game, { kind: 'pass', roll: 3 });
    expect(getState(passed).history[0]).toMatchObject({ player: 0, roll: 3, piece: null });
    expect(() => play(game, { kind: 'pass', roll: 6 })).toThrow(/passar não vale/);
  });

  it('a 6 offers both leaving the base and moving a piece out', () => {
    const game = rolls(newGame(), 6);
    const options = legalMoves(game, 6);
    expect(options.map((o) => [o.piece, o.from, o.to])).toEqual([
      [0, 0, 6],
      [1, null, 0],
    ]);
  });

  it('the 1 still ends the turn after two 6s', () => {
    const game = rolls(newGame({ threeSixes: 'void' }), 6, 6, [1, 1]);
    expect(pieces(game, 0)).toEqual([6, 0, null, null]);
    expect(current(game)).toBe(1);
  });
});

describe('1.2 three 6s in a row', () => {
  it('"sem limite": a player rolls on as long as they roll 6', () => {
    const game = rolls(newGame(), 6, 6, 6, 6);
    expect(current(game)).toBe(0);
    expect(pieces(game, 0)).toEqual([18, null, null, null]);
  });

  it('"anula": the third 6 does not count and the turn passes', () => {
    const game = rolls(newGame({ threeSixes: 'void' }), 6, 6);
    expect(isVoidedRoll(game, 6)).toBe(true);
    expect(legalMoves(game, 6)).toEqual([]);
    const after = rolls(game, 6);
    expect(getState(after).history.at(-1)).toMatchObject({ voided: true, again: false });
    // The first two moves stand.
    expect(pieces(after, 0)).toEqual([6, null, null, null]);
    expect(current(after)).toBe(1);
  });

  it('counts 6s in a row only: another number in between starts over', () => {
    // A capture with "jogada extra" gives a roll that is not a 6.
    let game = newGame({ threeSixes: 'void', capture: 'extraRoll' });
    game = rolls(game, 6, 6, 1); // red at 6, a second piece out, turn passes
    expect(getState(game).sixesInRow).toBe(0);
    game = rolls(game, 6, 6); // yellow: two 6s
    expect(getState(game).sixesInRow).toBe(2);
    game = rolls(game, 2); // yellow moves 2; the turn passes and the count resets
    expect(current(game)).toBe(0);
    expect(getState(game).sixesInRow).toBe(0);
    expect(isVoidedRoll(game, 6)).toBe(false);
  });
});

describe('captures', () => {
  // Red at 23; yellow leaves the base with 6 and moves 1 (track square 27).
  const setup = (rules: Partial<Rules> = {}) => rolls(newGame(rules), ...RED_TO_23, 6, 1);

  it('landing on a single rival sends it back to the base', () => {
    const before = setup();
    const [option] = legalMoves(before, 4);
    expect(option?.captures).toEqual([{ player: 1, piece: 0 }]);
    const game = rolls(before, 4);
    expect(pieces(game, 0)?.[0]).toBe(27);
    expect(pieces(game, 1)).toEqual([null, null, null, null]);
    expect(getState(game).stats).toEqual([
      { captures: 1, sixes: 4, lost: 0 },
      { captures: 0, sixes: 1, lost: 1 },
    ]);
    // "Sem bônus": the turn passes as usual.
    expect(current(game)).toBe(1);
  });

  it('passing over a rival does not capture', () => {
    const game = rolls(setup(), 5);
    expect(pieces(game, 0)?.[0]).toBe(28);
    expect(pieces(game, 1)?.[0]).toBe(1);
  });

  it('"jogada extra": a capture gives another roll', () => {
    expect(current(rolls(setup({ capture: 'extraRoll' }), 4))).toBe(0);
  });

  it('a 6 and a capture together give a single extra roll', () => {
    // Red at 21 captures yellow at 27 with a 6, then rolls a 2: the turn passes.
    let game = rolls(newGame({ capture: 'extraRoll' }), 6, 6, 6, 6, 3, 6, 1);
    game = rolls(game, 6);
    expect(getState(game).history.at(-1)).toMatchObject({ captures: [{ player: 1, piece: 0 }], again: true });
    game = rolls(game, 2);
    expect(current(game)).toBe(1);
  });

  it('a start square is safe: a rival there is not captured', () => {
    // Yellow leaves the base with a 1 and stays on its start square (26).
    const game = rolls(newGame(), ...RED_TO_23, 1, 3);
    expect(pieces(game, 0)?.[0]).toBe(26);
    expect(pieces(game, 1)?.[0]).toBe(0);
  });

  it('stars are safe only with "saídas e estrelas"', () => {
    // Yellow at 21 is on the star of track square 47; red reaches it from 45.
    const build = (rules: Partial<Rules>) =>
      rolls(newGame(rules), 6, 6, 6, 6, 6, 6, 6, 6, 3, 6, 6, 6, 6, 3);
    expect(legalMoves(build({ safe: 'starts' }), 2)[0]?.captures).toHaveLength(1);
    expect(legalMoves(build({ safe: 'startsAndStars' }), 2)[0]?.captures).toHaveLength(0);
  });

  it('with no safe squares, even a start square is not safe, and leaving the base captures', () => {
    // Yellow lands on red's start square (track 0 = yellow progress 26).
    let game = rolls(newGame({ safe: 'none' }), 3, 6, 6, 6, 6, 6, 2);
    expect(pieces(game, 1)?.[0]).toBe(26);
    game = rolls(game, 6);
    expect(pieces(game, 0)?.[0]).toBe(0);
    expect(pieces(game, 1)?.[0]).toBeNull();
  });

  it('an occupied start square is shared when it is safe', () => {
    let game = rolls(newGame(), 3, 6, 6, 6, 6, 6, 2);
    game = rolls(game, 6);
    expect(pieces(game, 0)?.[0]).toBe(0);
    expect(pieces(game, 1)?.[0]).toBe(26);
  });
});

describe('2.2 the bonus advance', () => {
  it('after a capture, the player moves any piece +20 before the turn goes on', () => {
    let game = rolls(newGame({ capture: 'bonus' }), ...RED_TO_23, 6, 1, 4);
    let state = getState(game);
    expect(state.phase).toBe('bonus');
    expect(state.bonus).toBe(20);
    expect(state.currentPlayer).toBe(0);
    expect(legalMoves(game, 3)).toEqual([]);
    expect(bonusMoves(game).map((o) => [o.piece, o.from, o.to])).toEqual([[0, 27, 47]]);
    expect(() => play(game, { kind: 'move', roll: 3, piece: 0 })).toThrow(/bônus/);
    game = play(game, { kind: 'bonus', piece: 0 });
    state = getState(game);
    expect(pieces(game, 0)?.[0]).toBe(47);
    expect(state.phase).toBe('roll');
    // The capture came with a 4: the turn passes after the bonus.
    expect(state.currentPlayer).toBe(1);
  });

  it('+10 when agreed so', () => {
    const game = rolls(newGame({ capture: 'bonus', bonusSteps: 10 }), ...RED_TO_23, 6, 1, 4);
    expect(bonusMoves(game)[0]?.to).toBe(37);
  });

  it('is lost when no piece can use it', () => {
    // Red at 45 captures yellow at track 48 (progress 22); 48 + 20 is past the center.
    const game = rolls(
      newGame({ capture: 'bonus' }),
      6, 6, 6, 6, 6, 6, 6, 6, 3,
      6, 6, 6, 6, 4,
      3,
    );
    const state = getState(game);
    expect(state.history.at(-1)).toMatchObject({ captures: [{ player: 1, piece: 0 }], bonusLost: true });
    expect(state.phase).toBe('roll');
    expect(state.currentPlayer).toBe(1);
  });

  it('a bonus that lands on a rival captures it and gives another bonus', () => {
    let game = newGame({ capture: 'bonus' });
    game = rolls(game, ...RED_TO_23); // red piece 0 at 23
    game = rolls(game, 6, 6, 6, 6, 3); // yellow piece 0 at 21 (track 47)
    game = rolls(game, [1, 1]); // red: piece 1 out
    game = rolls(game, [1, 1]); // yellow: piece 1 out (track 26)
    game = rolls(game, [1, 2]); // red: piece 2 out
    game = rolls(game, [1, 1]); // yellow: piece 1 to track 27
    game = rolls(game, [4, 0]); // red captures it at 27
    expect(getState(game).phase).toBe('bonus');
    game = play(game, { kind: 'bonus', piece: 0 }); // 27 + 20 = 47: captures yellow piece 0
    let state = getState(game);
    expect(state.pieces[1]).toEqual([null, null, null, null]);
    expect(state.phase).toBe('bonus');
    expect(bonusMoves(game).map((o) => o.piece)).toEqual([1]);
    game = play(game, { kind: 'bonus', piece: 1 });
    state = getState(game);
    expect(state.pieces[0]).toEqual([47, 20, 0, null]);
    expect(state.stats[0]?.captures).toBe(2);
    expect(state.currentPlayer).toBe(1);
  });

  it('after a capture with a 6, the player rolls again once the bonus is used', () => {
    let game = rolls(newGame({ capture: 'bonus' }), 6, 6, 6, 6, 3, 6, 1, 6);
    expect(getState(game).phase).toBe('bonus');
    game = play(game, { kind: 'bonus', piece: 0 });
    expect(current(game)).toBe(0);
  });
});

describe('3.1 towers', () => {
  // Red piece 0 at 23, red piece 1 at its start; yellow pieces 0 and 1 both
  // on track 28 (progress 2): a tower on a square that is not safe.
  const setup = (rules: Partial<Rules>) =>
    rolls(newGame(rules), ...RED_TO_23, 6, [6, 1], 2, [1, 1], [2, 1]);

  it('the setup has a yellow tower on track 28', () => {
    expect(pieces(setup({}), 1)).toEqual([2, 2, null, null]);
  });

  it('"bloqueio total": nobody lands on or passes a tower', () => {
    const game = setup({ towers: 'block' });
    expect(legalMoves(game, 5).map((o) => o.piece)).toEqual([1]);
    expect(legalMoves(game, 6).map((o) => o.piece)).toEqual([1, 2]);
    expect(legalMoves(game, 4).map((o) => o.to)).toEqual([27, 4]);
  });

  it('"bloqueio total": a tower on a start square does not stop its owner leaving the base', () => {
    // Yellow pieces 0 and 1 on red's start square (track 0 = progress 26).
    let game = rolls(
      newGame({ towers: 'block' }),
      3,
      6, [6, 1], [6, 0], [6, 0], [6, 0], [6, 0], [6, 1], [6, 1], [6, 1], [6, 1], 2,
      3,
      [2, 1],
    );
    expect(pieces(game, 1)).toEqual([26, 26, null, null]);
    expect(legalMoves(game, 6).map((o) => [o.from, o.to])).toEqual([[null, 0]]);
    game = rolls(game, 6);
    expect(pieces(game, 0)?.[0]).toBe(0);
    expect(pieces(game, 1)).toEqual([26, 26, null, null]);
  });

  it('"só imunidade": a tower can be passed and shared, never captured', () => {
    const game = setup({ towers: 'immune' });
    const [option] = legalMoves(game, 5);
    expect(option).toMatchObject({ piece: 0, to: 28, captures: [] });
    expect(legalMoves(game, 6)[0]?.to).toBe(29);
  });

  it('"sem torres": two pieces together are both captured', () => {
    const [option] = legalMoves(setup({ towers: 'none' }), 5);
    expect(option?.captures).toEqual([
      { player: 1, piece: 0 },
      { player: 1, piece: 1 },
    ]);
  });

  it('three pieces of a color count as a tower too', () => {
    let game = rolls(newGame({ towers: 'immune' }), ...RED_TO_23, 6, [6, 1], [6, 2], 2, [1, 1], [2, 1], [1, 1], [2, 2]);
    expect(pieces(game, 1)).toEqual([2, 2, 2, null]);
    game = rolls(game, [5, 0]);
    expect(pieces(game, 0)?.[0]).toBe(28);
    expect(pieces(game, 1)).toEqual([2, 2, 2, null]);
  });
});

describe('4.1 reaching the center', () => {
  // Red piece 0 at 53, in its home column.
  const setup = (rules: Partial<Rules>) =>
    rolls(newGame(rules), 6, 6, 6, 6, 6, 6, 6, 6, 6, 5);

  it('"número exato": a roll past the center cannot be used', () => {
    const game = setup({ finish: 'exact' });
    expect(pieces(game, 0)?.[0]).toBe(53);
    expect(legalMoves(rolls(game, 2), 5)).toEqual([]);
    expect(legalMoves(rolls(game, 2), 3)[0]?.to).toBe(CENTER);
  });

  it('"bate-volta": the rest is walked back, inside the home column', () => {
    const game = rolls(setup({ finish: 'bounce' }), 2);
    expect(legalMoves(game, 5)[0]?.to).toBe(54);
    expect(legalMoves(game, 6)[0]?.to).toBe(53);
    for (const roll of [1, 2, 3, 4, 5, 6] as Roll[]) {
      const to = legalMoves(game, roll)[0]?.to ?? 0;
      expect(to).toBeGreaterThanOrEqual(51);
      expect(to).toBeLessThanOrEqual(CENTER);
    }
  });
});

describe('4.2 winning and the end of the game', () => {
  const toCenter: Roll[] = [6, 6, 6, 6, 6, 6, 6, 6, 6, 5];

  it('a quick game stopping at the winner ends with the first piece home', () => {
    let game = rolls(newGame({ piecesToWin: 1, stopAtWinner: true }), ...toCenter, 2, 3);
    const state = getState(game);
    expect(state.status).toBe('finished');
    expect(state.finishOrder).toEqual([0]);
    expect(state.currentPlayer).toBeNull();
    expect(state.history.at(-1)?.finished).toBe(true);
    expect(() => rolls(game, 6)).toThrow(/terminou/);
    game = undo(game);
    expect(getState(game).status).toBe('playing');
  });

  it('play goes on for the other places, skipping who finished', () => {
    let game = rolls(newGame({ piecesToWin: 1 }, ['red', 'green', 'yellow']), ...toCenter, 2, 2, 3);
    let state = getState(game);
    expect(state.status).toBe('playing');
    expect(state.finishOrder).toEqual([0]);
    expect(state.currentPlayer).toBe(1);
    game = rolls(game, 2, 2);
    state = getState(game);
    expect(state.currentPlayer).toBe(1);
  });

  it('finishing with a 6 does not give another roll', () => {
    // Red piece 0 at 50 rolls 6 into the center.
    const game = rolls(newGame({ piecesToWin: 1 }, ['red', 'green', 'yellow']), 6, 6, 6, 6, 6, 6, 6, 6, 6, 2, 2, 2, 6);
    expect(getState(game).finishOrder).toEqual([0]);
    expect(current(game)).toBe(1);
  });

  it('the game ends when a single player is left', () => {
    const game = rolls(newGame({ piecesToWin: 1 }), ...toCenter, 2, 3);
    expect(getState(game).status).toBe('finished');
  });
});

describe('undo', () => {
  it('takes back the last move, turn and captures included', () => {
    const before = rolls(newGame(), ...RED_TO_23, 6, 1);
    const after = rolls(before, 4);
    expect(getState(undo(after))).toEqual(getState(before));
    expect(() => undo(newGame())).toThrow();
  });
});

describe('presets', () => {
  it('match the table in docs/regras.md', () => {
    expect(CLASSICO).toMatchObject({ exit: 'oneOrSix', threeSixes: 'unlimited', safe: 'starts', capture: 'none', towers: 'block', finish: 'exact', piecesToWin: 4 });
    expect(DINAMICO).toMatchObject({ exit: 'six', threeSixes: 'void', safe: 'startsAndStars', capture: 'extraRoll', towers: 'immune', finish: 'exact', piecesToWin: 4 });
    expect(TURBO).toMatchObject({ exit: 'oneOrSix', startWithOneOut: true, threeSixes: 'void', safe: 'starts', capture: 'none', towers: 'immune', finish: 'bounce', piecesToWin: 2, stopAtWinner: true });
  });
});
