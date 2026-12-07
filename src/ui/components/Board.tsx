import {
  BASE,
  CENTER,
  COLORS,
  COLOR_LABELS,
  HOME,
  START,
  STARS,
  TRACK,
  cellOf,
  type Color,
  type GameConfig,
  type Option,
} from '../../domain/index.ts';

interface BoardProps {
  config: GameConfig;
  pieces: readonly (readonly (number | null)[])[];
  /** Players who already finished: their remaining pieces are faded. */
  finished: readonly number[];
  /** The current player's options: rings on the pieces, dashed destinations. */
  options: readonly Option[];
  player: number | null;
  onChoose: (option: Option) => void;
  /** Safe stars are drawn only when the rules make them safe. */
  starsSafe: boolean;
}

/** The board's corner radius (in squares). */
const CORNER = 0.3;

/**
 * A base's 6×6 square, with the corner that sits on the board's corner
 * rounded like the board, so the color does not stick out of its edge.
 */
function basePath(row: number, col: number): string {
  const size = 6;
  const corners = [
    [col, row],
    [col + size, row],
    [col + size, row + size],
    [col, row + size],
  ] as const;
  const onEdge = (v: number) => v === 0 || v === 15;
  return (
    corners
      .map(([x, y], i) => {
        if (!onEdge(x) || !onEdge(y)) return `${i === 0 ? 'M' : 'L'}${x},${y}`;
        // Come in along the previous side, arc to the next one.
        const [px, py] = corners[(i + 3) % 4] ?? [x, y];
        const [nx, ny] = corners[(i + 1) % 4] ?? [x, y];
        const step = (from: number, to: number) => Math.sign(from - to) * CORNER;
        const start = `${x + step(px, x)},${y + step(py, y)}`;
        const end = `${x + step(nx, x)},${y + step(ny, y)}`;
        return `${i === 0 ? 'M' : 'L'}${start} A${CORNER},${CORNER} 0 0 1 ${end}`;
      })
      .join(' ') + ' Z'
  );
}

/** The four places in a base, relative to its top-left square (in squares). */
const SLOTS: readonly (readonly [number, number])[] = [
  [2, 2],
  [2, 4],
  [4, 2],
  [4, 4],
];

/**
 * Where finished pieces sit: four places inside each color's triangle of
 * the center, so they never spill into a neighbor's. Red's (offsets from
 * the board's center), turned a quarter clockwise for each next color.
 */
const RED_HOME_SPOTS: readonly (readonly [number, number])[] = [
  [-1.2, -0.55],
  [-1.2, 0],
  [-1.2, 0.55],
  [-0.68, 0],
];
const QUARTER_TURNS: Readonly<Record<Color, number>> = { red: 0, green: 1, yellow: 2, blue: 3 };

export function centerSpot(color: Color, k: number): readonly [number, number] {
  let [dx, dy] = RED_HOME_SPOTS[k] ?? [-0.68, 0];
  for (let turn = 0; turn < QUARTER_TURNS[color]; turn++) [dx, dy] = [-dy, dx];
  return [7.5 + dx, 7.5 + dy];
}

const STAR_POINTS = (() => {
  const points: string[] = [];
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 === 0 ? 0.34 : 0.15;
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    points.push(`${(0.5 + radius * Math.cos(angle)).toFixed(3)},${(0.52 + radius * Math.sin(angle)).toFixed(3)}`);
  }
  return points.join(' ');
})();

/**
 * Center of a piece (x, y in squares): a base place, a square, or its place
 * in the center (`home`: how many of its color's pieces got there before it).
 */
function piecePoint(color: Color, index: number, progress: number | null, home = 0): readonly [number, number] {
  if (progress === null) {
    const [row, col] = BASE[color];
    const [sr, sc] = SLOTS[index] ?? [2, 2];
    return [col + sc, row + sr];
  }
  const cell = progress >= CENTER ? null : cellOf(color, progress);
  return cell === null ? centerSpot(color, home) : [cell[1] + 0.5, cell[0] + 0.5];
}

/**
 * The classic 15 × 15 board, drawn in SVG from the domain's geometry: it
 * scales from a phone to a TV. Only the player's options can be tapped; the
 * list of options under the board is the accessible way to move, so the
 * drawing itself is hidden from screen readers.
 */
