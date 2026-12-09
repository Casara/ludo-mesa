import type { Rules } from '../../domain/index.ts';
import { RULE_GROUPS, chosen, rulesName } from '../format.ts';
import { Dialog } from './Dialog.tsx';

interface RulesDialogProps {
  open: boolean;
  /** The rules of the game in progress, or the ones chosen on the setup screen. */
  rules: Rules;
  inGame: boolean;
  onClose: () => void;
}

/** How to play, and the options in force, for checking during a game. */
export function RulesDialog({ open, rules, inGame, onClose }: RulesDialogProps) {
  return (
    <Dialog open={open} title="Regras" onClose={onClose} wide>
      <div className="rules">
        <section>
          <h3>Como se joga</h3>
          <ul>
            <li>Cada jogador tem 4 peões da sua cor, que começam na base.</li>
            <li>
              Para decidir quem começa, cada um joga o dado: começa quem tirar o maior número, e quem empatar joga de
              novo. Depois, a vez segue no sentido horário.
            </li>
            <li>
              Na sua vez, role o <strong>dado de verdade</strong> e toque no número que saiu. O app mostra os peões
              que podem andar e onde cada um vai parar. O número move um peão só, inteiro: não se divide entre
              peões.
            </li>
            <li>
              Os peões dão uma volta no tabuleiro, no sentido horário, entram na reta final da sua cor e chegam ao
              centro. Quem levar todos os peões ao centro primeiro vence.
            </li>
            <li>
              Parar na casa de um peão rival o manda de volta para a base (não para a casa de saída), qualquer que
              seja o bônus da captura. Se houver movimento possível, ele é
              obrigatório; quando nenhum peão pode andar, a vez passa sozinha.
            </li>
            <li>Tirou 6? Joga de novo.</li>
          </ul>
        </section>

        <section>
          <h3>
            {inGame ? 'Nesta partida' : 'Regras escolhidas'}: {rulesName(rules)}
          </h3>
          <dl className="rules__list">
            {RULE_GROUPS.filter((g) => g.when?.(rules) ?? true).map((g) => {
              const choice = chosen(rules, g);
              return (
                <div key={g.key} className="rules__item">
                  <dt>
                    <span className="rules__number">{g.number}</span> {g.title}
                  </dt>
                  <dd>
                    <strong>{choice?.label}</strong>
                    {choice !== undefined && <>: {choice.detail}</>}
                  </dd>
                </div>
              );
            })}
          </dl>
        </section>

        <section>
          <h3>No app</h3>
          <ul>
            <li>Um anel escuro marca os peões que podem andar; o destino aparece tracejado, em vermelho quando come.</li>
            <li>Tocou no número errado? Toque no certo antes de escolher o peão.</li>
            <li>
              Quem não pode mover com nenhum número (todos os peões presos atrás de uma torre, por exemplo) tem a vez
              passada sozinha, sem jogar o dado, até poder andar de novo.
            </li>
            <li>
              <strong>Desfazer</strong> volta quantas jogadas for preciso. A partida fica salva neste aparelho.
            </li>
          </ul>
        </section>
      </div>
    </Dialog>
  );
}
