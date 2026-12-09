// Prints a FigCraft script (JSON) that draws every screen of the app into
// design/ludo-mesa.figcraft and exports the link-preview image to
// public/og.png (make design does it all).
//
// The file is a design reference, rebuilt from the code, so it never drifts
// from it:
// - colors are FigCraft variables made from src/styles/theme.css, one mode
//   per theme (Claro, Escuro), and every layer is bound to them; the board's
//   colors are the same in both themes and come from the same file;
// - icons are the paths of src/ui/components/Icons.tsx;
// - the board geometry and the example games come from the real domain
//   (scripts/examples.mjs, shared with the screenshots).
// Edits made in FigCraft are lost on the next run: bring a design decision
// back into theme.css and the components, then rebuild the file.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import {
  BASE,
  CENTER,
  COLORS,
  COLOR_LABELS,
  HOME,
  PRESETS,
  START,
  STARS,
  TRACK,
  bonusMoves,
  cellOf,
  getState,
  highlights,
  legalMoves,
  passLocked,
  play,
  ranking,
} from '../src/domain/index.ts';
import { RULE_GROUPS, chosen, describeEvent, describeOption, eventToast, reminder, rulesName, rulesSummary } from '../src/ui/format.ts';
import { PLAYERS, beforeFirstFinish, beforeLock, bonusGame, finishedGame, midGame, turboGame } from './examples.mjs';

const root = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url));
const FONT = 'Inter';

// ---------- Tokens: theme.css → variables with a Claro and an Escuro mode ----------

const css = readFileSync(root('src/styles/theme.css'), 'utf8');
const darkStart = css.indexOf("[data-theme='dark']");
const colorsOf = (block) =>
  Object.fromEntries([...block.matchAll(/--color-([a-z-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)].map((m) => [m[1], m[2]]));
const light = colorsOf(css.slice(0, darkStart));
const dark = colorsOf(css.slice(darkStart));
const TOKENS = Object.keys(light).filter((name) => name in dark);
// The board's colors: in :root only, the same in both themes.
const fixed = (name) => {
  if (!(name in light)) throw new Error(`unknown color ${name}`);
  return light[name];
};
const PIECE = Object.fromEntries(
  COLORS.map((color) => [color, { main: fixed(color), dark: fixed(`${color}-dark`), soft: fixed(`${color}-soft`) }]),
);

// ---------- Icons: the 24×24 stroked paths of Icons.tsx ----------

// The preset cards' heights, measured by a first run (make design runs
// twice; see scripts/design-measure.mjs): the cards of a row take the
// tallest one's height, as the CSS grid stretches them, which FigCraft's
// grid does not do (a card that fills its cell collapses).
const measured = process.env.DESIGN_MEASURED ? JSON.parse(readFileSync(process.env.DESIGN_MEASURED, 'utf8')) : {};

const iconSource = readFileSync(root('src/ui/components/Icons.tsx'), 'utf8');
const ICONS = Object.fromEntries(
  [...iconSource.matchAll(/export const (\w+)Icon = \(\) => \(([\s\S]*?)\n\);/g)].map(([, name, body]) => {
    const strokes = [...body.matchAll(/<path d="([^"]+)"(?! fill)/g)].map((m) => m[1]);
    const dots = [...body.matchAll(/<circle cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)"( fill)?/g)].map(
      ([, cx, cy, r, filled]) => ({ cx: +cx, cy: +cy, r: +r, filled: filled !== undefined }),
    );
    return [name, { strokes, dots }];
  }),
);

// ---------- Script and layer helpers ----------

const script = [];
const cmd = (command, params) => script.push({ command, params });
const v = (token) => {
  if (!TOKENS.includes(token)) throw new Error(`unknown token ${token}`);
  return { $var: token };
};

/** A token, or a fixed color (the board's, the link preview's). */
const paint = (color) => (color.startsWith('#') ? color : v(color));

const text = (characters, size, weight = 400, color = 'text', props = {}) => ({
  type: 'text',
  characters,
  props: { fontFamily: FONT, fontSize: size, fontWeight: weight, fill: paint(color), ...props },
});

const frame = (name, children = [], props = {}) => ({
  type: 'frame',
  name,
  props: { fill: null, ...props },
  children,
});

const row = (name, children, props = {}) =>
  frame(name, children, { layout: 'horizontal', crossAlign: 'center', sizingH: 'fill', sizingV: 'hug', ...props });
const column = (name, children, props = {}) =>
  frame(name, children, { layout: 'vertical', sizingH: 'fill', sizingV: 'hug', ...props });

/**
 * The top-left corner of an SVG path's box. FigCraft puts a new vector's
 * box at the given x/y, so each path needs its own offset inside the icon.
 * Handles the commands Icons.tsx uses (M L H V C A Z, absolute or relative);
 * curves and arcs are sampled, which is exact enough at this size.
 */
function pathOrigin(d) {
  const tokens = d.match(/[a-zA-Z]|-?(?:\d+\.?\d*|\.\d+)/g);
  const points = [];
  let i = 0;
  let command = '';
  let [x, y] = [0, 0];
  let start = [0, 0];
  const num = () => Number(tokens[i++]);
  while (i < tokens.length) {
    if (/[a-zA-Z]/.test(tokens[i])) command = tokens[i++];
    const rel = command === command.toLowerCase();
    const [ox, oy] = rel ? [x, y] : [0, 0];
    switch (command.toUpperCase()) {
      case 'M':
        [x, y] = [ox + num(), oy + num()];
        start = [x, y];
        command = rel ? 'l' : 'L'; // further pairs are line-tos
        break;
      case 'L':
        [x, y] = [ox + num(), oy + num()];
        break;
      case 'H':
        x = (rel ? x : 0) + num();
        break;
      case 'V':
        y = (rel ? y : 0) + num();
        break;
      case 'C': {
        const p = [[x, y], [ox + num(), oy + num()], [ox + num(), oy + num()], [ox + num(), oy + num()]];
        for (let t = 0; t <= 1; t += 0.05) {
          const u = 1 - t;
          const w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
          points.push([w.reduce((a, k, j) => a + k * p[j][0], 0), w.reduce((a, k, j) => a + k * p[j][1], 0)]);
        }
        [x, y] = p[3];
        break;
      }
      case 'A': {
        let [rx, ry] = [Math.abs(num()), Math.abs(num())];
        num(); // x-axis rotation: always 0 in Icons.tsx
        const large = num();
        const sweep = num();
        const [x2, y2] = [ox + num(), oy + num()];
        // Endpoint to center parameterization (SVG spec, F.6.5), no rotation.
        const [dx, dy] = [(x - x2) / 2, (y - y2) / 2];
        const scale = Math.sqrt(Math.max(1, (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry)));
        rx *= scale;
        ry *= scale;
        const sign = large === sweep ? -1 : 1;
        const num2 = rx * rx * ry * ry - rx * rx * dy * dy - ry * ry * dx * dx;
        const coef = sign * Math.sqrt(Math.max(0, num2 / (rx * rx * dy * dy + ry * ry * dx * dx)));
        const [cx, cy] = [coef * ((rx * dy) / ry) + (x + x2) / 2, coef * (-(ry * dx) / rx) + (y + y2) / 2];
        const angle = (ux, uy) => Math.atan2(uy, ux);
        const a1 = angle((x - cx) / rx, (y - cy) / ry);
        let delta = angle((x2 - cx) / rx, (y2 - cy) / ry) - a1;
        if (sweep && delta < 0) delta += 2 * Math.PI;
        if (!sweep && delta > 0) delta -= 2 * Math.PI;
        for (let k = 0; k <= 32; k++) {
          const a = a1 + (delta * k) / 32;
          points.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]);
        }
        [x, y] = [x2, y2];
        break;
      }
      case 'Z':
        [x, y] = start;
        break;
      default:
        throw new Error(`path command ${command} not handled in ${d}`);
    }
    points.push([x, y]);
  }
  return [Math.min(...points.map((p) => p[0])), Math.min(...points.map((p) => p[1]))];
}

