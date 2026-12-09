/**
 * A game is its configuration plus the ordered list of moves made so far.
 * Nothing else is stored: where every piece is, whose turn it is, whether
 * the player rolls again, a pending bonus advance, who finished and the
 * statistics are all derived by replaying the moves (see getState). Undo is
 * "drop the last move", and a saved game is checked by replaying it.
 *
 * Unlike a score sheet, a move's player does not follow from its position
 * in the list: a 6 or a capture gives another roll, so the turn order is
 * itself derived by the replay.
 *
 * The die is physical: a move records the number the player rolled and
 * which piece they moved with it. The app never rolls.
 */

import {
  CENTER,
  COLORS,
  FIRST_HOME,
  LAST_TRACK,
  PIECES,
  START,
  STARS,
  trackIndex,
  type Color,
} from './board.ts';
import { exitsBase, type Rules } from './rules.ts';

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 4;

export type Roll = 1 | 2 | 3 | 4 | 5 | 6;
export const ROLLS: readonly Roll[] = [1, 2, 3, 4, 5, 6];

export interface Player {
  readonly name: string;
  readonly color: Color;
}

export interface GameConfig {
  /** In turn order. */
  readonly players: readonly Player[];
  readonly rules: Rules;
  /** Move by itself when the roll allows a single move (a convenience, not a rule). */
  readonly autoMove: boolean;
}

/** Moved a piece (or took it out of the base) with the number rolled. */
export interface PieceMove {
  readonly kind: 'move';
  readonly roll: Roll;
  readonly piece: number;
}

/** Rolled a number no piece could use, or a voided third 6. */
export interface PassMove {
  readonly kind: 'pass';
  readonly roll: Roll;
}

/** Used the bonus advance a capture gave (capture rule 'bonus'). */
export interface BonusMove {
  readonly kind: 'bonus';
  readonly piece: number;
}

/**
 * The turn passed with no roll: no number from 1 to 6 lets any of the
 * player's pieces move (a tower blocks them all, say). Recorded by
 * passLocked, so nobody rolls a die that cannot matter.
 */
export interface LockedMove {
  readonly kind: 'locked';
}

export type Move = PieceMove | PassMove | BonusMove | LockedMove;

export interface Game {
  readonly config: GameConfig;
  readonly moves: readonly Move[];
}

export interface Capture {
  readonly player: number;
  readonly piece: number;
}

/** A move the current player may make, and what it does. */
export interface Option {
  readonly move: PieceMove | BonusMove;
  readonly piece: number;
  /** null: leaves the base. */
  readonly from: number | null;
  readonly to: number;
  readonly captures: readonly Capture[];
}

/** One recorded move, as it happened. */
export interface Event {
  readonly player: number;
  readonly move: Move;
  /** The die; null for a bonus advance and a locked turn. */
  readonly roll: Roll | null;
  readonly steps: number;
  readonly piece: number | null;
  readonly from: number | null;
  readonly to: number | null;
  readonly captures: readonly Capture[];
  /** A third 6 in a row under the 'void' rule. */
  readonly voided: boolean;
  /** A bonus advance was won but no piece could use it. */
  readonly bonusLost: boolean;
  /** The player finished with this move. */
  readonly finished: boolean;
  /** The same player plays next (6, capture, bonus). */
  readonly again: boolean;
}

export interface PlayerStats {
  readonly captures: number;
  readonly sixes: number;
  readonly lost: number;
}

export type Phase = 'roll' | 'bonus';

export interface GameState {
  readonly status: 'playing' | 'finished';
  /** Progress of each player's pieces (see board.ts); null = in the base. */
  readonly pieces: readonly (readonly (number | null)[])[];
  /** null once the game is over. */
  readonly currentPlayer: number | null;
  /** Waiting for a die roll, or for the bonus advance to be used. */
  readonly phase: Phase;
  /** Squares of the pending bonus advance; 0 when none. */
  readonly bonus: number;
  /** 6s rolled in a row in the current turn. */
  readonly sixesInRow: number;
  /** Players in the order they finished. */
  readonly finishOrder: readonly number[];
  readonly stats: readonly PlayerStats[];
  readonly history: readonly Event[];
}

