/** Sharing the app or a result: the system share sheet, or the clipboard. */

import { COLOR_LABELS, countPlays, getState, highlights, ranking, type Game } from '../domain/index.ts';
import { nameList, ordinal, plural, rulesName } from './format.ts';

export interface ShareContent {
  title: string;
  text: string;
  url: string;
}

export type ShareOutcome = 'shared' | 'copied' | 'cancelled' | 'failed';

export const APP_SHARE_TEXT = 'Tabuleiro de Ludo para jogar com dados de verdade.';

/** The app's published address, from wherever it is running. */
export function appUrl(): string {
  return new URL(import.meta.env.BASE_URL, window.location.origin).href;
}

const HIGHLIGHT_LABELS = { captures: 'Mais capturas', sixes: 'Mais 6', lost: 'Mais peões comidos' } as const;

/**
 * The final ranking as plain text, for a chat:
 *
 *   Ludo Mesa · Clássico brasileiro · 212 jogadas
 *   Ana venceu!
 *   1º Ana (vermelho)
 *   2º Bia (verde): 3 peões no centro
 *   Mais capturas: Ana (5)
 */
export function resultShareText(game: Game): string {
  const { config } = game;
  const state = getState(game);
  const entries = ranking(game);
  const name = (player: number) => config.players[player]?.name ?? '';
  const color = (player: number) => {
    const c = config.players[player]?.color;
    return c === undefined ? '' : COLOR_LABELS[c].toLowerCase();
  };
  const winner = entries[0];

  return [
    `Ludo Mesa · ${rulesName(config.rules)} · ${plural(countPlays(state.history), 'jogada', 'jogadas')}`,
    winner === undefined ? '' : `${name(winner.player)} venceu!`,
    ...entries.map((entry) => {
      const head = `${ordinal(entry.position)} ${name(entry.player)} (${color(entry.player)})`;
      return entry.finished ? head : `${head}: ${plural(entry.piecesHome, 'peão', 'peões')} no centro`;
    }),
    ...highlights(game).map(
      (h) => `${HIGHLIGHT_LABELS[h.kind]}: ${nameList(h.players.map(name))} (${h.count})`,
    ),
  ]
    .filter((line) => line !== '')
    .join('\n');
}

/**
 * Opens the system share sheet where there is one (phones, some desktop
 * browsers), otherwise copies the text and the link to the clipboard.
 */
export async function shareOrCopy(content: ShareContent): Promise<ShareOutcome> {
  if (typeof navigator.share === 'function' && (navigator.canShare?.(content) ?? true)) {
    try {
      await navigator.share(content);
      return 'shared';
    } catch (error) {
      // Closing the sheet is a choice, not a failure.
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled';
    }
  }
  try {
    await navigator.clipboard.writeText(`${content.text}\n${content.url}`);
    return 'copied';
  } catch {
    return 'failed';
  }
}