/** An icon at 24 px (the app draws them at 20). */
function icon(name, color = 'text') {
  const shape = ICONS[name];
  if (shape === undefined) throw new Error(`unknown icon ${name}`);
  return {
    type: 'frame',
    name: `${name}Icon`,
    width: 24,
    height: 24,
    props: { fill: null, clip: false },
    children: [
      ...shape.strokes.map((d) => {
        const [x, y] = pathOrigin(d);
        return {
          type: 'vector',
          name: 'traço',
          x,
          y,
          props: { path: d, fill: null, stroke: v(color), strokeWeight: 2, strokeCap: 'round', strokeJoin: 'round' },
        };
      }),
      ...shape.dots.map(({ cx, cy, r, filled }) => ({
        type: 'ellipse',
        name: 'círculo',
        x: cx - r,
        y: cy - r,
        width: 2 * r,
        height: 2 * r,
        props: filled ? { fill: v(color) } : { fill: null, stroke: v(color), strokeWeight: 2, strokeAlign: 'center' },
      })),
    ],
  };
}

const card = (name, children, props = {}) =>
  column(name, children, {
    fill: v('surface'),
    stroke: v('border'),
    strokeWeight: 1,
    cornerRadius: 16,
    padding: 16,
    gap: 14,
    ...props,
  });

function button(label, { kind = 'primary', iconName, big = false, wrap = false } = {}) {
  const color = { primary: 'on-primary', danger: 'on-danger', ghost: 'text' }[kind];
  const labelProps = wrap ? { sizingH: 'fill', textAlign: 'center' } : {};
  return row(
    label,
    [...(iconName ? [icon(iconName, color)] : []), text(label, big ? 17 : 15, 700, color, labelProps)],
    {
      fill: v({ primary: 'primary', danger: 'danger', ghost: 'surface' }[kind]),
      stroke: kind === 'ghost' ? v('border') : null,
      strokeWeight: 1,
      cornerRadius: 10,
      gap: 8,
      mainAlign: 'center',
      padding: big ? [18, 16, 18, 16] : [12, 16, 12, 16],
    },
  );
}

// A border on the bottom side only: the other sides must be zeroed, or
// they keep the default weight.
const BOTTOM_LINE = { stroke: { $var: 'border' }, strokeTopWeight: 0, strokeRightWeight: 0, strokeLeftWeight: 0, strokeBottomWeight: 1 };

const eyebrow = (label, color = 'text-muted') => text(label.toUpperCase(), 12, 700, color, { letterSpacing: '8%' });

// ---------- Board (the geometry of src/domain/board.ts) ----------

const SLOTS = [[2, 2], [2, 4], [4, 2], [4, 4]];
// Four places inside each color's triangle of the center (as Board.tsx).
const RED_HOME_SPOTS = [[-1.2, -0.55], [-1.2, 0], [-1.2, 0.55], [-0.68, 0]];
const QUARTER_TURNS = { red: 0, green: 1, yellow: 2, blue: 3 };
function centerSpot(color, k) {
  let [dx, dy] = RED_HOME_SPOTS[k];
  for (let turn = 0; turn < QUARTER_TURNS[color]; turn++) [dx, dy] = [-dy, dx];
  return [7.5 + dx, 7.5 + dy];
}

function piecePoint(color, index, progress, home = 0) {
  if (progress === null) {
    const [row, col] = BASE[color];
    const [sr, sc] = SLOTS[index];
    return [col + sc, row + sr];
  }
  if (progress >= CENTER) return centerSpot(color, home);
  const [row, col] = cellOf(color, progress);
  return [col + 0.5, row + 0.5];
}

/**
 * The 15 × 15 board, as Board.tsx draws it. `options` are the current
 * player's moves: a ring on each piece, a dashed destination (red when it
 * captures).
 */