export class GameError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'GameError';
  }
}

export function isRoll(value: unknown): value is Roll {
  return ROLLS.includes(value as Roll);
}

export function createGame(config: GameConfig): Game {
  const players = config.players.map((player) => ({ name: player.name.trim(), color: player.color }));
  if (players.length < MIN_PLAYERS || players.length > MAX_PLAYERS) {
    throw new GameError(`A partida precisa de ${MIN_PLAYERS} a ${MAX_PLAYERS} jogadores.`);
  }
  if (players.some((player) => player.name === '')) {
    throw new GameError('Todo jogador precisa de um nome.');
  }
  if (players.some((player) => !COLORS.includes(player.color))) {
    throw new GameError('Cor desconhecida.');
  }
  if (new Set(players.map((player) => player.color)).size !== players.length) {
    throw new GameError('Cada jogador precisa de uma cor diferente.');
  }
  return { config: { players, rules: config.rules, autoMove: config.autoMove }, moves: [] };
}

/** A new game with the same players and rules: "revanche". */
export function rematch(game: Game): Game {
  return createGame(game.config);
}

// ---------- Replay ----------

interface Sim {
  pieces: (number | null)[][];
  current: number;
  phase: Phase;
  bonus: number;
  /** Whether the turn continues once the bonus is used (the capture came with a 6). */
  againAfterBonus: boolean;
  sixes: number;
  finishOrder: number[];
  stats: { captures: number; sixes: number; lost: number }[];
  history: Event[];
  over: boolean;
}

function initialSim(config: GameConfig): Sim {
  const out = config.rules.startWithOneOut;
  return {
    pieces: config.players.map(() => Array.from({ length: PIECES }, (_, i) => (out && i === 0 ? 0 : null))),
    current: 0,
    phase: 'roll',
    bonus: 0,
    againAfterBonus: false,
    sixes: 0,
    finishOrder: [],
    stats: config.players.map(() => ({ captures: 0, sixes: 0, lost: 0 })),
    history: [],
    over: false,
  };
}

function cloneSim(sim: Sim): Sim {
  return {
    ...sim,
    pieces: sim.pieces.map((row) => [...row]),
    finishOrder: [...sim.finishOrder],
    stats: sim.stats.map((s) => ({ ...s })),
    history: [...sim.history],
  };
}

function colorOf(config: GameConfig, player: number): Color {
  const color = config.players[player]?.color;
  if (color === undefined) throw new GameError(`Jogador ${player} não existe.`);
  return color;
}

function isSafe(rules: Rules, index: number): boolean {
  if (rules.safe === 'none') return false;
  if (COLORS.some((color) => START[color] === index)) return true;
  return rules.safe === 'startsAndStars' && STARS.includes(index);
}

/** Pieces on a track square, by player, leaving out players who finished. */
function occupants(config: GameConfig, sim: Sim, index: number): Map<number, number[]> {
  const found = new Map<number, number[]>();
  sim.pieces.forEach((row, player) => {
    if (sim.finishOrder.includes(player)) return;
    const color = colorOf(config, player);
    row.forEach((progress, piece) => {
      if (trackIndex(color, progress) === index) found.set(player, [...(found.get(player) ?? []), piece]);
    });
  });
  return found;
}

function isTower(rules: Rules, pieces: readonly number[] | undefined): boolean {
  return rules.towers !== 'none' && (pieces?.length ?? 0) >= 2;
}

/**
 * Where a piece ends up moving `steps` squares, or null when it cannot:
 * past the center with the exact-count rule, or bouncing back out of its
 * home column (only a bonus advance overshoots that far).
 */
function target(rules: Rules, from: number, steps: number): number | null {
  const raw = from + steps;
  if (raw <= CENTER) return raw;
  if (rules.finish === 'exact') return null;
  const bounced = 2 * CENTER - raw;
  return bounced >= FIRST_HOME ? bounced : null;
}

