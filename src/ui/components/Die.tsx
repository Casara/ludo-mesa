import type { Roll } from '../../domain/index.ts';

const PIPS: Readonly<Record<Roll, readonly (readonly [number, number])[]>> = {
  1: [[0.5, 0.5]],
  2: [
    [0.28, 0.28],
    [0.72, 0.72],
  ],
  3: [
    [0.27, 0.27],
    [0.5, 0.5],
    [0.73, 0.73],
  ],
  4: [
    [0.28, 0.28],
    [0.72, 0.28],
    [0.28, 0.72],
    [0.72, 0.72],
  ],
  5: [
    [0.27, 0.27],
    [0.73, 0.27],
    [0.5, 0.5],
    [0.27, 0.73],
    [0.73, 0.73],
  ],
  6: [
    [0.28, 0.24],
    [0.72, 0.24],
    [0.28, 0.5],
    [0.72, 0.5],
    [0.28, 0.76],
    [0.72, 0.76],
  ],
};

/** A die face: what the player sees on the table, so the pad shows pips, not digits. */
export function DieFace({ value }: { value: Roll }) {
  return (
    <svg className="die" viewBox="0 0 1 1" aria-hidden="true" focusable="false">
      <rect className="die__body" x="0.04" y="0.04" width="0.92" height="0.92" rx="0.2" />
      {PIPS[value].map(([x, y]) => (
        <circle key={`${x}${y}`} className="die__pip" cx={x} cy={y} r="0.095" />
      ))}
    </svg>
  );
}