function board(size, game, { options = [], player = null } = {}) {
  const { config } = game;
  const state = getState(game);
  const c = size / 15;
  const layers = [];
  const rect = (name, r, col, w, h, props) =>
    layers.push({ type: 'rectangle', name, x: col * c, y: r * c, width: w * c, height: h * c, props });
  const line = { stroke: fixed('board-line'), strokeWeight: Math.max(0.5, c * 0.04) };
  const playing = new Set(config.players.map((p) => p.color));

  for (const color of COLORS) {
    const [r, col] = BASE[color];
    // The corner on the board's corner is rounded like the board (Board.tsx).
    const round = (top, left) => (r === (top ? 0 : 9) && col === (left ? 0 : 9) ? c * 0.3 : 0);
    const corners = [round(true, true), round(true, false), round(false, false), round(false, true)];
    rect(`Base ${COLOR_LABELS[color]}`, r, col, 6, 6, { fill: PIECE[color].main, opacity: playing.has(color) ? 1 : 0.45, cornerRadius: corners });
    rect('Pátio', r + 1, col + 1, 4, 4, { fill: fixed('board'), cornerRadius: c * 0.6 });
    for (const [sr, sc] of SLOTS) {
      layers.push({ type: 'ellipse', name: 'Lugar', x: (col + sc - 0.45) * c, y: (r + sr - 0.45) * c, width: 0.9 * c, height: 0.9 * c, props: { fill: PIECE[color].soft } });
    }
  }
  const star = (name, r, col, props) =>
    layers.push({ type: 'star', name, x: (col + 0.16) * c, y: (r + 0.16) * c, width: 0.68 * c, height: 0.68 * c, props: { pointCount: 5, innerRadius: 0.45, ...props } });
  TRACK.forEach(([r, col], index) => {
    const owner = COLORS.find((color) => START[color] === index);
    rect(`Casa ${index}`, r, col, 1, 1, { fill: owner ? PIECE[owner].main : fixed('board'), ...line });
    if (owner) star('Saída', r, col, { fill: fixed('board'), opacity: 0.85 });
    else if (STARS.includes(index)) {
      star('Estrela', r, col, config.rules.safe === 'startsAndStars' ? { fill: fixed('star') } : { fill: null, stroke: fixed('star'), strokeWeight: 1 });
    }
  });
  for (const color of COLORS) {
    for (const [r, col] of HOME[color]) rect(`Reta ${COLOR_LABELS[color]}`, r, col, 1, 1, { fill: PIECE[color].main, ...line });
  }
  const s = 3 * c;
  const tri = (name, d, x, y, color) => layers.push({ type: 'vector', name, x, y, props: { path: d, fill: PIECE[color].main } });
  tri('Centro verde', `M0 0 L${s} 0 L${s / 2} ${s / 2} Z`, 6 * c, 6 * c, 'green');
  tri('Centro amarelo', `M${s / 2} 0 L0 ${s / 2} L${s / 2} ${s} Z`, 7.5 * c, 6 * c, 'yellow');
  tri('Centro azul', `M0 ${s / 2} L${s} ${s / 2} L${s / 2} 0 Z`, 6 * c, 7.5 * c, 'blue');
  tri('Centro vermelho', `M0 0 L${s / 2} ${s / 2} L0 ${s} Z`, 6 * c, 6 * c, 'red');

  const ellipse = (name, cx, cy, d, props) =>
    layers.push({ type: 'ellipse', name, x: cx * c - d / 2, y: cy * c - d / 2, width: d, height: d, props });
  const colorOf = (p) => config.players[p].color;

  if (player !== null) {
    for (const option of options) {
      const home = state.pieces[player].filter((p) => p === CENTER).length;
      const [x, y] = piecePoint(colorOf(player), option.piece, option.to, home);
      const capture = option.captures.length > 0;
      ellipse(capture ? 'Destino com captura' : 'Destino', x, y, 0.8 * c, {
        fill: null,
        stroke: fixed(capture ? 'capture' : 'ring'),
        strokeWeight: Math.max(1.5, c * (capture ? 0.11 : 0.08)),
        dashes: [Math.max(2, c * 0.16), Math.max(1.5, c * 0.1)],
      });
    }
  }
  const stacked = new Map();
  const pieces = [];
  state.pieces.forEach((row, p) => {
    const color = colorOf(p);
    let home = 0;
    row.forEach((progress, index) => {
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
      pieces.push({ p, color, index, progress, atCenter, x, y, layer });
    });
  });
  // As Board.tsx: on a shared square the lowest number (the one a move
  // takes) is drawn last, on top.
  pieces.sort((a, b) => b.layer - a.layer);
  for (const { p, color, index, progress, atCenter, x, y } of pieces) {
    const movable = p === player && options.some((o) => o.piece === index);
    if (movable) ellipse('Pode andar', x, y, 1.2 * c, { fill: null, stroke: fixed('ring'), strokeWeight: Math.max(1.5, c * 0.1) });
    const d = (progress !== null && progress >= CENTER ? 0.42 : 0.68) * c;
    const faded = state.finishOrder.includes(p) && progress !== CENTER;
    ellipse(`Peão ${COLOR_LABELS[color]} ${index + 1}`, x, y, d, {
      fill: PIECE[color].main,
      stroke: PIECE[color].dark,
      strokeWeight: Math.max(1, c * 0.07),
      opacity: faded ? 0.35 : 1,
    });
    // The number the texts use, as Board.tsx: not on pieces in the center.
    if (!atCenter) {
      const number = fixed(color === 'yellow' ? 'piece-number-dark' : 'piece-number');
      layers.push({
        type: 'frame',
        name: `Número ${index + 1}`,
        x: x * c - d / 2,
        y: y * c - d / 2,
        width: d,
        height: d,
        props: { fill: null, layout: 'horizontal', mainAlign: 'center', crossAlign: 'center', opacity: faded ? 0.35 : 1 },
        children: [text(String(index + 1), 0.42 * c, 800, number)],
      });
    }
  }
  return {
    type: 'frame',
    name: 'Tabuleiro',
    width: size,
    height: size,
    props: { fill: fixed('board'), stroke: fixed('board-edge'), strokeWeight: Math.max(1.5, c * 0.12), cornerRadius: c * 0.3, clip: true },
    children: layers,
  };
}

/** A die face, as Die.tsx draws it. */
function dieFace(n, size, { selected = false } = {}) {
  const spots = {
    1: [[0.5, 0.5]],
    2: [[0.28, 0.28], [0.72, 0.72]],
    3: [[0.27, 0.27], [0.5, 0.5], [0.73, 0.73]],
    4: [[0.28, 0.28], [0.72, 0.28], [0.28, 0.72], [0.72, 0.72]],
    5: [[0.27, 0.27], [0.73, 0.27], [0.5, 0.5], [0.27, 0.73], [0.73, 0.73]],
    6: [[0.28, 0.24], [0.72, 0.24], [0.28, 0.5], [0.72, 0.5], [0.28, 0.76], [0.72, 0.76]],
  }[n];
  const r = size * 0.095;
  return {
    type: 'frame',
    name: `Dado ${n}`,
    width: size,
    height: size,
    props: { fill: fixed('die'), stroke: fixed('pip'), strokeWeight: Math.max(1, size * 0.05), cornerRadius: size * 0.2, opacity: selected ? 1 : 1 },
    children: spots.map(([x, y]) => ({ type: 'ellipse', name: 'ponto', x: x * size - r, y: y * size - r, width: 2 * r, height: 2 * r, props: { fill: fixed('pip') } })),
  };
}

// ---------- Header and screens ----------

/** The app icon (public/favicon.svg): the board's corners around a die. */
function logo(size) {
  const s = size / 64;
  const square = (color, x, y) => ({ type: 'rectangle', name: COLOR_LABELS[color], x: x * s, y: y * s, width: 23 * s, height: 23 * s, props: { fill: PIECE[color].main, cornerRadius: 5 * s } });
  const pips = [[25.5, 25.5], [38.5, 25.5], [32, 32], [25.5, 38.5], [38.5, 38.5]];
  return {
    type: 'frame',
    name: 'Logo',
    width: size,
    height: size,
    props: { fill: '#1b2433', cornerRadius: 14 * s },
    children: [
      square('red', 7, 7), square('green', 34, 7), square('yellow', 34, 34), square('blue', 7, 34),
      { type: 'rectangle', name: 'Dado', x: 19 * s, y: 19 * s, width: 26 * s, height: 26 * s, props: { fill: '#ffffff', stroke: '#1b2433', strokeWeight: 2.5 * s, cornerRadius: 6 * s } },
      ...pips.map(([cx, cy], i) => ({ type: 'ellipse', name: 'ponto', x: (cx - 2.6) * s, y: (cy - 2.6) * s, width: 5.2 * s, height: 5.2 * s, props: { fill: i === 2 ? PIECE.red.main : '#1b2433' } })),
    ],
  };
}

