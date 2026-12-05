import { ROLLS, type Roll } from '../../domain/index.ts';
import { DieFace } from './Die.tsx';

interface DiePadProps {
  selected: Roll | null;
  disabled?: boolean;
  onSelect: (roll: Roll) => void;
}

/** Six buttons, one per face: the player taps the number the real die shows. */
export function DiePad({ selected, disabled = false, onSelect }: DiePadProps) {
  return (
    <div className="die-pad" role="group" aria-label="Número que saiu no dado">
      {ROLLS.map((roll) => (
        <button
          key={roll}
          type="button"
          className={roll === selected ? 'die-pad__button is-selected' : 'die-pad__button'}
          aria-pressed={roll === selected}
          aria-label={`Saiu ${roll}`}
          disabled={disabled}
          onClick={() => onSelect(roll)}
        >
          <DieFace value={roll} />
          <span className="die-pad__number" aria-hidden="true">
            {roll}
          </span>
        </button>
      ))}
    </div>
  );
}
