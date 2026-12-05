/**
 * The fixed geometry of the classic 15 × 15 Ludo board. A piece only stores
 * its progress along its own route; where that is on the board comes from
 * here, for the rules (who shares a square) and the drawing alike.
 *
 * Progress:
 * - null: in the base (yard);
 * - 0 to 50: on the shared track, 0 being the color's start square;
 * - 51 to 55: the color's own home column;
 * - 56: the center (finished).
 */

/** Colors in clockwise order, from the top-left corner. */
export const COLORS = ['red', 'green', 'yellow', 'blue'] as const;
export type Color = (typeof COLORS)[number];

export const COLOR_LABELS: Readonly<Record<Color, string>> = {
  red: 'Vermelho',
  green: 'Verde',
  yellow: 'Amarelo',
  blue: 'Azul',
};

export const PIECES = 4;
export const TRACK_LENGTH = 52;
/** Last progress on the shared track, just before the home column. */
export const LAST_TRACK = 50;
export const FIRST_HOME = 51;
export const CENTER = 56;

/** A board square: row and column, 0 to 14, from the top-left corner. */
export type Cell = readonly [row: number, col: number];

/** The 52 track squares, clockwise, starting at red's start square. */
export const TRACK: readonly Cell[] = (() => {
  const cells: Cell[] = [];
  const run = (row: number, col: number, dRow: number, dCol: number, count: number) => {
    for (let i = 0; i < count; i++) cells.push([row + dRow * i, col + dCol * i]);
  };
  run(6, 1, 0, 1, 5);
  run(5, 6, -1, 0, 6);
  run(0, 7, 0, 0, 1);
  run(0, 8, 1, 0, 6);
  run(6, 9, 0, 1, 6);
  run(7, 14, 0, 0, 1);
  run(8, 14, 0, -1, 6);
  run(9, 8, 1, 0, 6);
  run(14, 7, 0, 0, 1);
  run(14, 6, -1, 0, 6);
  run(8, 5, 0, -1, 6);
  run(7, 0, 0, 0, 1);
  run(6, 0, 0, 0, 1);
  return cells;
})();

/** Index in TRACK of each color's start square. */
export const START: Readonly<Record<Color, number>> = { red: 0, green: 13, yellow: 26, blue: 39 };

/** Track indexes of the four stars, 8 squares after each start. */
export const STARS: readonly number[] = COLORS.map((color) => (START[color] + 8) % TRACK_LENGTH);

/** Each color's home column, from its entrance to the square before the center. */
export const HOME: Readonly<Record<Color, readonly Cell[]>> = {
  red: [1, 2, 3, 4, 5].map((col): Cell => [7, col]),
  green: [1, 2, 3, 4, 5].map((row): Cell => [row, 7]),
  yellow: [13, 12, 11, 10, 9].map((col): Cell => [7, col]),
  blue: [13, 12, 11, 10, 9].map((row): Cell => [row, 7]),
};

/** Top-left square of each color's 6 × 6 base. */
export const BASE: Readonly<Record<Color, Cell>> = {
  red: [0, 0],
  green: [0, 9],
  yellow: [9, 9],
  blue: [9, 0],
};

/** The track index a piece is on, or null off the shared track. */
export function trackIndex(color: Color, progress: number | null): number | null {
  if (progress === null || progress > LAST_TRACK) return null;
  return (START[color] + progress) % TRACK_LENGTH;
}

/** The square a piece is on, or null in the base or the center. */
export function cellOf(color: Color, progress: number | null): Cell | null {
  if (progress === null || progress >= CENTER) return null;
  if (progress <= LAST_TRACK) return TRACK[(START[color] + progress) % TRACK_LENGTH] ?? null;
  return HOME[color][progress - FIRST_HOME] ?? null;
}

export function isColor(value: unknown): value is Color {
  return COLORS.includes(value as Color);
}