const PHONE = { width: 390, height: 844 };
const TABLET = { width: 1180, height: 820 };

function header(wide, actions) {
  const brand = wide
    ? row('Marca', [logo(32), column('Nome', [text('Ludo Mesa', 17, 800, 'on-brand'), text('O tabuleiro na tela, o dado na mão', 12, 400, 'on-brand', { opacity: 0.75 })], { sizingH: 'hug', gap: 1 })], { gap: 12, sizingH: 'fill' })
    : row('Marca', [logo(32), text('Ludo Mesa', 18, 800, 'on-brand')], { gap: 10, sizingH: 'fill' });
  const items = actions.map(([iconName, label]) =>
    row(label, [icon(iconName, 'on-brand'), ...(wide ? [text(label, 15, 500, 'on-brand')] : [])], { sizingH: 'hug', gap: 6, padding: 8 }),
  );
  return row('Cabeçalho', [brand, ...items], { fill: v('brand'), gap: wide ? 12 : 4, padding: wide ? [10, 16, 10, 16] : [12, 12, 12, 16] });
}

const HEADER_SETUP = [['Share', 'Compartilhar'], ['Book', 'Regras'], ['Sun', 'Claro']];
const HEADER_GAME = [['Share', 'Compartilhar'], ['Trash', 'Descartar'], ['Book', 'Regras'], ['Sun', 'Claro']];

/** A full screen; on the phone the height hugs the content, as the page scrolls. */
function screen(name, { wide = false, actions = HEADER_SETUP, body, bodyProps = {} }) {
  const size = wide ? TABLET : PHONE;
  const page = [
    header(wide, actions),
    frame('Conteúdo', body, {
      layout: wide ? 'horizontal' : 'vertical',
      gap: 12,
      padding: wide ? [16, 16, 16, 16] : [12, 12, 24, 12],
      sizingH: 'fill',
      sizingV: wide ? 'fill' : 'hug',
      crossAlign: 'min',
      ...bodyProps,
    }),
  ];
  return {
    type: 'frame',
    name,
    ...size,
    props: { fill: v('bg'), layout: 'vertical', sizingV: wide ? 'fixed' : 'hug', minHeight: wide ? null : PHONE.height, clip: true, mainAlign: wide ? 'min' : 'spaceBetween' },
    // The phone frames show the whole page, so they end with the footer
    // (AppFooter.tsx), at the bottom when the page is short (spaceBetween, as
    // flex: 1 on #main); the larger frames are one window high, and the
    // footer is below the fold.
    children: wide
      ? page
      : [
          column('Página', page),
          column('Rodapé', [text('© 2026 Rodrigo Casara · Código aberto (licença MIT)', 13, 400, 'text-muted', { sizingH: 'fill', textAlign: 'center' })], { padding: [4, 16, 16, 16] }),
        ],
  };
}

const chip = (color, d = 16) => ({ type: 'ellipse', name: COLOR_LABELS[color], width: d, height: d, props: { fill: PIECE[color].main, stroke: v('surface'), strokeWeight: 2 } });
const badge = (label, accent = false) =>
  row(label, [text(label.toUpperCase(), 10, 700, accent ? 'turn-text' : 'text-muted', { letterSpacing: '4%' })], { sizingH: 'hug', fill: v(accent ? 'turn-bg' : 'surface-sunken'), cornerRadius: 999, padding: [2, 8, 2, 8] });

// ---------- Example games (the same as the screenshots) ----------

const mid = midGame();
const bonus = bonusGame();
const finish = beforeFirstFinish();
// As the app records a move: the locked turns after it pass too.
const afterFinish = passLocked(play(finish.game, finish.option.move));
const lock = beforeLock();
const afterLock = passLocked(play(lock.game, lock.option.move));
const finished = finishedGame();
const turbo = turboGame();

// ---------- Setup ----------

function setupScreen(wide) {
  const seat = ({ name, color }) =>
    row(color, [
      frame('Caixa', [icon('Check', 'on-primary')], { width: 22, height: 22, fill: v('primary'), cornerRadius: 4, layout: 'horizontal', mainAlign: 'center', crossAlign: 'center' }),
      chip(color),
      text(COLOR_LABELS[color], 16, 700, 'text', { sizingH: 'fixed', width: 96 }),
      row('Campo', [text(name, 16)], { fill: v('bg'), stroke: v('border'), strokeWeight: 1, cornerRadius: 6, padding: [11, 10, 11, 10] }),
    ], { stroke: v('border'), strokeWeight: 1, cornerRadius: 10, padding: [6, 6, 6, 10], gap: 10, fill: v('surface') });

  const starter = (p, selected) =>
    row(p.name, [chip(p.color), text(p.name, 16, 600)], { sizingH: 'hug', gap: 8, padding: [10, 14, 10, 10], cornerRadius: 10, stroke: v(selected ? 'selected-bg' : 'border'), strokeWeight: 2, fill: v(selected ? 'surface-alt' : 'surface') });

  const heights = measured[wide ? 'tablet' : 'phone'] ?? [];
  const rowHeight = (index) => {
    const pair = heights.slice(index - (index % 2), index - (index % 2) + 2);
    return pair.length > 0 ? { minHeight: Math.max(...pair) } : {};
  };
  // `action`: the custom card's "Ajustar regras", pushed to the bottom as by
  // margin-top: auto.
  const preset = (index, title, summary, selected, label, action) =>
    column(title, [
      ...(label ? [badge(label, true)] : []),
      text(title, 16, 800, 'text', { sizingH: 'fill' }),
      text(summary, 12, 400, 'text-muted', { sizingH: 'fill', lineHeight: '140%' }),
      ...(action
        ? [
            frame('Espaço', [], { sizingH: 'fill', sizingV: 'fill', fill: null }),
            row('Ajustar', [icon('Sliders'), text(action, 14, 700)], { sizingH: 'hug', gap: 6, padding: [4, 0, 0, 0] }),
          ]
        : []),
    ], { fill: v(selected ? 'surface-alt' : 'surface'), stroke: v(selected ? 'selected-bg' : 'border'), strokeWeight: 2, cornerRadius: 10, padding: [10, 12, 10, 12], gap: 4, sizingH: 'fill', sizingV: 'hug', ...rowHeight(index) });

  const content = card('Nova partida', [
    text('Nova partida', 24, 800),
    eyebrow('Jogadores: cada um no canto da sua cor'),
    column('Lugares', PLAYERS.map(seat), { gap: 6 }),
    eyebrow('Quem começa'),
    frame('Quem começa', PLAYERS.map((p, i) => starter(p, i === 0)), { layout: 'horizontal', wrap: true, gap: 8, crossGap: 8, sizingH: 'fill', sizingV: 'hug' }),
    text('Para decidir quem começa, cada um joga o dado: começa quem tirar o maior número, e quem empatar joga de novo. Depois, a vez segue no sentido horário: vermelho, verde, amarelo, azul.', 14, 400, 'text-muted', { sizingH: 'fill' }),
    eyebrow('Regras'),
    frame('Presets', [
      ...PRESETS.map((p, i) => preset(i, p.name, rulesSummary(p.rules), i === 0, p.badge)),
      preset(PRESETS.length, 'Personalizado', 'Mude o que quiser, a partir das regras atuais', false, undefined, 'Ajustar regras'),
    ], { layout: 'grid', gridColumns: 2, columnTracks: ['1fr', '1fr'], gap: 8, crossGap: 8, sizingH: 'fill', sizingV: 'hug' }),
    row('Mover sozinho', [
      frame('Caixa', [], { width: 22, height: 22, fill: v('surface'), stroke: v('text-muted'), strokeWeight: 1.5, cornerRadius: 3 }),
      column('Texto', [
        text('Mover sozinho quando só há um movimento', 16, 700, 'text', { sizingH: 'fill' }),
        text('Desligado, o app sempre espera o toque no peão, para todos verem o que aconteceu.', 14, 400, 'text-muted', { sizingH: 'fill', lineHeight: '140%' }),
      ], { gap: 2 }),
    ], { crossAlign: 'min', gap: 12, padding: [12, 14, 12, 14], cornerRadius: 10, fill: v('surface-alt') }),
    button('Começar partida', { big: true }),
    text('Jogue com dados de verdade: o app é o tabuleiro e o juiz das regras. A partida fica salva só neste navegador, neste aparelho.', 13, 400, 'text-muted', { sizingH: 'fill', lineHeight: '145%' }),
  ]);
  return screen(wide ? 'Configuração · tablet' : 'Configuração', {
    wide,
    body: [wide ? { ...content, props: { ...content.props, sizingH: 'fixed', width: 720 } } : content],
    bodyProps: wide ? { mainAlign: 'center' } : {},
  });
}