/** The options of `player` moving `steps` squares; `canExit` lets a piece leave the base. */
function optionsFor(config: GameConfig, sim: Sim, player: number, steps: number, kind: Option['move']['kind'], roll: Roll | null, canExit: boolean): Option[] {
  const { rules } = config;
  const color = colorOf(config, player);
  const row = sim.pieces[player] ?? [];
  const options: Option[] = [];
  const seen = new Set<number | null>();

  row.forEach((from, piece) => {
    // Pieces in the same place have the same moves: offer the first one only.
    if (seen.has(from)) return;
    seen.add(from);
    if (from === CENTER) return;

    let to: number;
    if (from === null) {
      if (!canExit) return;
      // Leaving the base onto the start square is never blocked, not even
      // by a tower on it (the manual says so for safe squares).
      to = 0;
    } else {
      const reached = target(rules, from, steps);
      if (reached === null) return;
      to = reached;
      if (rules.towers === 'block') {
        const last = Math.min(from + steps, LAST_TRACK);
        for (let progress = from + 1; progress <= last; progress++) {
          const index = trackIndex(color, progress);
          if (index === null) continue;
          for (const [other, pieces] of occupants(config, sim, index)) {
            if (other !== player && isTower(rules, pieces)) return;
          }
        }
      }
    }

    const captures: Capture[] = [];
    const index = trackIndex(color, to);
    if (index !== null && !isSafe(rules, index)) {
      for (const [other, pieces] of occupants(config, sim, index)) {
        if (other === player || isTower(rules, pieces)) continue;
        for (const captured of pieces) captures.push({ player: other, piece: captured });
      }
    }

    const move: Option['move'] =
      kind === 'bonus' ? { kind: 'bonus', piece } : { kind: 'move', roll: roll ?? 6, piece };
    options.push({ move, piece, from, to, captures });
  });
  return options;
}

function isVoidSix(rules: Rules, sim: Sim, roll: Roll): boolean {
  return roll === 6 && rules.threeSixes === 'void' && sim.sixes >= 2;
}

function rollOptions(config: GameConfig, sim: Sim, roll: Roll): Option[] {
  if (sim.over || sim.phase !== 'roll' || isVoidSix(config.rules, sim, roll)) return [];
  return optionsFor(config, sim, sim.current, roll, 'move', roll, exitsBase(config.rules, roll));
}

function bonusOptions(config: GameConfig, sim: Sim): Option[] {
  if (sim.over || sim.phase !== 'bonus') return [];
  return optionsFor(config, sim, sim.current, sim.bonus, 'bonus', null, false);
}

function piecesHome(sim: Sim, player: number): number {
  return (sim.pieces[player] ?? []).filter((progress) => progress === CENTER).length;
}

function nextPlayer(sim: Sim, from: number): number {
  const count = sim.pieces.length;
  for (let step = 1; step <= count; step++) {
    const candidate = (from + step) % count;
    if (!sim.finishOrder.includes(candidate)) return candidate;
  }
  return from;
}

/** Moves the piece, sends captured pieces home and records a finish. */
function applyOption(config: GameConfig, sim: Sim, player: number, option: Option): boolean {
  const row = sim.pieces[player];
  if (row === undefined) return false;
  row[option.piece] = option.to;
  for (const capture of option.captures) {
    const victim = sim.pieces[capture.player];
    if (victim !== undefined) victim[capture.piece] = null;
    const lost = sim.stats[capture.player];
    if (lost !== undefined) lost.lost += 1;
  }
  const stats = sim.stats[player];
  if (stats !== undefined) stats.captures += option.captures.length;

  if (!sim.finishOrder.includes(player) && piecesHome(sim, player) >= config.rules.piecesToWin) {
    sim.finishOrder.push(player);
    const left = sim.pieces.length - sim.finishOrder.length;
    if (left <= 1 || config.rules.stopAtWinner) sim.over = true;
    return true;
  }
  return false;
}

