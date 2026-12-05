import { useState, type FormEvent } from 'react';

import {
  COLORS,
  COLOR_LABELS,
  DEFAULT_RULES,
  MIN_PLAYERS,
  PRESETS,
  presetOf,
  type Color,
  type GameConfig,
  type Rules,
} from '../../domain/index.ts';
import type { LastSetup } from '../../storage/persistence.ts';
import { SlidersIcon } from '../components/Icons.tsx';
import { InstallHint } from '../components/InstallHint.tsx';
import { RulesEditor } from '../components/RulesEditor.tsx';
import { rulesSummary } from '../format.ts';

interface SetupScreenProps {
  lastSetup: LastSetup | null;
  persistent: boolean;
  onStart: (config: GameConfig) => void;
  /** The rules on screen, so the rules dialog can show them before the game. */
  onRulesChange: (rules: Rules) => void;
}

interface Seat {
  readonly playing: boolean;
  readonly name: string;
}

const defaultName = (color: Color) => COLOR_LABELS[color];

function initialSeats(lastSetup: LastSetup | null): Record<Color, Seat> {
  const seats = Object.fromEntries(COLORS.map((color) => [color, { playing: false, name: '' }])) as Record<Color, Seat>;
  // Two players sit at opposite corners, as on a real board.
  const players = lastSetup?.players ?? [
    { name: '', color: 'red' as const },
    { name: '', color: 'yellow' as const },
  ];
  for (const player of players) {
    seats[player.color] = { playing: true, name: player.name === defaultName(player.color) ? '' : player.name };
  }
  return seats;
}

/**
 * Players sit at their color's corner and play clockwise, as around a real
 * board; the setup only chooses who starts.
 */