/** The rules editor: one single choice per group of the manual. */
function rulesEditor() {
  const rules = PRESETS[0].rules;
  const group = (g) =>
    column(g.title, [
      row('Título', [text(g.number, 15, 600, 'text-muted'), text(g.title, 15, 800)], { gap: 6 }),
      ...(g.intro ? [text(g.intro, 13, 400, 'text-muted', { sizingH: 'fill' })] : []),
      ...g.choices.map((choice) => {
        const selected = rules[g.key] === choice.value;
        return row(choice.label, [
          frame('Rádio', selected ? [{ type: 'ellipse', name: 'marca', x: 5, y: 5, width: 10, height: 10, props: { fill: v('text') } }] : [], { width: 20, height: 20, cornerRadius: 999, stroke: v(selected ? 'text' : 'border-strong'), strokeWeight: 2, fill: v('surface') }),
          column('Texto', [
            row('Rótulo', [text(choice.label, 14, 700), ...(choice.badge ? [badge(choice.badge)] : [])], { gap: 6 }),
            text(choice.detail, 12, 400, 'text-muted', { sizingH: 'fill', lineHeight: '140%' }),
          ], { gap: 2 }),
        ], { gap: 10, crossAlign: 'min', padding: [8, 10, 8, 10], cornerRadius: 6, fill: selected ? v('surface-alt') : null });
      }),
    ], { gap: 4, padding: 12, cornerRadius: 10, stroke: v('border'), strokeWeight: 1 });
  return dialogOver(setupScreen(false), 'Ajustar regras', [
    text(`Regras: ${rulesName(rules)}. Mudar qualquer opção de um preset vira “Personalizado”.`, 14, 400, 'text-muted', { sizingH: 'fill' }),
    ...RULE_GROUPS.filter((g) => g.when?.(rules) ?? true).map(group),
    row('Botões', [frame('', [], { sizingH: 'fill', height: 1 }), hug(button('Cancelar', { kind: 'ghost' })), hug(button('Usar estas regras'))], { gap: 8 }),
  ], { name: 'Ajustar regras', tall: true });
}

const hug = (node) => ({ ...node, props: { ...node.props, sizingH: 'hug' } });

/**
 * A dialog over a dimmed screen, as the native <dialog> shows it. A `tall`
 * dialog scrolls in the app; here it is drawn whole, over the backdrop
 * color, so no content is hidden.
 */
function dialogOver(background, title, body, { name = title, wide = false, tall = false, actions = null } = {}) {
  const size = wide ? TABLET : PHONE;
  const width = wide ? 760 : 350;
  const dialog = column('Diálogo', [
    row('Título', [text(title, 18, 800, 'text', { sizingH: 'fill' }), icon('Close', 'text-muted')], { padding: [16, 16, 14, 20], ...BOTTOM_LINE }),
    column('Corpo', body, { gap: 12, padding: [16, 20, 20, 20] }),
    ...(actions ? [row('Ações', [frame('', [], { sizingH: 'fill', height: 1 }), ...actions.map(hug)], { gap: 8, padding: [0, 20, 20, 20] })] : []),
  ], { fill: v('surface'), cornerRadius: 16, clip: true, gap: 0, sizingH: 'fixed', width });
  if (tall) {
    return {
      type: 'frame',
      name,
      ...size,
      props: { fill: '#3b414c', layout: 'vertical', crossAlign: 'center', padding: [24, 20, 24, 20], sizingV: 'hug', minHeight: size.height },
      children: [dialog],
    };
  }
  return {
    type: 'frame',
    name,
    ...size,
    props: { fill: v('bg'), clip: true },
    children: [
      { ...background, name: `${background.name} (fundo)`, x: 0, y: 0 },
      { type: 'rectangle', name: 'Fundo escurecido', x: 0, y: 0, ...size, props: { fill: '#0f1522', opacity: 0.55 } },
      { ...dialog, x: (size.width - width) / 2, y: wide ? 220 : 280 },
    ],
  };
}

// ---------- Game ----------

function turnBar(game, label = 'Vez de') {
  const state = getState(game);
  const player = game.config.players[state.currentPlayer];
  return row('Vez', [
    chip(player.color, 26),
    column('Quem', [text(label, 13, 600, 'turn-text'), text(player.name, 24, 800)], { gap: 0 }),
    text(reminder(game.config.rules), 12, 600, 'turn-text', { textAlign: 'right', sizingH: 'fixed', width: 150 }),
  ], { fill: v('turn-bg'), stroke: PIECE[player.color].main, strokeWeight: 0, strokeLeftWeight: 6, strokeTopWeight: 0, strokeRightWeight: 0, strokeBottomWeight: 0, cornerRadius: 10, padding: [8, 12, 8, 12], gap: 12 });
}