/** No number on the die lets the current player move. */
function lockedSim(config: GameConfig, sim: Sim): boolean {
  return !sim.over && sim.phase === 'roll' && ROLLS.every((roll) => rollOptions(config, sim, roll).length === 0);
}

/** Ends the move: the same player rolls again, or the turn passes. */
function endTurn(sim: Sim, again: boolean): boolean {
  sim.phase = 'roll';
  sim.bonus = 0;
  if (sim.over) return false;
  if (again && !sim.finishOrder.includes(sim.current)) return true;
  sim.current = nextPlayer(sim, sim.current);
  sim.sixes = 0;
  return false;
}

/**
 * After a capture under the 'bonus' rule: waits for the bonus move, or
 * drops the bonus when no piece can use it. Returns whether it was lost.
 */
function startBonus(config: GameConfig, sim: Sim, again: boolean): { lost: boolean; again: boolean } {
  sim.phase = 'bonus';
  sim.bonus = config.rules.bonusSteps;
  sim.againAfterBonus = again;
  if (sim.over) return { lost: false, again: endTurn(sim, false) };
  if (bonusOptions(config, sim).length > 0) return { lost: false, again: true };
  return { lost: true, again: endTurn(sim, again) };
}

function step(config: GameConfig, sim: Sim, move: Move): void {
  if (sim.over) throw new GameError('A partida já terminou.');
  const player = sim.current;
  const base = { player, move, captures: [] as Capture[], voided: false, bonusLost: false, finished: false };

  if (move.kind === 'bonus') {
    if (sim.phase !== 'bonus') throw new GameError('Não há avanço bônus para usar.');
    const option = bonusOptions(config, sim).find((o) => o.piece === move.piece);
    if (option === undefined) throw new GameError(`O peão ${move.piece + 1} não pode avançar ${sim.bonus} casas.`);
    const steps = sim.bonus;
    const finished = applyOption(config, sim, player, option);
    let again: boolean;
    let bonusLost = false;
    if (option.captures.length > 0 && config.rules.capture === 'bonus') {
      ({ lost: bonusLost, again } = startBonus(config, sim, sim.againAfterBonus));
    } else {
      again = endTurn(sim, sim.againAfterBonus);
    }
    sim.history.push({ ...base, roll: null, steps, piece: option.piece, from: option.from, to: option.to, captures: option.captures, finished, bonusLost, again });
    return;
  }

  if (sim.phase !== 'roll') throw new GameError('Use primeiro o avanço bônus.');

  if (move.kind === 'locked') {
    if (!lockedSim(config, sim)) throw new GameError('Há número no dado que permite mover: a vez não passa sozinha.');
    endTurn(sim, false);
    sim.history.push({ ...base, roll: null, steps: 0, piece: null, from: null, to: null, again: false });
    return;
  }

  if (!isRoll(move.roll)) throw new GameError('O dado vai de 1 a 6.');
  const roll = move.roll;
  const options = rollOptions(config, sim, roll);
  const voided = isVoidSix(config.rules, sim, roll);
  sim.sixes = roll === 6 ? sim.sixes + 1 : 0;
  const stats = sim.stats[player];
  if (stats !== undefined && roll === 6) stats.sixes += 1;

  if (move.kind === 'pass') {
    if (options.length > 0) throw new GameError(`Com ${roll} há peão para mover: passar não vale.`);
    const again = endTurn(sim, roll === 6 && !voided);
    sim.history.push({ ...base, roll, steps: roll, piece: null, from: null, to: null, voided, again });
    return;
  }

  const option = options.find((o) => o.piece === move.piece);
  if (option === undefined) throw new GameError(`O peão ${move.piece + 1} não pode andar ${roll}.`);
  const finished = applyOption(config, sim, player, option);
  const captured = option.captures.length > 0;
  let again: boolean;
  let bonusLost = false;
  if (captured && config.rules.capture === 'bonus') {
    ({ lost: bonusLost, again } = startBonus(config, sim, roll === 6));
  } else {
    // A 6 and a capture together still give a single extra roll.
    again = endTurn(sim, roll === 6 || (captured && config.rules.capture === 'extraRoll'));
  }
  sim.history.push({ ...base, roll, steps: roll, piece: option.piece, from: option.from, to: option.to, captures: option.captures, finished, bonusLost, again });
}

