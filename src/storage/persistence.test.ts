import { describe, expect, it } from 'vitest';

import { DEFAULT_RULES, createGame, getState, play, undo, type Game } from '../domain/index.ts';
import {
  GAME_KEY,
  SCHEMA_VERSION,
  clearGame,
  loadGame,
  loadLastSetup,
  saveGame,
  saveLastSetup,
} from './persistence.ts';
import { KEY_PREFIX, memoryStore, type KeyValueStore } from './store.ts';
import { THEME_KEY, loadThemePreference, resolveTheme, saveThemePreference } from './theme.ts';

const CONFIG = {
  players: [
    { name: 'Ana', color: 'red' as const },
    { name: 'Bia', color: 'yellow' as const },
  ],
  rules: DEFAULT_RULES,
  autoMove: false,
};

function sampleGame(): Game {
  let game = createGame(CONFIG);
  game = play(game, { kind: 'move', roll: 6, piece: 0 }); // red out, rolls again
  game = play(game, { kind: 'move', roll: 4, piece: 0 }); // red to 4
  game = play(game, { kind: 'pass', roll: 3 }); // yellow cannot move
  return game;
}

function storeWith(saved: unknown): KeyValueStore {
  return memoryStore({ [GAME_KEY]: JSON.stringify(saved) });
}

describe('saving and recovering a game', () => {
  it('uses keys prefixed with the app name', () => {
    expect(KEY_PREFIX).toBe('ludo-mesa:');
    expect(GAME_KEY.startsWith(KEY_PREFIX)).toBe(true);
  });

  it('reports an empty store', () => {
    expect(loadGame(memoryStore())).toEqual({ status: 'empty' });
  });

  it('recovers the exact game that was saved', () => {
    const store = memoryStore();
    const game = sampleGame();
    const now = new Date('2026-12-04T20:00:00Z');
    expect(saveGame(store, game, now)).toBe(true);

    const loaded = loadGame(store);
    expect(loaded.status).toBe('ok');
    if (loaded.status !== 'ok') return;
    expect(loaded.game).toEqual(game);
    expect(loaded.savedAt).toEqual(now);
    const state = getState(loaded.game);
    expect(state.pieces[0]).toEqual([4, null, null, null]);
    expect(state.currentPlayer).toBe(0);
  });

  it('keeps enough history to undo after reloading', () => {
    const store = memoryStore();
    saveGame(store, sampleGame());
    const loaded = loadGame(store);
    if (loaded.status !== 'ok') throw new Error('expected a saved game');
    expect(getState(undo(loaded.game)).currentPlayer).toBe(1);
  });

  it('removes the saved game on discard', () => {
    const store = memoryStore();
    saveGame(store, sampleGame());
    clearGame(store);
    expect(loadGame(store)).toEqual({ status: 'empty' });
  });

  it('rejects data that is not JSON', () => {
    expect(loadGame(memoryStore({ [GAME_KEY]: '{not json' })).status).toBe('invalid');
  });

  it('rejects a save from another schema version', () => {
    const loaded = loadGame(storeWith({ schemaVersion: SCHEMA_VERSION + 1, savedAt: '', game: sampleGame() }));
    expect(loaded.status).toBe('invalid');
    if (loaded.status === 'invalid') expect(loaded.reason).toMatch(/versão/);
  });

  it('reads a save from version 1, before locked turns existed', () => {
    const loaded = loadGame(storeWith({ schemaVersion: 1, savedAt: '2026-12-04T20:00:00Z', game: sampleGame() }));
    expect(loaded.status).toBe('ok');
    if (loaded.status === 'ok') expect(loaded.game).toEqual(sampleGame());
  });

  it('rejects a locked turn where the player could move', () => {
    const game = { ...sampleGame(), moves: [...sampleGame().moves, { kind: 'locked' }] };
    const loaded = loadGame(storeWith({ schemaVersion: SCHEMA_VERSION, savedAt: '', game }));
    // Red has a piece out and three in the base: a 6 moves, so no locked turn.
    expect(loaded.status).toBe('invalid');
  });

  it('rejects incomplete or malformed data', () => {
    const good = sampleGame();
    const broken: unknown[] = [
      null,
      [],
      { schemaVersion: SCHEMA_VERSION },
      { schemaVersion: SCHEMA_VERSION, game: { config: good.config } },
      { schemaVersion: SCHEMA_VERSION, game: { ...good, config: { ...good.config, rules: { exit: 'seven' } } } },
      {
        schemaVersion: SCHEMA_VERSION,
        game: { ...good, config: { ...good.config, players: [{ name: 'Ana', color: 'pink' }] } },
      },
      { schemaVersion: SCHEMA_VERSION, game: { ...good, moves: [{ kind: 'jump', roll: 1 }] } },
      { schemaVersion: SCHEMA_VERSION, game: { ...good, moves: [{ kind: 'move', roll: '6', piece: 0 }] } },
    ];
    for (const saved of broken) {
      expect(loadGame(storeWith(saved)).status).toBe('invalid');
    }
  });

  it('rejects a save whose moves break the rules', () => {
    const good = sampleGame();
    const loaded = loadGame(
      storeWith({
        schemaVersion: SCHEMA_VERSION,
        savedAt: '',
        // A 3 cannot take a piece out of the base.
        game: { ...good, moves: [{ kind: 'move', roll: 3, piece: 0 }] },
      }),
    );
    expect(loaded.status).toBe('invalid');
    if (loaded.status === 'invalid') expect(loaded.reason).toMatch(/regras/);
  });

  it('reports a failing store instead of throwing', () => {
    const failing: KeyValueStore = {
      getItem: () => {
        throw new Error('denied');
      },
      setItem: () => {
        throw new Error('quota');
      },
      removeItem: () => {
        throw new Error('denied');
      },
    };
    expect(saveGame(failing, sampleGame())).toBe(false);
    expect(loadGame(failing)).toEqual({ status: 'empty' });
    expect(() => clearGame(failing)).not.toThrow();
  });
});

describe('last setup', () => {
  it('remembers players, colors and rules for the next game', () => {
    const store = memoryStore();
    expect(loadLastSetup(store)).toBeNull();
    saveLastSetup(store, CONFIG);
    expect(loadLastSetup(store)).toEqual(CONFIG);
  });
});

describe('theme preference', () => {
  it('defaults to following the system', () => {
    expect(loadThemePreference(memoryStore())).toBe('system');
    expect(loadThemePreference(memoryStore({ [THEME_KEY]: 'purple' }))).toBe('system');
  });

  it('is kept across sessions', () => {
    const store = memoryStore();
    saveThemePreference(store, 'dark');
    expect(loadThemePreference(store)).toBe('dark');
  });

  it('resolves "system" from the OS and falls back to light', () => {
    expect(resolveTheme('system', true)).toBe('dark');
    expect(resolveTheme('system', false)).toBe('light');
    expect(resolveTheme('light', true)).toBe('light');
    expect(resolveTheme('dark', false)).toBe('dark');
  });
});