function diePad(selected, columns) {
  const size = columns === 3 ? 44 : 36;
  const items = [1, 2, 3, 4, 5, 6].map((n) =>
    column(`${n}`, [dieFace(n, size), text(String(n), 13, 700, n === selected ? 'on-selected' : 'text')], {
      fill: v(n === selected ? 'selected-bg' : 'surface-alt'),
      stroke: v(n === selected ? 'selected-bg' : 'border'),
      strokeWeight: 1,
      cornerRadius: 10,
      crossAlign: 'center',
      gap: 4,
      padding: [8, 2, 6, 2],
    }),
  );
  return frame('Dado', items, { layout: 'grid', gridColumns: columns, columnTracks: Array(columns).fill('1fr'), gap: 6, crossGap: 6, sizingH: 'fill', sizingV: 'hug' });
}

function optionList(game, options, steps) {
  return column('Movimentos', options.map((option) => {
    const capture = option.captures.length > 0;
    return row(`Peão ${option.piece + 1}`, [text(describeOption(game.config, option, steps), 15, 600, capture ? 'danger' : 'text', { sizingH: 'fill' })], {
      stroke: v(capture ? 'danger' : 'border-strong'), strokeWeight: 2, dashes: [5, 3], cornerRadius: 10, padding: [11, 12, 11, 12], fill: v('surface'),
    });
  }), { gap: 6 });
}

function turnCard(game, { roll = null, columns = 6 } = {}) {
  const state = getState(game);
  const isBonus = state.phase === 'bonus';
  const options = isBonus ? bonusMoves(game) : roll === null ? [] : legalMoves(game, roll);
  const prompt = isBonus ? `Avanço bônus: escolha um peão para andar +${state.bonus}` : roll === null ? 'Quanto saiu no dado?' : `Saiu ${roll}: toque num peão destacado`;
  return card('Jogada', [
    turnBar(game),
    text(prompt, 15, 700, 'text-muted', { sizingH: 'fill' }),
    ...(isBonus ? [] : [diePad(roll, columns)]),
    ...(options.length > 0 ? [optionList(game, options, isBonus ? state.bonus : roll)] : []),
    hug(button('Desfazer', { kind: 'ghost', iconName: 'Undo' })),
  ], { gap: 10, padding: 16 });
}

function standings(game) {
  const state = getState(game);
  return card('Peões no centro', [
    eyebrow('Peões no centro'),
    ...game.config.players.map((p, i) => {
      const home = state.pieces[i].filter((x) => x === CENTER).length;
      const place = state.finishOrder.indexOf(i);
      return row(p.name, [
        chip(p.color),
        text(p.name, 16, i === state.currentPlayer ? 800 : 400, 'text', { sizingH: 'fill' }),
        ...(place >= 0 ? [badge(`${place + 1}º`, true)] : []),
        row('Peões', [0, 1, 2, 3].map((k) => ({ type: 'ellipse', name: 'p', width: 12, height: 12, props: k < home ? { fill: PIECE[p.color].main } : { fill: null, stroke: PIECE[p.color].main, strokeWeight: 2 } })), { sizingH: 'hug', gap: 4 }),
      ], { gap: 10, padding: [6, 8, 6, 8], cornerRadius: 6, fill: i === state.currentPlayer ? v('turn-bg') : null });
    }),
  ], { gap: 4, padding: 16 });
}

function moveLog(game) {
  const { history } = getState(game);
  return card('Últimas jogadas', [
    eyebrow('Últimas jogadas'),
    ...history.slice(-6).reverse().map((event, i) => text(describeEvent(game.config, event), 14, i === 0 ? 600 : 400, i === 0 ? 'text' : 'text-muted', { sizingH: 'fill' })),
  ], { gap: 4, padding: 16 });
}

function gamePhone(name, game, roll = null) {
  return screen(name, { actions: HEADER_GAME, body: [board(366, game, boardOptions(game, roll)), turnCard(game, { roll }), standings(game), moveLog(game)] });
}

function gameTablet(name, game, roll = null) {
  return screen(name, {
    wide: true,
    actions: HEADER_GAME,
    body: [board(716, game, boardOptions(game, roll)), column('Painel', [turnCard(game, { roll, columns: 3 }), standings(game), moveLog(game)], { gap: 12 })],
  });
}

function boardOptions(game, roll) {
  const state = getState(game);
  if (state.phase === 'bonus') return { options: bonusMoves(game), player: state.currentPlayer };
  return roll === null ? {} : { options: legalMoves(game, roll), player: state.currentPlayer };
}

function finishDialog() {
  const state = getState(afterFinish);
  const winner = afterFinish.config.players[state.finishOrder[0]].name;
  return dialogOver(gameTablet('Partida · tablet', afterFinish), `${winner} terminou em 1º!`, [
    text('Temos um vencedor! Os outros continuam jogando para definir as próximas posições. Quem terminou não joga mais.', 16, 400, 'text', { sizingH: 'fill', lineHeight: '145%' }),
  ], { name: 'Vitória', wide: true, actions: [button('Continuar a partida')] });
}

/** The toast (ToastRegion.tsx): centered at the bottom of the window. */
function toastOver(screenFrame, message) {
  const height = 46;
  const toast = row('Aviso', [text(message, 15, 600, 'on-brand')], { sizingH: 'hug', fill: v('brand'), cornerRadius: 10, padding: [12, 18, 12, 18] });
  const strip = {
    type: 'frame',
    name: 'Avisos',
    x: 0,
    y: screenFrame.height - 16 - height,
    width: screenFrame.width,
    height,
    props: { fill: null, absolute: true, layout: 'horizontal', mainAlign: 'center', crossAlign: 'center' },
    children: [toast],
  };
  return { ...screenFrame, children: [...screenFrame.children, strip] };
}

/** A move that locks the next player behind a tower: their turn passes at once. */
function lockedToast() {
  const events = getState(afterLock).history.slice(getState(lock.game).history.length);
  const message = events.map((event) => eventToast(afterLock.config, event, null)).filter((line) => line !== null).join(' · ');
  return { ...toastOver(gameTablet('Partida · tablet', afterLock), message), name: 'Partida · vez passada' };
}

// ---------- Result ----------

const HIGHLIGHT_LABELS = { captures: 'Mais capturas', sixes: 'Mais 6 tirados', lost: 'Mais peões comidos' };

