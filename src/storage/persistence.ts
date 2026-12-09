import {
  GameError,
  createGame,
  isColor,
  parseRules,
  play,
  type Game,
  type GameConfig,
  type Move,
  type Player,
} from '../domain/index.ts';
import { KEY_PREFIX, type KeyValueStore } from './store.ts';

export const GAME_KEY = `${KEY_PREFIX}game`;
export const SETUP_KEY = `${KEY_PREFIX}last-setup`;

/**
 * Bumped whenever the saved shape changes. A save this version cannot read
 * (a newer one, say) is reported as invalid rather than guessed at.
 */
// 2: adds the 'locked' move. A version 1 save is a version 2 save without
// it, so both load.
export const SCHEMA_VERSION = 2;
const READABLE_VERSIONS: readonly number[] = [1, 2];

interface SavedGame {
  readonly schemaVersion: number;
  readonly savedAt: string;
  readonly game: Game;
}

export type LoadResult =
  | { readonly status: 'empty' }
  | { readonly status: 'ok'; readonly game: Game; readonly savedAt: Date }
  | { readonly status: 'invalid'; readonly reason: string };

/** Writes the game. Storage failures (quota, disabled storage) are reported, not thrown. */
export function saveGame(store: KeyValueStore, game: Game, now: Date = new Date()): boolean {
  const saved: SavedGame = { schemaVersion: SCHEMA_VERSION, savedAt: now.toISOString(), game };
  try {
    store.setItem(GAME_KEY, JSON.stringify(saved));
    return true;
  } catch {
    return false;
  }
}

export function clearGame(store: KeyValueStore): void {
  try {
    store.removeItem(GAME_KEY);
  } catch {
    // Nothing left to do: the next save overwrites it anyway.
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parsePlayer(value: unknown): Player | null {
  if (!isRecord(value) || typeof value.name !== 'string' || !isColor(value.color)) return null;
  return { name: value.name, color: value.color };
}

function parseConfig(value: unknown): GameConfig | null {
  if (!isRecord(value) || !Array.isArray(value.players) || typeof value.autoMove !== 'boolean') return null;
  const players = value.players.map(parsePlayer);
  const rules = parseRules(value.rules);
  if (rules === null || players.some((player) => player === null)) return null;
  return { players: players as Player[], rules, autoMove: value.autoMove };
}

const isInteger = (value: unknown): value is number => typeof value === 'number' && Number.isInteger(value);

/** Checks a move's shape only; whether it is legal is the domain's call. */
function parseMove(value: unknown): Move | null {
  if (!isRecord(value)) return null;
  switch (value.kind) {
    case 'move':
      return isInteger(value.roll) && isInteger(value.piece)
        ? ({ kind: 'move', roll: value.roll, piece: value.piece } as Move)
        : null;
    case 'pass':
      return isInteger(value.roll) ? ({ kind: 'pass', roll: value.roll } as Move) : null;
    case 'bonus':
      return isInteger(value.piece) ? { kind: 'bonus', piece: value.piece } : null;
    case 'locked':
      return { kind: 'locked' };
    default:
      return null;
  }
}

/**
 * Reads the saved game back. The game is rebuilt by replaying every saved
 * move through the domain, so a save that was edited by hand, truncated or
 * written by a buggy version is rejected instead of producing an
 * impossible board.
 */
export function loadGame(store: KeyValueStore): LoadResult {
  let raw: string | null;
  try {
    raw = store.getItem(GAME_KEY);
  } catch {
    return { status: 'empty' };
  }
  if (raw === null) return { status: 'empty' };

  let saved: unknown;
  try {
    saved = JSON.parse(raw);
  } catch {
    return { status: 'invalid', reason: 'Os dados salvos estão corrompidos.' };
  }
  if (!isRecord(saved)) {
    return { status: 'invalid', reason: 'Os dados salvos estão corrompidos.' };
  }
  if (typeof saved.schemaVersion !== 'number' || !READABLE_VERSIONS.includes(saved.schemaVersion)) {
    return { status: 'invalid', reason: 'A partida salva é de uma versão incompatível do aplicativo.' };
  }

  const game = isRecord(saved.game) ? saved.game : null;
  const config = parseConfig(game?.config);
  const rawMoves = game?.moves;
  if (config === null || !Array.isArray(rawMoves)) {
    return { status: 'invalid', reason: 'Os dados salvos estão incompletos.' };
  }
  const moves = rawMoves.map(parseMove);
  if (moves.some((move) => move === null)) {
    return { status: 'invalid', reason: 'Os dados salvos têm uma jogada inválida.' };
  }

  try {
    const rebuilt = (moves as Move[]).reduce(
      (current, move) => play(current, move),
      createGame(config),
    );
    const savedAt = new Date(typeof saved.savedAt === 'string' ? saved.savedAt : Number.NaN);
    return { status: 'ok', game: rebuilt, savedAt };
  } catch (error) {
    if (error instanceof GameError) {
      return { status: 'invalid', reason: `A partida salva não segue as regras: ${error.message}` };
    }
    throw error;
  }
}

/** What the setup screen remembers between games: players, colors, rules. */
export type LastSetup = GameConfig;

export function saveLastSetup(store: KeyValueStore, setup: LastSetup): void {
  try {
    store.setItem(SETUP_KEY, JSON.stringify(setup));
  } catch {
    // A convenience only: losing it costs retyping names.
  }
}

export function loadLastSetup(store: KeyValueStore): LastSetup | null {
  try {
    const raw = store.getItem(SETUP_KEY);
    return raw === null ? null : parseConfig(JSON.parse(raw));
  } catch {
    return null;
  }
}