// Games are immutable, so each one's replay can be kept: play() then only
// applies the new move to the previous game's replay instead of starting over.
const replays = new WeakMap<Game, Sim>();

function replay(game: Game): Sim {
  const cached = replays.get(game);
  if (cached !== undefined) return cached;
  const sim = initialSim(game.config);
  for (const move of game.moves) step(game.config, sim, move);
  replays.set(game, sim);
  return sim;
}

export function getState(game: Game): GameState {
  const sim = replay(game);
  return {
    status: sim.over ? 'finished' : 'playing',
    pieces: sim.pieces.map((row) => [...row]),
    currentPlayer: sim.over ? null : sim.current,
    phase: sim.phase,
    bonus: sim.bonus,
    sixesInRow: sim.sixes,
    finishOrder: [...sim.finishOrder],
    stats: sim.stats.map((s) => ({ ...s })),
    history: sim.history,
  };
}

/** What the current player can do with this roll; empty means the roll is passed. */
export function legalMoves(game: Game, roll: Roll): Option[] {
  return rollOptions(game.config, replay(game), roll);
}

/** The pieces that can take the pending bonus advance. */
export function bonusMoves(game: Game): Option[] {
  return bonusOptions(game.config, replay(game));
}

/** Whether this roll is a third 6 in a row that does not count. */
export function isVoidedRoll(game: Game, roll: Roll): boolean {
  const sim = replay(game);
  return sim.phase === 'roll' && !sim.over && isVoidSix(game.config.rules, sim, roll);
}

/** Records a move, after checking it is legal. Never mutates `game`. */
export function play(game: Game, move: Move): Game {
  const sim = cloneSim(replay(game));
  step(game.config, sim, move);
  const next = { ...game, moves: [...game.moves, move] };
  replays.set(next, sim);
  return next;
}

/** Records the roll: the option's move, or a pass when no piece can use it. */
export function playRoll(game: Game, roll: Roll, piece?: number): Game {
  const options = legalMoves(game, roll);
  if (options.length === 0) return play(game, { kind: 'pass', roll });
  return play(game, { kind: 'move', roll, piece: piece ?? options[0]?.piece ?? 0 });
}

/** Whether no number on the die lets the current player move. */
export function isLocked(game: Game): boolean {
  return lockedSim(game.config, replay(game));
}

/**
 * Passes the turn of every player in a row who cannot move with any
 * number (recorded as 'locked' moves), so the next one who can is to
 * play. When every player still in the game is locked, nothing passes:
 * the turns then go on with the die, as on a real board.
 */
export function passLocked(game: Game): Game {
  const remaining = game.config.players.length - replay(game).finishOrder.length;
  let next = game;
  let passed = 0;
  while (isLocked(next)) {
    if (passed >= remaining - 1) return game;
    next = play(next, { kind: 'locked' });
    passed += 1;
  }
  return next;
}

/** The moves a player made: every event but a locked turn passed by the app. */
export function countPlays(history: readonly Event[]): number {
  return history.filter((event) => event.move.kind !== 'locked').length;
}

export function canUndo(game: Game): boolean {
  return game.moves.some((move) => move.kind !== 'locked');
}

/**
 * Takes back the last move a player made, with the locked turns passed
 * after it: they followed from that move.
 */
export function undo(game: Game): Game {
  if (!canUndo(game)) throw new GameError('Não há jogada para desfazer.');
  let end = game.moves.length;
  while (game.moves[end - 1]?.kind === 'locked') end -= 1;
  return { ...game, moves: game.moves.slice(0, end - 1) };
}