function resultColumn(game, wide = false) {
  const { config } = game;
  const state = getState(game);
  const entries = ranking(game);
  const name = (p) => config.players[p].name;
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  return column('Resultado', [
    eyebrow(`Fim de jogo · ${rulesName(config.rules)} · ${plural(state.history.length, 'jogada', 'jogadas')}`),
    text(`${name(entries[0].player)} venceu!`, 32, 800),
    column('Classificação', entries.map((e) => {
      const winner = e.position === 1;
      const detail = e.finished
        ? config.rules.piecesToWin === 4 ? 'Levou os 4 peões ao centro' : `Levou ${plural(config.rules.piecesToWin, 'peão', 'peões')} ao centro`
        : `${plural(e.piecesHome, 'peão', 'peões')} no centro · ${plural(e.distance, 'casa andada', 'casas andadas')}`;
      return row(name(e.player), [
        text(`${e.position}º`, 19, 800, winner ? 'turn-text' : 'text-muted', { sizingH: 'fixed', width: 32 }),
        chip(config.players[e.player].color, 26),
        column('Texto', [text(name(e.player), 18, 700), text(detail, 13, 400, 'text-muted')], { gap: 1 }),
      ], { fill: v(winner ? 'turn-bg' : 'surface'), stroke: v(winner ? 'turn-border' : 'border'), strokeWeight: winner ? 2 : 1, cornerRadius: 10, padding: [12, 14, 12, 14], gap: 12 });
    }), { gap: 8 }),
    card('Destaques', [
      eyebrow('Destaques'),
      // As .highlights__list (auto-fit, at least 140px): two columns on a
      // phone, three beside the board.
      frame('Linha', highlights(game).map((h) =>
        column(h.kind, [text(HIGHLIGHT_LABELS[h.kind], 12, 600, 'text-muted', { sizingH: 'fill' }), row('v', [text(h.players.map(name).join(' e '), 18, 800), text(String(h.count), 18, 400, 'text-muted')], { gap: 6, sizingH: 'hug' })], { gap: 2 }),
      ), { layout: 'grid', gridColumns: wide ? 3 : 2, columnTracks: Array(wide ? 3 : 2).fill('1fr'), gap: 10, crossGap: 10, sizingH: 'fill', sizingV: 'hug' }),
    ], { gap: 8 }),
    button('Revanche (mesmos jogadores)', { big: true }),
    button('Compartilhar resultado', { kind: 'ghost', iconName: 'Share' }),
    button('Nova configuração', { kind: 'ghost' }),
    hug(row('Desfazer', [icon('Undo', 'text-muted'), text('Desfazer a última jogada', 15, 400, 'text-muted', { textDecoration: 'underline' })], { gap: 6, padding: 8 })),
  ], { gap: 12 });
}

function resultScreen(name, game, wide = false) {
  return screen(name, {
    wide,
    body: wide ? [resultColumn(game, true), board(420, game)] : [resultColumn(game), board(366, game)],
    bodyProps: wide ? { gap: 24, padding: [16, 40, 16, 40] } : {},
  });
}

// ---------- Rules dialog ----------

function rulesDialog(wide) {
  const game = mid.game;
  const rules = game.config.rules;
  const bullet = (line) => row('Item', [text('•', 15), text(line, 15, 400, 'text', { sizingH: 'fill', lineHeight: '145%' })], { gap: 8, crossAlign: 'min' });
  const background = wide ? gameTablet('Partida · tablet', game) : setupScreen(false);
  return dialogOver(background, 'Regras', [
    text('Como se joga', 17, 800),
    bullet('Cada jogador tem 4 peões da sua cor, que começam na base.'),
    bullet('Para decidir quem começa, cada um joga o dado: começa quem tirar o maior número, e quem empatar joga de novo. Depois, a vez segue no sentido horário.'),
    bullet('Na sua vez, role o dado de verdade e toque no número que saiu. O app mostra os peões que podem andar e onde cada um vai parar. O número move um peão só, inteiro: não se divide entre peões.'),
    bullet('Os peões dão uma volta no tabuleiro, no sentido horário, entram na reta final da sua cor e chegam ao centro.'),
    bullet('Parar na casa de um peão rival o manda de volta para a base (não para a casa de saída), qualquer que seja o bônus da captura. Tirou 6? Joga de novo.'),
    text(`${wide ? 'Nesta partida' : 'Regras escolhidas'}: ${rulesName(rules)}`, 17, 800),
    ...RULE_GROUPS.filter((g) => g.when?.(rules) ?? true).map((g) => {
      const choice = chosen(rules, g);
      return column(g.title, [
        text(`${g.number} ${g.title}`.toUpperCase(), 11, 700, 'text-muted', { letterSpacing: '4%' }),
        text(`${choice.label}: ${choice.detail}`, 14, 400, 'text', { sizingH: 'fill' }),
      ], { gap: 2, padding: [0, 0, 8, 0], ...BOTTOM_LINE });
    }),
    text('No app', 17, 800),
    bullet('Um anel escuro marca os peões que podem andar; o destino aparece tracejado, em vermelho quando come.'),
    bullet('Tocou no número errado? Toque no certo antes de escolher o peão.'),
    bullet('Quem não pode mover com nenhum número (todos os peões presos atrás de uma torre, por exemplo) tem a vez passada sozinha, sem jogar o dado, até poder andar de novo.'),
    bullet('Desfazer volta quantas jogadas for preciso. A partida fica salva neste aparelho.'),
  ], { name: wide ? 'Regras · tablet' : 'Regras', wide, tall: true });
}

// ---------- Saved games and confirmations ----------

function savedGameScreen(kind) {
  const state = getState(mid.game);
  const body =
    kind === 'resume'
      ? [
          text('Partida em andamento', 24, 800),
          frame('Jogadores', PLAYERS.map((p) => row(p.name, [chip(p.color), text(p.name, 16, 700)], { sizingH: 'hug', gap: 6 })), { layout: 'horizontal', wrap: true, gap: 16, crossGap: 6, sizingH: 'fill', sizingV: 'hug' }),
          text(`${rulesName(mid.game.config.rules)} · ${state.history.length} jogadas · salva em 04/12/2026, 18:30`, 16, 400, 'text-muted', { sizingH: 'fill' }),
          button('Continuar partida', { big: true }),
          button('Descartar e começar nova', { kind: 'ghost', iconName: 'Trash' }),
        ]
      : [
          text('Não deu para recuperar a partida salva', 24, 800, 'text', { sizingH: 'fill' }),
          text('Os dados salvos estão incompletos.', 16),
          button('Descartar dados salvos', { kind: 'danger', iconName: 'Trash', big: true }),
        ];
  return screen(kind === 'resume' ? 'Partida salva' : 'Partida salva inválida', { body: [card('Cartão', body)] });
}

function discardDialog() {
  return dialogOver(gamePhone('Partida', mid.game), 'Descartar esta partida?', [
    text('A partida será apagada deste aparelho e não poderá ser recuperada.', 16, 400, 'text', { sizingH: 'fill', lineHeight: '145%' }),
  ], { name: 'Descartar partida', actions: [button('Cancelar', { kind: 'ghost' }), button('Descartar', { kind: 'danger' })] });
}

