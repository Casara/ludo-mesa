/**
 * The configurable rules, one field per group of options in the rules
 * manual (docs/regras_e_variacoes_ludo.pdf), and the three presets.
 */

/** 1.1 Which roll takes a piece out of the base. */
export type ExitRule = 'six' | 'oneOrSix';
/** 1.2 The third 6 in a row: void (the turn passes) or no limit. */
export type ThreeSixesRule = 'void' | 'unlimited';
/** 2.1 Safe squares: the 4 start squares, plus the 4 stars, or none. */
export type SafeRule = 'starts' | 'startsAndStars' | 'none';
/** 2.2 What a capture gives: nothing, another roll, or a bonus advance. */
export type CaptureRule = 'none' | 'extraRoll' | 'bonus';
/** 3.1 Two or more pieces of one color on a square. */
export type TowerRule = 'block' | 'immune' | 'none';
/** 4.1 Reaching the center: the exact count, or bounce back the rest. */
export type FinishRule = 'exact' | 'bounce';

export interface Rules {
  readonly exit: ExitRule;
  /** 1.1 "Início acelerado": every player starts with one piece on the start square. */
  readonly startWithOneOut: boolean;
  readonly threeSixes: ThreeSixesRule;
  readonly safe: SafeRule;
  readonly capture: CaptureRule;
  /** Squares of the bonus advance, when capture is 'bonus'. */
  readonly bonusSteps: 10 | 20;
  readonly towers: TowerRule;
  readonly finish: FinishRule;
  /** 4.2 Pieces in the center to finish: 4 (full game), or 1 or 2 (quick game). */
  readonly piecesToWin: 1 | 2 | 4;
  /** End the game at the first player to finish, instead of playing on for every place. */
  readonly stopAtWinner: boolean;
}

export type PresetId = 'classico' | 'dinamico' | 'turbo';

export interface Preset {
  readonly id: PresetId;
  readonly name: string;
  readonly badge: string;
  readonly description: string;
  readonly rules: Rules;
}

/** Clássico brasileiro: the default. */
const CLASSICO: Rules = {
  exit: 'oneOrSix',
  startWithOneOut: false,
  threeSixes: 'unlimited',
  safe: 'starts',
  capture: 'none',
  bonusSteps: 20,
  towers: 'block',
  finish: 'exact',
  piecesToWin: 4,
  stopAtWinner: false,
};

/**
 * The manual's three presets. Where the manual is silent, the choice is
 * ours and recorded in docs/regras.md. The manual's second preset is named
 * after a commercial app; here it is "Dinâmico".
 */
export const PRESETS: readonly Preset[] = [
  {
    id: 'classico',
    name: 'Clássico brasileiro',
    badge: 'Popular no Brasil',
    description: 'Sai com 1 ou 6, torres bloqueiam, número exato para entrar.',
    rules: CLASSICO,
  },
  {
    id: 'dinamico',
    name: 'Dinâmico',
    badge: 'Equilibrado',
    description: 'Sai só com 6, estrelas protegem, capturar dá outra jogada.',
    rules: {
      exit: 'six',
      startWithOneOut: false,
      threeSixes: 'void',
      safe: 'startsAndStars',
      capture: 'extraRoll',
      bonusSteps: 20,
      towers: 'immune',
      finish: 'exact',
      piecesToWin: 4,
      stopAtWinner: false,
    },
  },
  {
    id: 'turbo',
    name: 'Turbo',
    badge: '10–15 min',
    description: 'Um peão já fora, bate-volta no centro, vence com 2 peões.',
    rules: {
      exit: 'oneOrSix',
      startWithOneOut: true,
      threeSixes: 'void',
      safe: 'starts',
      capture: 'none',
      bonusSteps: 20,
      towers: 'immune',
      finish: 'bounce',
      piecesToWin: 2,
      stopAtWinner: true,
    },
  },
];

export const DEFAULT_RULES: Rules = CLASSICO;

const RULE_KEYS: readonly (keyof Rules)[] = [
  'exit',
  'startWithOneOut',
  'threeSixes',
  'safe',
  'capture',
  'bonusSteps',
  'towers',
  'finish',
  'piecesToWin',
  'stopAtWinner',
];

export function sameRules(a: Rules, b: Rules): boolean {
  return RULE_KEYS.every((key) => a[key] === b[key]);
}

/** The preset these rules are, or null when they were customized. */
export function presetOf(rules: Rules): Preset | null {
  return PRESETS.find((preset) => sameRules(preset.rules, rules)) ?? null;
}

/** Whether a roll takes a piece out of the base. */
export function exitsBase(rules: Rules, roll: number): boolean {
  return roll === 6 || (rules.exit === 'oneOrSix' && roll === 1);
}

/** Checks a value read from storage is a complete Rules object. */
export function parseRules(value: unknown): Rules | null {
  if (typeof value !== 'object' || value === null) return null;
  const r = value as Record<string, unknown>;
  const oneOf = <T>(v: unknown, options: readonly T[]): v is T => options.includes(v as T);
  if (
    !oneOf(r.exit, ['six', 'oneOrSix'] as const) ||
    typeof r.startWithOneOut !== 'boolean' ||
    !oneOf(r.threeSixes, ['void', 'unlimited'] as const) ||
    !oneOf(r.safe, ['starts', 'startsAndStars', 'none'] as const) ||
    !oneOf(r.capture, ['none', 'extraRoll', 'bonus'] as const) ||
    !oneOf(r.bonusSteps, [10, 20] as const) ||
    !oneOf(r.towers, ['block', 'immune', 'none'] as const) ||
    !oneOf(r.finish, ['exact', 'bounce'] as const) ||
    !oneOf(r.piecesToWin, [1, 2, 4] as const) ||
    typeof r.stopAtWinner !== 'boolean'
  ) {
    return null;
  }
  return {
    exit: r.exit,
    startWithOneOut: r.startWithOneOut,
    threeSixes: r.threeSixes,
    safe: r.safe,
    capture: r.capture,
    bonusSteps: r.bonusSteps,
    towers: r.towers,
    finish: r.finish,
    piecesToWin: r.piecesToWin,
    stopAtWinner: r.stopAtWinner,
  };
}