export function Board({ config, pieces, finished, options, player, onChoose, starsSafe }: BoardProps) {
  const playing = new Set(config.players.map((p) => p.color));
  const colorOf = (p: number) => config.players[p]?.color ?? 'red';
  const optionOf = new Map(options.map((option) => [option.piece, option]));

  // Pieces sharing a square are fanned out a little so all stay visible.
  const stacked = new Map<string, number>();
  const placed = pieces.flatMap((row, p) => {
    let home = 0;
    return row.map((progress, index) => {
      const color = colorOf(p);
      const atCenter = progress !== null && progress >= CENTER;
      let [x, y] = piecePoint(color, index, progress, atCenter ? home++ : 0);
      let layer = 0;
      if (progress !== null && !atCenter) {
        const key = `${x},${y}`;
        layer = stacked.get(key) ?? 0;
        stacked.set(key, layer + 1);
        x += layer * 0.16;
        y -= layer * 0.16;
      }
      return { p, index, color, progress, x, y, layer };
    });
  });
  // On a shared square the first piece (the lowest number, the one a move
  // takes) is drawn last, on top: the others peek out behind it, and they
  // do not cover its tap area.
  placed.sort((a, b) => b.layer - a.layer);

  return (
    <svg
      className="board"
      viewBox="-0.1 -0.1 15.2 15.2"
      role="img"
      aria-label={`Tabuleiro: ${config.players.map((pl) => `${pl.name} (${COLOR_LABELS[pl.color].toLowerCase()})`).join(', ')}`}
    >
      <rect className="board__bg" x="0" y="0" width="15" height="15" rx={CORNER} />

      {COLORS.map((color) => {
        const [row, col] = BASE[color];
        return (
          <g key={color} className={playing.has(color) ? 'board__base' : 'board__base is-empty'}>
            <path className={`fill--${color}`} d={basePath(row, col)} />
            <rect className="board__yard" x={col + 1} y={row + 1} width="4" height="4" rx="0.6" />
            {SLOTS.map(([sr, sc]) => (
              <circle key={`${sr}${sc}`} className={`fill-soft--${color}`} cx={col + sc} cy={row + sr} r="0.45" />
            ))}
          </g>
        );
      })}

      {TRACK.map(([row, col], index) => {
        const owner = COLORS.find((color) => START[color] === index);
        return (
          <g key={index}>
            <rect className={owner ? `board__cell fill--${owner}` : 'board__cell'} x={col} y={row} width="1" height="1" />
            {owner !== undefined && (
              <polygon className="board__start-star" points={STAR_POINTS} transform={`translate(${col} ${row})`} />
            )}
            {owner === undefined && STARS.includes(index) && (
              <polygon
                className={starsSafe ? 'board__star is-safe' : 'board__star'}
                points={STAR_POINTS}
                transform={`translate(${col} ${row})`}
              />
            )}
          </g>
        );
      })}

      {COLORS.map((color) =>
        HOME[color].map(([row, col]) => (
          <rect key={`${color}${row}${col}`} className={`board__cell fill--${color}`} x={col} y={row} width="1" height="1" />
        )),
      )}

      <polygon className="fill--green" points="6,6 9,6 7.5,7.5" />
      <polygon className="fill--yellow" points="9,6 9,9 7.5,7.5" />
      <polygon className="fill--blue" points="6,9 9,9 7.5,7.5" />
      <polygon className="fill--red" points="6,6 6,9 7.5,7.5" />

      {/* Destinations under the pieces, so a capture's target stays visible. */}
      {player !== null &&
        options.map((option) => {
          const home = (pieces[player] ?? []).filter((progress) => progress === CENTER).length;
          const [x, y] = piecePoint(colorOf(player), option.piece, option.to, home);
          return (
            <g key={`to${option.piece}`} className="board__target" onClick={() => onChoose(option)}>
              <circle
                className={option.captures.length > 0 ? 'board__destination is-capture' : 'board__destination'}
                cx={x}
                cy={y}
                r="0.4"
              />
              <circle className="board__hit" cx={x} cy={y} r="0.6" />
            </g>
          );
        })}

      {placed.map(({ p, index, color, progress, x, y }) => {
        const option = p === player ? optionOf.get(index) : undefined;
        const faded = finished.includes(p) && progress !== CENTER;
        const small = progress !== null && progress >= CENTER;
        return (
          <g
            key={`${color}${index}`}
            className={['board__piece', option ? 'is-movable' : '', faded ? 'is-faded' : ''].join(' ')}
            style={{ transform: `translate(${x}px, ${y}px)` }}
            onClick={option ? () => onChoose(option) : undefined}
          >
            {option && <circle className="board__ring" r="0.6" />}
            <circle className={`piece piece--${color}`} r={small ? 0.21 : 0.34} />
            {/* The number the texts use ("peão 2"). Pieces in the center are
                too small for it, and never move again. */}
            {!small && (
              <text className={`piece__number piece__number--${color}`} aria-hidden="true">
                {index + 1}
              </text>
            )}
            {option && <circle className="board__hit" r="0.7" />}
          </g>
        );
      })}

    </svg>
  );
}
