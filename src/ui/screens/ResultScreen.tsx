import { useEffect } from 'react';

import { countPlays, getState, highlights, ranking, type Game, type HighlightKind } from '../../domain/index.ts';
import { Board } from '../components/Board.tsx';
import { ShareIcon, UndoIcon } from '../components/Icons.tsx';
import { nameList, ordinal, playerName, plural, rulesName } from '../format.ts';

interface ResultScreenProps {
  game: Game;
  onRematch: () => void;
  onNewSetup: () => void;
  onUndo: () => void;
  onShare: () => void;
}

const HIGHLIGHT_LABELS: Readonly<Record<HighlightKind, string>> = {
  captures: 'Mais capturas',
  sixes: 'Mais 6 tirados',
  lost: 'Mais peões comidos',
};

export function ResultScreen({ game, onRematch, onNewSetup, onUndo, onShare }: ResultScreenProps) {
  const { config } = game;
  const state = getState(game);
  const entries = ranking(game);
  const winner = entries[0];
  const name = (player: number) => playerName(config, player);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, []);

  return (
    <main className="screen result">
      <section className="result__main" aria-labelledby="result-title">
        <p className="result__eyebrow">
          Fim de jogo · {rulesName(config.rules)} · {plural(countPlays(state.history), 'jogada', 'jogadas')}
        </p>
        <h1 id="result-title" className="result__title">
          {winner === undefined ? 'Fim de jogo' : `${name(winner.player)} venceu!`}
        </h1>

        <ol className="ranking">
          {entries.map((entry) => {
            const color = config.players[entry.player]?.color ?? 'red';
            const detail = entry.finished
              ? config.rules.piecesToWin === 4
                ? 'Levou os 4 peões ao centro'
                : `Levou ${plural(config.rules.piecesToWin, 'peão', 'peões')} ao centro`
              : `${plural(entry.piecesHome, 'peão', 'peões')} no centro · ${plural(entry.distance, 'casa andada', 'casas andadas')}`;
            return (
              <li key={entry.player} className={entry.position === 1 ? 'ranking__card is-winner' : 'ranking__card'}>
                <span className="ranking__position">{ordinal(entry.position)}</span>
                <span className={`chip chip--big chip--${color}`} aria-hidden="true" />
                <span className="ranking__text">
                  <span className="ranking__name">{name(entry.player)}</span>
                  <span className="ranking__detail">{detail}</span>
                </span>
              </li>
            );
          })}
        </ol>

        {highlights(game).length > 0 && (
          <section className="card highlights" aria-labelledby="highlights-title">
            <h2 id="highlights-title" className="card__title">
              Destaques
            </h2>
            <dl className="highlights__list">
              {highlights(game).map((h) => (
                <div key={h.kind} className="highlight">
                  <dt>{HIGHLIGHT_LABELS[h.kind]}</dt>
                  <dd>
                    <strong>{nameList(h.players.map(name))}</strong> <span>{h.count}</span>
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        <div className="result__actions">
          <button type="button" className="button button--primary button--big" onClick={onRematch}>
            Revanche (mesmos jogadores)
          </button>
          <button type="button" className="button button--ghost" onClick={onShare}>
            <ShareIcon /> Compartilhar resultado
          </button>
          <button type="button" className="button button--ghost" onClick={onNewSetup}>
            Nova configuração
          </button>
        </div>
        <button type="button" className="link-button result__undo" onClick={onUndo}>
          <UndoIcon /> Desfazer a última jogada
        </button>
      </section>

      <div className="result__board" aria-hidden="true">
        <Board
          config={config}
          pieces={state.pieces}
          finished={state.finishOrder}
          options={[]}
          player={null}
          onChoose={() => undefined}
          starsSafe={config.rules.safe === 'startsAndStars'}
        />
      </div>
    </main>
  );
}
