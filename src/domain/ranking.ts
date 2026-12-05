import { CENTER } from './board.ts';
import { getState, type Game, type PlayerStats } from './game.ts';

export interface RankingEntry {
  readonly player: number;
  /** 1-based; players who did not finish and are level share a position. */
  readonly position: number;
  /** Finished the objective (in the order of the ranking). */
  readonly finished: boolean;
  readonly piecesHome: number;
  /** Squares covered by all pieces: what orders players who did not finish. */
  readonly distance: number;
  readonly stats: PlayerStats;
}

/**
 * Final ranking: first the players who finished, in the order they did;
 * then the others (when the game stopped at the winner), by pieces in the
 * center and then by the distance their pieces covered. Level players
 * share a position and the next one is skipped (1, 2, 2, 4): standard
 * competition ranking (ADR 0004).
 */
export function ranking(game: Game): RankingEntry[] {
  const state = getState(game);
  const entries = state.pieces.map((row, player) => ({
    player,
    finished: state.finishOrder.includes(player),
    piecesHome: row.filter((progress) => progress === CENTER).length,
    distance: row.reduce<number>((sum, progress) => sum + (progress === null ? 0 : progress + 1), 0),
    stats: state.stats[player] ?? { captures: 0, sixes: 0, lost: 0 },
  }));
  const finished = state.finishOrder.flatMap((player) => entries.filter((e) => e.player === player));
  const others = entries
    .filter((e) => !e.finished)
    .sort((a, b) => b.piecesHome - a.piecesHome || b.distance - a.distance || a.player - b.player);

  const ranked: RankingEntry[] = finished.map((entry, index) => ({ ...entry, position: index + 1 }));
  others.forEach((entry, index) => {
    const previous = others[index - 1];
    const level =
      previous !== undefined && previous.piecesHome === entry.piecesHome && previous.distance === entry.distance;
    const position = level ? (ranked[ranked.length - 1]?.position ?? 1) : ranked.length + 1;
    ranked.push({ ...entry, position });
  });
  return ranked;
}

export type HighlightKind = 'captures' | 'sixes' | 'lost';

export interface Highlight {
  readonly kind: HighlightKind;
  /** Everyone who shares the highest count. */
  readonly players: readonly number[];
  readonly count: number;
}

/** Who captured most, rolled most 6s and lost most pieces; left out when nobody did. */
export function highlights(game: Game): Highlight[] {
  const { stats } = getState(game);
  const kinds: HighlightKind[] = ['captures', 'sixes', 'lost'];
  return kinds.flatMap((kind) => {
    const count = Math.max(0, ...stats.map((s) => s[kind]));
    if (count === 0) return [];
    const players = stats.flatMap((s, player) => (s[kind] === count ? [player] : []));
    return [{ kind, players, count }];
  });
}