// ---------- Link preview (Open Graph, 1200×630) ----------

function sharePreview() {
  // Fixed colors: the image is the same whatever theme the viewer uses.
  const pill = (label) =>
    row(label, [text(label, 20, 600, '#ffffff')], { sizingH: 'hug', fill: '#2a3850', cornerRadius: 999, padding: [10, 18, 10, 18] });
  const face = (n) => {
    const node = dieFace(n, 64);
    return { ...node, props: { ...node.props, fill: '#ffffff', stroke: '#ffffff' } };
  };
  return {
    type: 'frame',
    name: 'og.png',
    width: 1200,
    height: 630,
    props: { fill: '#1b2433', layout: 'horizontal', crossAlign: 'center', gap: 56, padding: [48, 64, 48, 64], clip: true },
    children: [
      board(534, mid.game, boardOptions(mid.game, mid.roll)),
      column('Textos', [
        row('Marca', [logo(72), text('Ludo Mesa', 68, 800, '#ffffff')], { gap: 20 }),
        text('O tabuleiro na tela, o dado na mão.', 28, 500, '#ffffff', { opacity: 0.85, sizingH: 'fill' }),
        row('Dados', [1, 3, 6].map(face), { gap: 14, sizingH: 'hug' }),
        frame('Selos', [pill('Regras da casa'), pill('Funciona offline'), pill('Sem cadastro')], { layout: 'horizontal', wrap: true, gap: 10, crossGap: 10, sizingH: 'fill', sizingV: 'hug' }),
      ], { gap: 26 }),
    ],
  };
}

// ---------- Token swatches ----------

function tokenSheet(mode) {
  const swatch = (token) =>
    row(token, [
      frame('cor', [], { width: 40, height: 40, fill: v(token), cornerRadius: 8, stroke: v('border'), strokeWeight: 1 }),
      column('nome', [text(`--color-${token}`, 14, 700), text(mode === 'Claro' ? light[token] : dark[token], 12, 400, 'text-muted')], { gap: 2 }),
    ], { gap: 12, width: 300, sizingH: 'fixed' });
  const boardSwatch = (name) =>
    row(name, [
      frame('cor', [], { width: 40, height: 40, fill: fixed(name), cornerRadius: 8, stroke: v('border'), strokeWeight: 1 }),
      column('nome', [text(`--color-${name}`, 14, 700), text(fixed(name), 12, 400, 'text-muted')], { gap: 2 }),
    ], { gap: 12, width: 300, sizingH: 'fixed' });
  const boardNames = Object.keys(light).filter((name) => !(name in dark));
  return {
    type: 'frame',
    name: `Tokens · ${mode}`,
    width: 680,
    height: 100,
    props: { fill: v('bg'), layout: 'vertical', sizingV: 'hug', padding: 32, gap: 20 },
    children: [
      text(`Tokens de cor · tema ${mode.toLowerCase()}`, 24, 800),
      text('Variáveis da coleção "Tema", geradas de src/styles/theme.css.', 14, 400, 'text-muted'),
      frame('Amostras', TOKENS.map(swatch), { layout: 'horizontal', wrap: true, gap: 12, crossGap: 14, sizingH: 'fill', sizingV: 'hug' }),
      text('Tabuleiro (iguais nos dois temas)', 18, 800),
      frame('Tabuleiro', boardNames.map(boardSwatch), { layout: 'horizontal', wrap: true, gap: 12, crossGap: 14, sizingH: 'fill', sizingV: 'hug' }),
    ],
  };
}

// ---------- Pages ----------

cmd('variable.createCollection', { name: 'Tema', modes: ['Claro', 'Escuro'] });
for (const token of TOKENS) {
  cmd('variable.create', { collection: 'Tema', name: token, type: 'color', values: { Claro: light[token], Escuro: dark[token] } });
}

const pages = [
  ['Tokens', [[tokenSheet('Claro'), 'Claro'], [tokenSheet('Escuro'), 'Escuro']]],
  ['Configuração', [[setupScreen(false), 'Claro'], [setupScreen(false), 'Escuro'], [setupScreen(true), 'Claro'], [rulesEditor(), 'Claro']]],
  ['Partida', [
    [gameTablet('Partida · tablet', mid.game, mid.roll), 'Claro'],
    [gameTablet('Partida · tablet', mid.game, mid.roll), 'Escuro'],
    [gamePhone('Partida · informar o dado', mid.game), 'Claro'],
    [gamePhone('Partida · escolher o peão', mid.game, mid.roll), 'Claro'],
    [gamePhone('Partida · escolher o peão', mid.game, mid.roll), 'Escuro'],
    [gamePhone('Partida · avanço bônus', bonus), 'Claro'],
    [finishDialog(), 'Claro'],
    [lockedToast(), 'Claro'],
  ]],
  ['Resultado', [
    [resultScreen('Resultado · tablet', finished, true), 'Claro'],
    [resultScreen('Resultado', finished), 'Claro'],
    [resultScreen('Resultado', finished), 'Escuro'],
    [resultScreen('Resultado · Turbo', turbo), 'Claro'],
  ]],
  ['Regras', [[rulesDialog(false), 'Claro'], [rulesDialog(true), 'Escuro']]],
  ['Partida salva', [
    [savedGameScreen('resume'), 'Claro'],
    [savedGameScreen('invalid'), 'Claro'],
    [discardDialog(), 'Claro'],
    [discardDialog(), 'Escuro'],
  ]],
  ['Compartilhamento', [[sharePreview(), 'Claro']]],
];

pages.forEach(([pageName, frames], index) => {
  if (index === 0) cmd('page.rename', { name: pageName });
  else cmd('page.add', { name: pageName });
  let x = 0;
  for (const [node, mode] of frames) {
    const name = mode === 'Escuro' && pageName !== 'Tokens' ? `${node.name} · escuro` : node.name;
    cmd('node.create', { ...node, name, x, y: 0 });
    // The new frame is the selection: dark frames switch the variables' mode.
    if (mode === 'Escuro') cmd('variable.setMode', { collection: 'Tema', mode: 'Escuro' });
    if (pageName === 'Compartilhamento') cmd('file.export', { format: 'png', scale: 1, path: root('public/og.png') });
    // DESIGN_PREVIEW=dir also exports every frame, to look at the result.
    if (process.env.DESIGN_PREVIEW) {
      const file = `${pageName}-${name}`.normalize('NFD').replace(/[^\w]+/g, '-').toLowerCase();
      cmd('file.export', { format: 'png', scale: 1, path: `${process.env.DESIGN_PREVIEW}/${file}.png` });
    }
    x += node.width + 80;
  }
});

process.stdout.write(`${JSON.stringify(script)}\n`);