export function SetupScreen({ lastSetup, persistent, onStart, onRulesChange }: SetupScreenProps) {
  const [seats, setSeats] = useState(() => initialSeats(lastSetup));
  const [starter, setStarter] = useState<Color>(lastSetup?.players[0]?.color ?? 'red');
  const [rules, setRulesState] = useState<Rules>(lastSetup?.rules ?? DEFAULT_RULES);
  const [autoMove, setAutoMove] = useState(lastSetup?.autoMove ?? false);
  const [editing, setEditing] = useState(false);

  const setRules = (next: Rules) => {
    setRulesState(next);
    onRulesChange(next);
  };

  const playing = COLORS.filter((color) => seats[color].playing);
  const first = playing.includes(starter) ? starter : (playing[0] ?? 'red');
  const nameOf = (color: Color) => seats[color].name.trim() || defaultName(color);
  const names = playing.map(nameOf);
  const duplicates = new Set(names.filter((name, index) => names.indexOf(name) !== index));
  const preset = presetOf(rules);
  const ready = playing.length >= MIN_PLAYERS && duplicates.size === 0;

  const update = (color: Color, seat: Partial<Seat>) => {
    setSeats({ ...seats, [color]: { ...seats[color], ...seat } });
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!ready) return;
    const start = playing.indexOf(first);
    const order = [...playing.slice(start), ...playing.slice(0, start)];
    onStart({ players: order.map((color) => ({ name: nameOf(color), color })), rules, autoMove });
  };

  return (
    <main className="screen screen--setup">
      <form className="card setup" onSubmit={submit}>
        <h1 className="screen__title">Nova partida</h1>

        <fieldset className="setup__section">
          <legend className="setup__label">Jogadores: cada um no canto da sua cor</legend>
          <ul className="seats">
            {COLORS.map((color) => (
              <li key={color} className={seats[color].playing ? 'seat is-playing' : 'seat'}>
                <label className="seat__toggle">
                  <input
                    type="checkbox"
                    checked={seats[color].playing}
                    onChange={(event) => update(color, { playing: event.target.checked })}
                  />
                  <span className={`chip chip--${color}`} aria-hidden="true" />
                  <span className="seat__color">{COLOR_LABELS[color]}</span>
                </label>
                <input
                  className="seat__name"
                  type="text"
                  value={seats[color].name}
                  placeholder={seats[color].playing ? defaultName(color) : 'Fora da partida'}
                  aria-label={`Nome de quem joga com o ${COLOR_LABELS[color].toLowerCase()}`}
                  maxLength={20}
                  autoComplete="off"
                  disabled={!seats[color].playing}
                  onChange={(event) => update(color, { name: event.target.value })}
                />
              </li>
            ))}
          </ul>
          {playing.length < MIN_PLAYERS && (
            <p className="form-error" role="alert">
              Marque pelo menos {MIN_PLAYERS} cores.
            </p>
          )}
          {duplicates.size > 0 && (
            <p className="form-error" role="alert">
              Nomes repetidos: {[...duplicates].join(', ')}.
            </p>
          )}
        </fieldset>

        {playing.length >= MIN_PLAYERS && (
          <fieldset className="setup__section">
            <legend className="setup__label">Quem começa</legend>
            <div className="starter" role="radiogroup">
              {playing.map((color) => (
                <label key={color} className={color === first ? 'starter__option is-selected' : 'starter__option'}>
                  <input type="radio" name="starter" checked={color === first} onChange={() => setStarter(color)} />
                  <span className={`chip chip--${color}`} aria-hidden="true" />
                  {nameOf(color)}
                </label>
              ))}
            </div>
            <p className="note">
              Para decidir quem começa, cada um joga o dado: começa quem tirar o maior número, e quem empatar joga
              de novo. Depois, a vez segue no sentido horário: vermelho, verde, amarelo, azul.
            </p>
          </fieldset>
        )}

        <fieldset className="setup__section">
          <legend className="setup__label">Regras</legend>
          <div className="presets" role="radiogroup">
            {PRESETS.map((p) => (
              <label key={p.id} className={preset?.id === p.id ? 'preset is-selected' : 'preset'}>
                <input type="radio" name="preset" checked={preset?.id === p.id} onChange={() => setRules(p.rules)} />
                <span className="badge badge--accent">{p.badge}</span>
                <span className="preset__name">{p.name}</span>
                <span className="preset__summary">{rulesSummary(p.rules)}</span>
              </label>
            ))}
            {/* Opens the editor on every tap or key, also when already chosen (a
                checked radio fires no change): it is the one way to adjust the rules. */}
            <label className={preset === null ? 'preset is-selected' : 'preset'}>
              <input
                type="radio"
                name="preset"
                checked={preset === null}
                onChange={() => setEditing(true)}
                onClick={() => setEditing(true)}
                onKeyDown={(event) => {
                  // A checked radio ignores Space; Enter would submit the form.
                  if (event.key === ' ' || event.key === 'Enter') {
                    event.preventDefault();
                    setEditing(true);
                  }
                }}
              />
              <span className="preset__name">Personalizado</span>
              <span className="preset__summary">
                {preset === null ? rulesSummary(rules) : 'Mude o que quiser, a partir das regras atuais'}
              </span>
              <span className="preset__action">
                <SlidersIcon /> {preset === null ? 'Ajustar de novo' : 'Ajustar regras'}
              </span>
            </label>
          </div>
          <label className="switch">
            <input type="checkbox" checked={autoMove} onChange={(event) => setAutoMove(event.target.checked)} />
            <span>
              <strong>Mover sozinho quando só há um movimento</strong>
              <small>Desligado, o app sempre espera o toque no peão, para todos verem o que aconteceu.</small>
            </span>
          </label>
        </fieldset>

        <button type="submit" className="button button--primary button--big" disabled={!ready}>
          Começar partida
        </button>

        <p className="note">
          Jogue com dados de verdade: o app é o tabuleiro e o juiz das regras.{' '}
          {persistent
            ? 'A partida fica salva só neste navegador, neste aparelho.'
            : 'Este navegador não permite salvar dados: se a página for fechada, a partida se perde.'}
        </p>

        <InstallHint />
      </form>

      <RulesEditor
        open={editing}
        rules={rules}
        onSave={(next) => {
          setRules(next);
          setEditing(false);
        }}
        onClose={() => setEditing(false)}
      />
    </main>
  );
}
