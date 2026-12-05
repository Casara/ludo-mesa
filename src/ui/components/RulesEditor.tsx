import { useState } from 'react';

import type { Rules } from '../../domain/index.ts';
import { RULE_GROUPS, rulesName } from '../format.ts';
import { Dialog } from './Dialog.tsx';

interface RulesEditorProps {
  open: boolean;
  rules: Rules;
  onSave: (rules: Rules) => void;
  onClose: () => void;
}

/**
 * Every group of the rules manual as a single choice. It starts from the
 * chosen preset; any change makes the rules "Personalizado".
 */
export function RulesEditor({ open, rules, onSave, onClose }: RulesEditorProps) {
  return (
    <Dialog open={open} title="Ajustar regras" onClose={onClose} wide>
      {/* Remounted on every opening, so it starts from the current rules. */}
      {open && <EditorBody initial={rules} onSave={onSave} onClose={onClose} />}
    </Dialog>
  );
}

function EditorBody({ initial, onSave, onClose }: { initial: Rules; onSave: (rules: Rules) => void; onClose: () => void }) {
  const [draft, setDraft] = useState(initial);

  return (
    <form
      className="rules-editor"
      onSubmit={(event) => {
        event.preventDefault();
        onSave(draft);
      }}
    >
      <p className="note">
        Regras: <strong>{rulesName(draft)}</strong>. Mudar qualquer opção de um preset vira “Personalizado”.
      </p>
      {RULE_GROUPS.filter((g) => g.when?.(draft) ?? true).map((g) => (
        <fieldset key={g.key} className="rule-group">
          <legend className="rule-group__title">
            <span className="rules__number">{g.number}</span> {g.title}
          </legend>
          {g.intro !== undefined && <p className="rule-group__intro">{g.intro}</p>}
          {g.choices.map((choice) => {
            const selected = draft[g.key] === choice.value;
            return (
              <label key={String(choice.value)} className={selected ? 'rule-option is-selected' : 'rule-option'}>
                <input
                  type="radio"
                  name={g.key}
                  checked={selected}
                  onChange={() => setDraft({ ...draft, [g.key]: choice.value })}
                />
                <span>
                  <span className="rule-option__label">
                    {choice.label}
                    {choice.badge !== undefined && <span className="badge">{choice.badge}</span>}
                  </span>
                  <span className="rule-option__detail">{choice.detail}</span>
                </span>
              </label>
            );
          })}
        </fieldset>
      ))}
      <div className="rules-editor__actions">
        <button type="button" className="button button--ghost" onClick={onClose}>
          Cancelar
        </button>
        <button type="submit" className="button button--primary">
          Usar estas regras
        </button>
      </div>
    </form>
  );
}
