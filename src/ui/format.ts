/** Wording shared by the screens. Rules come from the domain, never decided here. */

import { CENTER, presetOf, type Event, type GameConfig, type Option, type Rules } from '../domain/index.ts';

const names = new Intl.ListFormat('pt-BR', { style: 'long', type: 'conjunction' });

/** "Ana", "Ana e Bia", "Ana, Bia e Caio". */
export function nameList(list: readonly string[]): string {
  return names.format(list);
}

export function ordinal(position: number): string {
  return `${position}º`;
}

export function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}

export function formatDateTime(date: Date): string {
  if (Number.isNaN(date.getTime())) return 'data desconhecida';
  return date.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

/** "Clássico brasileiro", or "Personalizado". */
export function rulesName(rules: Rules): string {
  return presetOf(rules)?.name ?? 'Personalizado';
}

// ---------- The options of each rule group, for the editor and the rules dialog ----------

export interface RuleChoice {
  readonly value: Rules[keyof Rules];
  readonly label: string;
  readonly detail: string;
  /** The manual's tag for the option, where it has one. */
  readonly badge?: string;
}

export interface RuleGroup {
  readonly key: keyof Rules;
  /** The section of the rules manual. */
  readonly number: string;
  readonly title: string;
  readonly intro?: string;
  readonly choices: readonly RuleChoice[];
  /** Shown only when another rule makes it matter. */
  readonly when?: (rules: Rules) => boolean;
}

export const RULE_GROUPS: readonly RuleGroup[] = [
  {
    key: 'exit',
    number: '1.1',
    title: 'Saída da base',
    intro: 'O peão que sai vai para a casa de saída da sua cor.',
    choices: [
      { value: 'six', label: 'Apenas 6', detail: 'Só o 6 tira peão da base, e dá jogada extra.', badge: 'Oficial' },
      {
        value: 'oneOrSix',
        label: '1 ou 6',
        detail: 'O 6 tira peão e dá jogada extra; o 1 também tira, mas encerra a vez.',
        badge: 'Brasil',
      },
    ],
  },
  {
    key: 'startWithOneOut',
    number: '1.1',
    title: 'Início acelerado',
    choices: [
      { value: false, label: 'Todos na base', detail: 'Os quatro peões começam na base.' },
      { value: true, label: 'Um peão já fora', detail: 'Cada jogador começa com 1 peão na casa de saída.' },
    ],
  },
  {
    key: 'threeSixes',
    number: '1.2',
    title: 'Três 6 seguidos',
    choices: [
      { value: 'void', label: 'Anula e passa a vez', detail: 'O terceiro 6 seguido não vale e a vez passa.', badge: 'Digital' },
      { value: 'unlimited', label: 'Sem limite', detail: 'Joga de novo enquanto tirar 6.' },
    ],
  },
  {
    key: 'safe',
    number: '2.1',
    title: 'Casas seguras',
    intro: 'Em casa segura, peões de cores diferentes convivem.',
    choices: [
      { value: 'starts', label: 'Só as 4 saídas', detail: 'Apenas a casa de saída de cada cor.', badge: 'Clássico' },
      { value: 'startsAndStars', label: 'Saídas e estrelas', detail: 'Também as 4 estrelas do percurso: 8 casas.' },
      { value: 'none', label: 'Nenhuma (agressivo)', detail: 'Qualquer peão fora da reta final pode ser capturado.' },
    ],
  },
  {
    key: 'capture',
    number: '2.2',
    title: 'Ao capturar',
    intro: 'Captura quem para na casa de um peão rival; passar por cima não captura. Em todas as opções, o peão capturado volta para a base.',
    choices: [
      { value: 'none', label: 'Sem bônus', detail: 'A captura não dá nada a mais; a vez segue normal.', badge: 'Tradicional' },
      { value: 'extraRoll', label: 'Jogada extra', detail: 'Quem captura joga o dado de novo.' },
      { value: 'bonus', label: 'Avanço bônus', detail: 'Quem captura anda casas a mais com qualquer peão.' },
    ],
  },
  {
    key: 'bonusSteps',
    number: '2.2',
    title: 'Tamanho do avanço bônus',
    when: (rules) => rules.capture === 'bonus',
    choices: [
      { value: 20, label: '+20 casas', detail: 'O combinado mais comum.' },
      { value: 10, label: '+10 casas', detail: 'Um bônus mais modesto.' },
    ],
  },
  {
    key: 'towers',
    number: '3.1',
    title: 'Torres',
    intro: 'Dois ou mais peões da mesma cor na mesma casa.',
    choices: [
      {
        value: 'block',
        label: 'Bloqueio total',
        detail: 'Nenhum rival passa nem para na torre. Ela não impede o dono da casa de sair da base.',
        badge: 'Oficial',
      },
      { value: 'immune', label: 'Só imunidade', detail: 'Não pode ser capturada, mas pode ser ultrapassada.' },
      { value: 'none', label: 'Sem torres', detail: 'Peões juntos não protegem nem bloqueiam.' },
    ],
  },
  {
    key: 'finish',
    number: '4.1',
    title: 'Chegada ao centro',
    choices: [
      {
        value: 'exact',
        label: 'Número exato',
        detail: 'Só entra com o número exato; senão, usa outro peão ou passa.',
        badge: 'Oficial',
      },
      { value: 'bounce', label: 'Bate-volta', detail: 'Chega ao centro e recua o que sobrou, na reta final.' },
    ],
  },
  {
    key: 'piecesToWin',
    number: '4.2',
    title: 'Vitória',
    choices: [
      { value: 4, label: 'Partida completa', detail: 'Termina quem levar os 4 peões ao centro.', badge: 'Oficial' },
      { value: 2, label: 'Partida rápida: 2 peões', detail: 'Termina quem levar 2 peões ao centro.' },
      { value: 1, label: 'Partida rápida: 1 peão', detail: 'Termina quem levar o primeiro peão ao centro.' },
    ],
  },
  {
    key: 'stopAtWinner',
    number: '4.2',
    title: 'Depois do vencedor',
    choices: [
      { value: false, label: 'Jogar até o fim', detail: 'Os outros continuam, para definir todas as posições.' },
      {
        value: true,
        label: 'Parar no vencedor',
        detail: 'Os outros são ordenados por peões no centro e casas andadas.',
      },
    ],
  },
];

/** The option chosen for a group, for the rules dialog. */
export function chosen(rules: Rules, g: RuleGroup): RuleChoice | undefined {
  return g.choices.find((choice) => choice.value === rules[g.key]);
}

/** The rules that matter most during a turn, for the turn bar. */
export function reminder(rules: Rules): string {
  const parts = ['6 joga de novo', rules.exit === 'oneOrSix' ? '1 ou 6 tira da base' : 'só o 6 tira da base'];
  if (rules.capture === 'extraRoll') parts.push('capturar dá outra jogada');
  if (rules.capture === 'bonus') parts.push(`capturar dá +${rules.bonusSteps}`);
  return parts.join(' · ');
}

/** One line per preset card. */
export function rulesSummary(rules: Rules): string {
  const parts: (string | null)[] = [
    rules.exit === 'oneOrSix' ? 'Sai com 1 ou 6' : 'Sai só com 6',
    rules.startWithOneOut ? '1 peão já fora' : null,
    { starts: 'só as saídas são seguras', startsAndStars: '8 casas seguras', none: 'nenhuma casa segura' }[rules.safe],
    { none: null, extraRoll: 'captura dá jogada extra', bonus: `captura dá +${rules.bonusSteps}` }[rules.capture],
    { block: 'torres bloqueiam', immune: 'torres não bloqueiam', none: 'sem torres' }[rules.towers],
    rules.finish === 'exact' ? 'número exato' : 'bate-volta',
    rules.piecesToWin === 4 ? null : `vence com ${plural(rules.piecesToWin, 'peão', 'peões')}`,
  ];
  return parts.filter((part) => part !== null).join(' · ');
}

// ---------- Moves ----------

export const pieceLabel = (piece: number) => `peão ${piece + 1}`;

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function playerName(config: GameConfig, player: number): string {
  return config.players[player]?.name ?? '';
}

function capturesText(config: GameConfig, captures: Option['captures']): string {
  if (captures.length === 0) return '';
  const victims = [...new Set(captures.map((c) => playerName(config, c.player)))];
  const what = captures.length === 1 ? 'o peão' : `${captures.length} peões`;
  return `come ${what} de ${nameList(victims)}`;
}

/** What a move option does, for the list under the board: "Peão 2: anda 4, come o peão de Caio". */
export function describeOption(config: GameConfig, option: Option, steps: number): string {
  const piece = capitalize(pieceLabel(option.piece));
  let head: string;
  if (option.from === null) head = `Tirar o ${pieceLabel(option.piece)} da base`;
  else if (option.to === CENTER) head = `${piece}: chega ao centro`;
  else if (option.from + steps > CENTER) head = `${piece}: vai ao centro e volta ${option.from + steps - CENTER}`;
  else head = `${piece}: anda ${steps}`;
  const captured = capturesText(config, option.captures);
  return captured === '' ? head : `${head}, ${captured}`;
}

/** One line of the move log: "Ana: 4 · peão 2 anda 4 · come o peão de Caio". */
export function describeEvent(config: GameConfig, event: Event): string {
  const who = playerName(config, event.player);
  if (event.move.kind === 'locked') return `${who}: nenhum número serve · passa a vez`;
  const parts: string[] = [event.roll === null ? `${who}: bônus +${event.steps}` : `${who}: ${event.roll}`];
  if (event.voided) parts.push('terceiro 6 seguido, não vale');
  else if (event.piece === null) parts.push('nenhum peão pode andar');
  else if (event.from === null) parts.push(`tira o ${pieceLabel(event.piece)}`);
  else if (event.to === CENTER) parts.push(`${pieceLabel(event.piece)} chega ao centro`);
  else parts.push(`${pieceLabel(event.piece)} anda ${event.steps}`);
  const captured = capturesText(config, event.captures);
  if (captured !== '') parts.push(captured);
  const bonusWon = event.captures.length > 0 && config.rules.capture === 'bonus';
  if (event.bonusLost) parts.push('bônus perdido');
  else if (bonusWon) parts.push(`ganha +${config.rules.bonusSteps}`);
  if (event.finished) parts.push('terminou!');
  else if (bonusWon) return parts.join(' · ');
  else if (event.again && event.roll !== null && !event.voided) parts.push('joga de novo');
  return parts.join(' · ');
}

/** The toast after a move: only what changes the board beyond the move itself. */
export function eventToast(config: GameConfig, event: Event, place: number | null): string | null {
  const who = playerName(config, event.player);
  if (event.move.kind === 'locked') return `${who} não pode mover com nenhum número: passa a vez`;
  if (event.voided) return `Terceiro 6 seguido de ${who}: não vale, a vez passa`;
  if (event.piece === null) return `${who} tirou ${event.roll ?? ''}: nenhum peão pode andar`;
  const lines: string[] = [];
  if (event.captures.length > 0) {
    lines.push(`${who} ${capturesText(config, event.captures)}: volta para a base`);
  }
  if (event.bonusLost) lines.push(`Nenhum peão pode usar o bônus de +${config.rules.bonusSteps}`);
  if (event.finished && place !== null) lines.push(`${who} terminou em ${ordinal(place)} lugar!`);
  else if (event.to === CENTER) lines.push(`${who} levou um peão ao centro`);
  return lines.length === 0 ? null : lines.join(' · ');
}
