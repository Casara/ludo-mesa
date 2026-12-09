import { useState } from 'react';

import {
  CENTER,
  COLOR_LABELS,
  bonusMoves,
  getState,
  isVoidedRoll,
  legalMoves,
  type Game,
  type Move,
  type Option,
  type Roll,
} from '../../domain/index.ts';
import { Board } from '../components/Board.tsx';
import { Dialog } from '../components/Dialog.tsx';
import { DiePad } from '../components/DiePad.tsx';
import { UndoIcon } from '../components/Icons.tsx';
import { ToastRegion } from '../components/ToastRegion.tsx';
import { describeEvent, describeOption, eventToast, ordinal, playerName, reminder } from '../format.ts';
import { useToast } from '../hooks/useToast.ts';
import { useWakeLock } from '../hooks/useWakeLock.ts';

interface GameScreenProps {
  game: Game;
  onPlay: (move: Move) => Game;
  onUndo: () => void;
}

const LOG_LENGTH = 6;

export function GameScreen({ game, onPlay, onUndo }: GameScreenProps) {
  const { config } = game;
  const state = getState(game);
  const player = state.currentPlayer ?? 0;
  const current = config.players[player];
  const turn = game.moves.length;
  // The die tapped for this move; a new move (or undo) clears it by itself.
  const [pick, setPick] = useState<{ at: number; roll: Roll } | null>(null);
  // The finish announced in a dialog, until dismissed.
  const [announced, setAnnounced] = useState<number | null>(null);
  const [toast, showToast] = useToast();
  useWakeLock(true);

  const roll = pick?.at === turn ? pick.roll : null;
  const bonus = state.phase === 'bonus';
  const options: Option[] = bonus ? bonusMoves(game) : roll === null ? [] : legalMoves(game, roll);
  const steps = bonus ? state.bonus : (roll ?? 0);

  const record = (move: Move) => {
    const next = onPlay(move);
    const after = getState(next);
    // The move, then any locked turns the app passed after it.
    const [event, ...passed] = after.history.slice(state.history.length);
    if (event === undefined) return;
    const place = event.finished ? after.finishOrder.indexOf(event.player) + 1 : null;
    const lines = [eventToast(config, event, place), ...passed.map((e) => eventToast(config, e, null))];
    showToast(lines.filter((line) => line !== null).join(' · ') || null);
    if (event.finished && after.status === 'playing') setAnnounced(next.moves.length);
  };

  const select = (value: Roll) => {
    const available = legalMoves(game, value);
    if (available.length === 0) {
      // Nothing to choose: the roll is recorded as a pass at once.
      record({ kind: 'pass', roll: value });
      return;
    }
    if (config.autoMove && available.length === 1 && available[0] !== undefined) {
      record(available[0].move);
      return;
    }
    setPick({ at: turn, roll: value });
  };

  const undo = () => {
    // Undo takes back the last move made, with the locked turns after it.
    const last = state.history.findLast((event) => event.move.kind !== 'locked');
    showToast(last === undefined ? null : `Desfeito: ${describeEvent(config, last)}`);
    onUndo();
  };

  const finishedEvent = announced === turn ? state.history.at(-1) : undefined;
  const log = state.history.slice(-LOG_LENGTH).reverse();

  let prompt: string;
  if (bonus) prompt = `Avanço bônus: escolha um peão para andar +${state.bonus}`;
  else if (roll === null) prompt = 'Quanto saiu no dado?';
  else prompt = `Saiu ${roll}: toque num peão destacado`;

  return (
    <main className="screen game">
      <div className="game__board">
        <Board
          config={config}
          pieces={state.pieces}
          finished={state.finishOrder}
          options={options}
          player={state.currentPlayer}
          onChoose={(option) => record(option.move)}
          starsSafe={config.rules.safe === 'startsAndStars'}
        />
      </div>

      <div className="game__panel">
        <section className="card turn" aria-labelledby="turn-name">
          <div className={`turn__bar turn__bar--${current?.color ?? 'red'}`} role="status">
            <span className={`chip chip--big chip--${current?.color ?? 'red'}`} aria-hidden="true" />
            <span className="turn__who">
              <span className="turn__label">
                Vez de
                {!bonus && config.rules.threeSixes === 'void' && state.sixesInRow === 2 && ' · outro 6 não vale'}
              </span>
              <span id="turn-name" className="turn__name">
                {current?.name}
              </span>
            </span>
            <span className="turn__reminder">{reminder(config.rules)}</span>
          </div>

          <p className="turn__prompt">{prompt}</p>
          {!bonus && <DiePad selected={roll} onSelect={select} />}
          {!bonus && roll !== null && isVoidedRoll(game, roll) && (
            <p className="note">Terceiro 6 seguido: não vale.</p>
          )}

          {options.length > 0 && (
            <ul className="options" aria-label="Movimentos possíveis">
              {options.map((option) => (
                <li key={option.piece}>
                  <button
                    type="button"
                    className={option.captures.length > 0 ? 'option is-capture' : 'option'}
                    onClick={() => record(option.move)}
                  >
                    {describeOption(config, option, steps)}
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="turn__actions">
            <button type="button" className="button button--ghost" onClick={undo} disabled={turn === 0}>
              <UndoIcon /> Desfazer
            </button>
          </div>
        </section>

        <section className="card standings" aria-labelledby="standings-title">
          <h2 id="standings-title" className="card__title">
            Peões no centro
          </h2>
          <ul className="standings__list">
            {config.players.map((p, index) => {
              const home = (state.pieces[index] ?? []).filter((progress) => progress === CENTER).length;
              const place = state.finishOrder.indexOf(index);
              return (
                <li key={p.color} className={index === state.currentPlayer ? 'standing is-turn' : 'standing'}>
                  <span className={`chip chip--${p.color}`} aria-hidden="true" />
                  <span className="standing__name">{p.name}</span>
                  {place >= 0 && <span className="badge badge--accent">{ordinal(place + 1)}</span>}
                  <span className="standing__pieces" aria-label={`${home} de 4 no centro`}>
                    {[0, 1, 2, 3].map((i) => (
                      <span key={i} className={i < home ? `dot dot--${p.color} is-home` : `dot dot--${p.color}`} />
                    ))}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="card log" aria-labelledby="log-title">
          <h2 id="log-title" className="card__title">
            Últimas jogadas
          </h2>
          {log.length === 0 ? (
            <p className="note">
              {current?.name} ({COLOR_LABELS[current?.color ?? 'red'].toLowerCase()}) começa.
            </p>
          ) : (
            <ol className="log__list">
              {log.map((event, index) => (
                <li key={state.history.length - index}>{describeEvent(config, event)}</li>
              ))}
            </ol>
          )}
        </section>
      </div>

      <ToastRegion toast={toast} />

      <Dialog
        open={finishedEvent !== undefined}
        title={
          finishedEvent === undefined
            ? ''
            : `${playerName(config, finishedEvent.player)} terminou em ${ordinal(state.finishOrder.indexOf(finishedEvent.player) + 1)}!`
        }
        onClose={() => setAnnounced(null)}
        actions={
          <button type="button" className="button button--primary" onClick={() => setAnnounced(null)} autoFocus>
            Continuar a partida
          </button>
        }
      >
        <p>
          {finishedEvent !== undefined && state.finishOrder.length === 1 ? 'Temos um vencedor! ' : ''}
          Os outros continuam jogando para definir as próximas posições. Quem terminou não joga mais.
        </p>
      </Dialog>
    </main>
  );
}
